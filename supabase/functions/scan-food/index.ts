// Hàm nhận diện món ăn từ ảnh (Supabase Edge Function, chạy bằng Deno).
// Nhận ảnh JPEG đã thu nhỏ từ trang web, gửi Gemini kèm DANH_SACH_MON từ bảng foods,
// kiểm định dạng JSON trước khi lưu vào bảng scans, cache theo hash ảnh và giới hạn 20 lần/giờ.
//
// Secrets: GEMINI_API_KEY (bắt buộc), LLM_CHAIN, LLM_TIMEOUT.
// Đưa lên dev/prod: npx supabase functions deploy scan-food

import { createClient } from 'npm:@supabase/supabase-js@2'
import { goiLLM } from '../_shared/llm.ts'
import { apNen } from './kiemNen.ts'
import { PHIEN_BAN_PROMPT, SYSTEM_PROMPT } from './prompt.ts'

const BODY_TOI_DA = 2_500_000
const GIOI_HAN_MOI_GIO = 20
const MIME_HOP_LE = new Set(['image/jpeg', 'image/png', 'image/webp'])

const nguonHopLe = (o: string) =>
  /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o) || /^https:\/\/eaternity[a-z0-9-]*\.vercel\.app$/.test(o)

function cors(origin: string | null): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': origin && nguonHopLe(origin) ? origin : 'null',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  }
}

const json = (body: unknown, status: number, origin: string | null) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors(origin), 'Content-Type': 'application/json' } })

const laSoKhongAm = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x) && x >= 0

function laUocTinhHopLe(x: unknown): boolean {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return false
  const r = x as Record<string, unknown>
  return (
    laSoKhongAm(r.kcal) &&
    r.kcal > 0 &&
    laSoKhongAm(r.protein_g) &&
    laSoKhongAm(r.carb_g) &&
    laSoKhongAm(r.fat_g)
  )
}

function laKetQuaScanHopLe(raw: unknown): boolean {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return false
  const r = raw as Record<string, unknown>
  if (typeof r.la_do_an !== 'boolean' || !Array.isArray(r.mon)) return false
  if (r.la_do_an === false) return true
  for (const m of r.mon) {
    if (!m || typeof m !== 'object' || Array.isArray(m)) return false
    const x = m as Record<string, unknown>
    if (typeof x.ten_mon !== 'string' || !x.ten_mon.trim()) return false
    if (typeof x.trong_danh_sach !== 'boolean') return false
    if (typeof x.do_tu_tin !== 'number' || !Number.isFinite(x.do_tu_tin)) return false
    if (x.uoc_tinh !== null && !laUocTinhHopLe(x.uoc_tinh)) return false
  }
  return true
}

function goBoCodeFence(text: string): string {
  const trimmed = text.trim()
  const match = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i)
  return match ? match[1].trim() : trimmed
}

function giaiMaBase64(input: string): { base64Clean: string; bytes: Uint8Array } | null {
  const base64Clean = input.replace(/^data:image\/[a-z0-9+.-]+;base64,/i, '').replace(/\s+/g, '')
  if (!base64Clean) return null
  try {
    const bin = atob(base64Clean)
    const bytes = new Uint8Array(bin.length)
    for (let i = 0; i < bin.length; i++) {
      bytes[i] = bin.charCodeAt(i)
    }
    return bytes.length > 0 ? { base64Clean, bytes } : null
  } catch {
    return null
  }
}

async function tinhSha256Hex(bytes: Uint8Array): Promise<string> {
  const hashBuffer = await crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

Deno.serve(async (req) => {
  const origin = req.headers.get('Origin')
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(origin) })
  if (req.method !== 'POST') return json({ ok: false, thong_bao: 'Chỉ nhận POST.' }, 405, origin)

  const authHeader = req.headers.get('Authorization') ?? ''
  const token = authHeader.replace(/^Bearer\s+/i, '').trim()
  if (!token) return json({ ok: false, thong_bao: 'Cần đăng nhập.' }, 401, origin)

  // Truyền Authorization vào client để RLS trên foods và scans nhận đúng auth.uid().
  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: `Bearer ${token}` } },
  })
  const { data: userData, error: userErr } = await supabase.auth.getUser(token)
  if (userErr || !userData?.user) return json({ ok: false, thong_bao: 'Cần đăng nhập.' }, 401, origin)
  const userId = userData.user.id

  const raw = await req.text()
  if (raw.length > BODY_TOI_DA) return json({ ok: false, thong_bao: 'Ảnh quá lớn, thử chọn ảnh khác.' }, 413, origin)

  let body: { anh_base64?: unknown; mime_type?: unknown }
  try {
    body = JSON.parse(raw)
  } catch {
    return json({ ok: false, thong_bao: 'Dữ liệu gửi lên không đúng.' }, 400, origin)
  }

  if (typeof body.anh_base64 !== 'string') {
    return json({ ok: false, thong_bao: 'Thiếu dữ liệu ảnh.' }, 400, origin)
  }
  const mimeType =
    typeof body.mime_type === 'string' && MIME_HOP_LE.has(body.mime_type) ? body.mime_type : 'image/jpeg'
  const decoded = giaiMaBase64(body.anh_base64)
  if (!decoded) {
    return json({ ok: false, thong_bao: 'Ảnh không hợp lệ.' }, 400, origin)
  }

  const imageHash = await tinhSha256Hex(decoded.bytes)

  // Cache theo hash ảnh: cùng ảnh gửi lại thì trả kết quả đã lưu, không gọi Gemini và không trừ lượt.
  const { data: cached } = await supabase
    .from('scans')
    .select('ai_doan')
    .eq('user_id', userId)
    .eq('image_hash', imageHash)
    .order('tao_luc', { ascending: false })
    .limit(1)
    .maybeSingle()

  // Chỉ dùng cache của cùng phiên bản prompt: kết quả v1 (ví dụ cơm bò đoán thành phở bò) không được trả lại.
  const cungPhienBan =
    cached?.ai_doan && typeof cached.ai_doan === 'object' && (cached.ai_doan as Record<string, unknown>).phien_ban_prompt === PHIEN_BAN_PROMPT
  if (cached && cungPhienBan && laKetQuaScanHopLe(cached.ai_doan)) {
    return json({ ok: true, du_lieu: cached.ai_doan, tu_cache: true }, 200, origin)
  }

  // Giới hạn 20 lượt gọi mới mỗi giờ theo tài khoản.
  const motGioTruoc = new Date(Date.now() - 60 * 60 * 1000).toISOString()
  const { count, error: countErr } = await supabase
    .from('scans')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .gte('tao_luc', motGioTruoc)

  if (countErr) {
    console.error('scans count error', countErr.message)
    return json({ ok: false, thong_bao: 'Không kiểm tra được lượt quét, thử lại sau.' }, 500, origin)
  }
  if ((count ?? 0) >= GIOI_HAN_MOI_GIO) {
    return json(
      { ok: false, thong_bao: 'Bạn đã quét quá 20 ảnh trong 1 giờ. Thử lại sau hoặc chọn món từ danh sách.' },
      429,
      origin,
    )
  }

  // Lấy ten_mon và dang_mon của các món loai = 'mon_an' để gửi kèm cho Gemini.
  // Nhãn dạng món giúp model phân biệt món cơm với món nước (prompt v2).
  const { data: foodsData, error: foodsErr } = await supabase
    .from('foods')
    .select('ten_mon, dang_mon')
    .eq('loai', 'mon_an')
    .order('ten_mon', { ascending: true })

  if (foodsErr) {
    console.error('foods select error', foodsErr.message)
    return json({ ok: false, thong_bao: 'Không đọc được danh sách món, thử lại sau.' }, 500, origin)
  }

  const danhSachMon = (foodsData ?? [])
    .filter((f: { ten_mon: string | null }) => Boolean(f.ten_mon))
    .map((f: { ten_mon: string; dang_mon: string | null }) => (f.dang_mon ? `[${f.dang_mon}] ${f.ten_mon}` : f.ten_mon))
  const userText = `DANH_SACH_MON:\n${danhSachMon.join('\n')}`

  const kqLLM = await goiLLM({
    systemPrompt: SYSTEM_PROMPT,
    contents: [
      {
        role: 'user',
        parts: [{ inlineData: { mimeType, data: decoded.base64Clean } }, { text: userText }],
      },
    ],
    temperature: 0.2,
    responseMimeType: 'application/json',
  })

  if (!kqLLM.ok) {
    return json({ ok: false, thong_bao: kqLLM.thongBao }, kqLLM.status, origin)
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(goBoCodeFence(kqLLM.text))
  } catch {
    return json({ ok: false, thong_bao: 'AI trả kết quả sai định dạng, hãy chọn món từ danh sách.' }, 502, origin)
  }

  if (!laKetQuaScanHopLe(parsed)) {
    return json({ ok: false, thong_bao: 'AI trả kết quả sai định dạng, hãy chọn món từ danh sách.' }, 502, origin)
  }

  // Hạ độ tự tin món có nền khác ảnh (ví dụ ảnh tả "cơm" mà tên là "Phở bò"), xem kiemNen.ts.
  const { kq: daKiem, soMonBiHa } = apNen(parsed as Parameters<typeof apNen>[0])
  const ketQua = { ...daKiem, phien_ban_prompt: PHIEN_BAN_PROMPT }
  if (soMonBiHa > 0) console.warn('scan-food: ha do tu tin', soMonBiHa, 'mon lech nen', kqLLM.model)

  const { error: insertErr } = await supabase.from('scans').insert({
    user_id: userId,
    image_hash: imageHash,
    ai_doan: ketQua,
  })
  if (insertErr) {
    console.error('scans insert error', insertErr.message)
  }

  return json({ ok: true, du_lieu: ketQua }, 200, origin)
})

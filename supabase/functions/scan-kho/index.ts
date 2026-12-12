// Hàm nhận diện nguyên liệu cho Kho từ ảnh (Supabase Edge Function, chạy bằng Deno).
// Hỗ trợ 3 chế độ (che_do): hoa_don | anh_do_moi | kiem_ke.
// Gửi ảnh + CHE_DO + DANH_SACH_NGUYEN_LIEU (loai = 'nguyen_lieu', nhom khác 'co_san') cho Gemini,
// trả JSON để trang web kiểm lại bằng kiemTraKetQuaKho và hiện bảng xác nhận; KHÔNG ghi trực tiếp vào kho_lo.
//
// Secrets: GEMINI_API_KEY (bắt buộc), LLM_CHAIN, LLM_TIMEOUT.
// Đưa lên dev/prod: npx supabase functions deploy scan-kho

import { createClient } from 'npm:@supabase/supabase-js@2'
import { goiLLM } from '../_shared/llm.ts'
import { SYSTEM_PROMPT } from './prompt.ts'

const BODY_TOI_DA = 2_500_000
const GIOI_HAN_MOI_GIO = 20
const MOT_GIO_MS = 60 * 60 * 1000
const MIME_HOP_LE = new Set(['image/jpeg', 'image/png', 'image/webp'])
const CHE_DO_HOP_LE = new Set(['hoa_don', 'anh_do_moi', 'kiem_ke'])
const nhatKyLuotGoi = new Map<string, number[]>()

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

function vuotGioiHan(userId: string, now: number): boolean {
  const moc = now - MOT_GIO_MS
  const conHan = (nhatKyLuotGoi.get(userId) ?? []).filter((t) => t > moc)
  if (conHan.length >= GIOI_HAN_MOI_GIO) {
    nhatKyLuotGoi.set(userId, conHan)
    return true
  }
  conHan.push(now)
  nhatKyLuotGoi.set(userId, conHan)
  return false
}

const laObject = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x)

function laKetQuaKhoHopLe(raw: unknown): boolean {
  if (!laObject(raw)) return false
  if (typeof raw.co_thuc_pham !== 'boolean' || !Array.isArray(raw.dong)) return false
  if (raw.co_thuc_pham === false) return true
  return raw.dong.every((d) => laObject(d))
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

Deno.serve(async (req) => {
  const origin = req.headers.get('Origin')
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(origin) })
  if (req.method !== 'POST') return json({ ok: false, thong_bao: 'Chỉ nhận POST.' }, 405, origin)

  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '').trim()
  if (!token) return json({ ok: false, thong_bao: 'Cần đăng nhập.' }, 401, origin)

  // Truyền Authorization vào client để RLS trên foods nhận đúng người dùng đã đăng nhập.
  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: `Bearer ${token}` } },
  })
  const { data: userData, error: userErr } = await supabase.auth.getUser(token)
  if (userErr || !userData?.user) return json({ ok: false, thong_bao: 'Cần đăng nhập.' }, 401, origin)
  const userId = userData.user.id

  const raw = await req.text()
  if (raw.length > BODY_TOI_DA) return json({ ok: false, thong_bao: 'Ảnh quá lớn, thử chọn ảnh khác.' }, 413, origin)

  let body: { anh_base64?: unknown; mime_type?: unknown; che_do?: unknown }
  try {
    body = JSON.parse(raw)
  } catch {
    return json({ ok: false, thong_bao: 'Dữ liệu gửi lên không đúng.' }, 400, origin)
  }

  if (typeof body.anh_base64 !== 'string') {
    return json({ ok: false, thong_bao: 'Thiếu dữ liệu ảnh.' }, 400, origin)
  }
  if (typeof body.che_do !== 'string' || !CHE_DO_HOP_LE.has(body.che_do)) {
    return json({ ok: false, thong_bao: 'Chế độ quét Kho không hợp lệ.' }, 400, origin)
  }
  const cheDo = body.che_do
  const mimeType =
    typeof body.mime_type === 'string' && MIME_HOP_LE.has(body.mime_type) ? body.mime_type : 'image/jpeg'
  const decoded = giaiMaBase64(body.anh_base64)
  if (!decoded) {
    return json({ ok: false, thong_bao: 'Ảnh không hợp lệ.' }, 400, origin)
  }

  if (vuotGioiHan(userId, Date.now())) {
    return json(
      { ok: false, thong_bao: 'Bạn đã quét Kho bằng ảnh quá 20 lần trong 1 giờ. Thử lại sau hoặc nhập tay.' },
      429,
      origin,
    )
  }

  // Lấy nguyên liệu (loai = 'nguyen_lieu') có nhom khác 'co_san' (bao gồm cả nhom IS NULL).
  const { data: foodsData, error: foodsErr } = await supabase
    .from('foods')
    .select('ten_mon, khau_phan, khau_phan_g, nhom')
    .eq('loai', 'nguyen_lieu')
    .or('nhom.is.null,nhom.neq.co_san')
    .order('ten_mon', { ascending: true })

  if (foodsErr) {
    console.error('foods select error', foodsErr.message)
    return json({ ok: false, thong_bao: 'Không đọc được danh sách nguyên liệu, thử lại sau.' }, 500, origin)
  }

  const dongNL = (foodsData ?? [])
    .filter((f: { ten_mon: string; nhom: string | null }) => Boolean(f.ten_mon) && f.nhom !== 'co_san')
    .map((f: { ten_mon: string; khau_phan: string; khau_phan_g: number | null }) =>
      f.khau_phan_g != null
        ? `${f.ten_mon} | 1 phần = ${f.khau_phan} (${f.khau_phan_g} g)`
        : `${f.ten_mon} | 1 phần = ${f.khau_phan}`,
    )

  const userText = `CHE_DO: ${cheDo}\nDANH_SACH_NGUYEN_LIEU:\n${dongNL.join('\n')}`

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
    return json({ ok: false, thong_bao: 'AI trả kết quả sai định dạng, thử chụp lại rõ hơn hoặc nhập tay.' }, 502, origin)
  }

  if (!laKetQuaKhoHopLe(parsed)) {
    return json({ ok: false, thong_bao: 'AI trả kết quả sai định dạng, thử chụp lại rõ hơn hoặc nhập tay.' }, 502, origin)
  }

  return json({ ok: true, du_lieu: parsed }, 200, origin)
})

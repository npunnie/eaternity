// Hàm ✦ Tìm công thức (màn Lên món, Supabase Edge Function, Deno): người dùng gõ nguyên liệu muốn nấu,
// AI trả 2–3 công thức có định lượng dễ đo kèm gam. App kiểm lại bằng kiemTraCongThucAI (src/lib/timCongThuc.ts).
//
// Secrets: GEMINI_API_KEY (bắt buộc), LLM_CHAIN, LLM_TIMEOUT.
// Đưa lên dev/prod: npx supabase functions deploy tim-cong-thuc (Action tự deploy khi PR, merge)

import { createClient } from 'npm:@supabase/supabase-js@2'
import { goiLLM } from '../_shared/llm.ts'
import { SYSTEM_PROMPT } from './prompt.ts'

const BODY_TOI_DA = 8_000
const GIOI_HAN_MOI_GIO = 20
const MOT_GIO_MS = 60 * 60 * 1000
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

const laChuoiCoNoiDung = (x: unknown): x is string => typeof x === 'string' && x.trim().length > 0
const dsChuoi = (x: unknown, so: number, dai: number) =>
  Array.isArray(x) ? x.filter(laChuoiCoNoiDung).slice(0, so).map((s) => s.trim().slice(0, dai)) : []

function goBoCodeFence(text: string): string {
  const trimmed = text.trim()
  const match = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i)
  return match ? match[1].trim() : trimmed
}

function laKetQuaHopLe(raw: unknown): boolean {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return false
  const r = raw as Record<string, unknown>
  return Array.isArray(r.cong_thuc) || laChuoiCoNoiDung(r.tu_choi)
}

Deno.serve(async (req) => {
  const origin = req.headers.get('Origin')
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(origin) })
  if (req.method !== 'POST') return json({ ok: false, thong_bao: 'Chỉ nhận POST.' }, 405, origin)

  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '').trim()
  if (!token) return json({ ok: false, thong_bao: 'Cần đăng nhập.' }, 401, origin)
  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: `Bearer ${token}` } },
  })
  const { data: userData, error: userErr } = await supabase.auth.getUser(token)
  if (userErr || !userData?.user) return json({ ok: false, thong_bao: 'Cần đăng nhập.' }, 401, origin)

  const raw = await req.text()
  if (raw.length > BODY_TOI_DA) return json({ ok: false, thong_bao: 'Dữ liệu quá dài.' }, 413, origin)
  let body: Record<string, unknown>
  try {
    body = JSON.parse(raw)
  } catch {
    return json({ ok: false, thong_bao: 'Dữ liệu gửi lên không đúng.' }, 400, origin)
  }
  if (!laChuoiCoNoiDung(body.cau)) return json({ ok: false, thong_bao: 'Chưa gõ nguyên liệu.' }, 400, origin)

  if (vuotGioiHan(userData.user.id, Date.now())) {
    return json({ ok: false, thong_bao: 'Bạn đã tìm công thức nhiều lần trong 1 giờ. Thử lại sau.' }, 429, origin)
  }

  const dauVao = {
    cau: body.cau.trim().slice(0, 200),
    kho_dang_co: dsChuoi(body.kho_dang_co, 20, 60),
    nguyen_lieu_bang: dsChuoi(body.nguyen_lieu_bang, 120, 40),
    che_do_an: body.che_do_an === 'chay' ? 'chay' : 'binh_thuong',
  }
  const kq = await goiLLM({
    systemPrompt: SYSTEM_PROMPT,
    contents: [{ role: 'user', parts: [{ text: JSON.stringify(dauVao) }] }],
    temperature: 0.5,
    responseMimeType: 'application/json',
  })
  if (!kq.ok) return json({ ok: false, thong_bao: kq.thongBao }, kq.status, origin)

  let parsed: unknown
  try {
    parsed = JSON.parse(goBoCodeFence(kq.text))
  } catch {
    return json({ ok: false, thong_bao: 'AI trả lời sai định dạng, thử lại.' }, 502, origin)
  }
  if (!laKetQuaHopLe(parsed)) return json({ ok: false, thong_bao: 'AI trả lời sai định dạng, thử lại.' }, 502, origin)
  return json({ ok: true, du_lieu: parsed }, 200, origin)
})

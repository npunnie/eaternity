// Hàm đổi câu người dùng gõ (nút ✦ AI gợi ý) thành bộ lọc cho màn Gợi ý món (Supabase Edge Function, Deno).
// Nhận { cau, bua }, gọi Gemini qua _shared/llm.ts, kiểm định dạng JSON tối thiểu (app kiểm lại bằng kiemTraBoLocAI).
//
// Secrets: GEMINI_API_KEY (bắt buộc), LLM_CHAIN, LLM_TIMEOUT.
// Đưa lên dev/prod: npx supabase functions deploy goi-y-loc

import { createClient } from 'npm:@supabase/supabase-js@2'
import { goiLLM } from '../_shared/llm.ts'
import { SYSTEM_PROMPT } from './prompt.ts'

const BODY_TOI_DA = 5_000
const GIOI_HAN_MOI_GIO = 30
const MOT_GIO_MS = 60 * 60 * 1000
const BUA_HOP_LE = new Set(['sang', 'trua', 'toi', 'phu'])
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

function laBoLocHopLe(raw: unknown): boolean {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return false
  const r = raw as Record<string, unknown>
  return laChuoiCoNoiDung(r.hieu_la) || laChuoiCoNoiDung(r.tu_choi)
}

function goBoCodeFence(text: string): string {
  const trimmed = text.trim()
  const match = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i)
  return match ? match[1].trim() : trimmed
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
  const userId = userData.user.id

  const raw = await req.text()
  if (raw.length > BODY_TOI_DA) return json({ ok: false, thong_bao: 'Câu hỏi quá dài.' }, 413, origin)

  let body: { cau?: unknown; bua?: unknown }
  try {
    body = JSON.parse(raw)
  } catch {
    return json({ ok: false, thong_bao: 'Dữ liệu gửi lên không đúng.' }, 400, origin)
  }

  if (!laChuoiCoNoiDung(body.cau)) {
    return json({ ok: false, thong_bao: 'Chưa có câu để gợi ý bộ lọc.' }, 400, origin)
  }
  if (body.bua !== undefined && (typeof body.bua !== 'string' || !BUA_HOP_LE.has(body.bua))) {
    return json({ ok: false, thong_bao: 'Bữa ăn không hợp lệ.' }, 400, origin)
  }

  const cau = body.cau.trim().slice(0, 300)
  const bua = typeof body.bua === 'string' ? body.bua : 'trua'

  if (vuotGioiHan(userId, Date.now())) {
    return json(
      { ok: false, thong_bao: 'Bạn đã dùng AI gợi ý quá nhiều lần trong 1 giờ. Thử lại sau hoặc chọn bộ lọc bằng tay.' },
      429,
      origin,
    )
  }

  const kqLLM = await goiLLM({
    systemPrompt: SYSTEM_PROMPT,
    contents: [{ role: 'user', parts: [{ text: JSON.stringify({ cau, bua }) }] }],
    temperature: 0.1,
    responseMimeType: 'application/json',
  })

  if (!kqLLM.ok) {
    return json({ ok: false, thong_bao: kqLLM.thongBao }, kqLLM.status, origin)
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(goBoCodeFence(kqLLM.text))
  } catch {
    return json({ ok: false, thong_bao: 'Chưa hiểu, hãy chọn bộ lọc bằng tay.' }, 502, origin)
  }

  if (!laBoLocHopLe(parsed)) {
    return json({ ok: false, thong_bao: 'Chưa hiểu, hãy chọn bộ lọc bằng tay.' }, 502, origin)
  }

  return json({ ok: true, du_lieu: parsed }, 200, origin)
})

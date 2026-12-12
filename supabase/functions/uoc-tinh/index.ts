// Hàm ước tính dinh dưỡng từ chữ (Supabase Edge Function, chạy bằng Deno).
// Hỗ trợ 2 chế độ:
// - che_do = "phan": nhận cac_phan [{ ten, don_vi }], trả { ket_qua: [...] }.
// - che_do = "what_if": nhận { cau }, trả { mon_cu, mon_moi, so_lan_moi_tuan, uoc_tinh } hoặc { loi: "khong_hieu", ly_do }.
//
// Secrets: GEMINI_API_KEY (bắt buộc), LLM_CHAIN, LLM_TIMEOUT.
// Đưa lên dev/prod: npx supabase functions deploy uoc-tinh

import { createClient } from 'npm:@supabase/supabase-js@2'
import { goiLLM } from '../_shared/llm.ts'
import { SYSTEM_PROMPT } from './prompt.ts'

const BODY_TOI_DA = 10_000
const GIOI_HAN_MOI_GIO = 30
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

const laObject = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x)
const laChuoiCoNoiDung = (x: unknown): x is string => typeof x === 'string' && x.trim().length > 0
const laSoKhongAm = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x) && x >= 0

function laMonUocTinhHopLe(x: unknown): boolean {
  if (!laObject(x)) return false
  return (
    laChuoiCoNoiDung(x.ten_mon) &&
    laChuoiCoNoiDung(x.khau_phan) &&
    laSoKhongAm(x.kcal) &&
    laSoKhongAm(x.protein_g) &&
    laSoKhongAm(x.carb_g) &&
    laSoKhongAm(x.fat_g)
  )
}

function laKhongHieu(x: unknown): boolean {
  if (!laObject(x)) return false
  return x.loi === 'khong_hieu' && laChuoiCoNoiDung(x.ly_do)
}

function laKetQuaPhanHopLe(raw: unknown, soPhan: number): boolean {
  if (!laObject(raw) || !Array.isArray(raw.ket_qua)) return false
  if (raw.ket_qua.length !== soPhan) return false
  return raw.ket_qua.every((item) => laMonUocTinhHopLe(item) || laKhongHieu(item))
}

function laKetQuaWhatIfHopLe(raw: unknown): boolean {
  if (!laObject(raw)) return false
  if (laKhongHieu(raw)) return true
  if (!laChuoiCoNoiDung(raw.mon_cu)) return false
  if (raw.mon_moi !== null && !laChuoiCoNoiDung(raw.mon_moi)) return false
  if (
    raw.so_lan_moi_tuan !== null &&
    (typeof raw.so_lan_moi_tuan !== 'number' ||
      !Number.isInteger(raw.so_lan_moi_tuan) ||
      raw.so_lan_moi_tuan < 0 ||
      raw.so_lan_moi_tuan > 21)
  ) {
    return false
  }
  if (!laObject(raw.uoc_tinh)) return false
  if (!laMonUocTinhHopLe(raw.uoc_tinh.mon_cu)) return false
  if (raw.mon_moi === null) return raw.uoc_tinh.mon_moi === null
  return laMonUocTinhHopLe(raw.uoc_tinh.mon_moi)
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
  if (raw.length > BODY_TOI_DA) return json({ ok: false, thong_bao: 'Dữ liệu gửi lên quá dài.' }, 413, origin)

  let body: { che_do?: unknown; cac_phan?: unknown; cau?: unknown }
  try {
    body = JSON.parse(raw)
  } catch {
    return json({ ok: false, thong_bao: 'Dữ liệu gửi lên không đúng.' }, 400, origin)
  }

  let payloadGui:
    | { che_do: 'phan'; cac_phan: { ten: string; don_vi: string | null }[] }
    | { che_do: 'what_if'; cau: string }

  if (body.che_do === 'phan') {
    if (!Array.isArray(body.cac_phan) || body.cac_phan.length === 0 || body.cac_phan.length > 15) {
      return json({ ok: false, thong_bao: 'Danh sách phần cần ước tính không hợp lệ.' }, 400, origin)
    }
    const cacPhan: { ten: string; don_vi: string | null }[] = []
    for (const p of body.cac_phan) {
      if (!laObject(p) || !laChuoiCoNoiDung(p.ten)) {
        return json({ ok: false, thong_bao: 'Dữ liệu món cần ước tính không hợp lệ.' }, 400, origin)
      }
      if (p.don_vi !== undefined && p.don_vi !== null && typeof p.don_vi !== 'string') {
        return json({ ok: false, thong_bao: 'Đơn vị món không hợp lệ.' }, 400, origin)
      }
      const donVi = typeof p.don_vi === 'string' && p.don_vi.trim() ? p.don_vi.trim().slice(0, 40) : null
      cacPhan.push({ ten: p.ten.trim().slice(0, 120), don_vi: donVi })
    }
    payloadGui = { che_do: 'phan', cac_phan: cacPhan }
  } else if (body.che_do === 'what_if') {
    if (!laChuoiCoNoiDung(body.cau)) {
      return json({ ok: false, thong_bao: 'Chưa có câu để tính What-if.' }, 400, origin)
    }
    payloadGui = { che_do: 'what_if', cau: body.cau.trim().slice(0, 300) }
  } else {
    return json({ ok: false, thong_bao: 'Dữ liệu gửi lên không đúng.' }, 400, origin)
  }

  if (vuotGioiHan(userId, Date.now())) {
    return json(
      { ok: false, thong_bao: 'Bạn đã gọi ước tính quá nhiều lần trong 1 giờ. Thử lại sau hoặc chọn món bằng tay.' },
      429,
      origin,
    )
  }

  const kqLLM = await goiLLM({
    systemPrompt: SYSTEM_PROMPT,
    contents: [{ role: 'user', parts: [{ text: JSON.stringify(payloadGui) }] }],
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
    return json({ ok: false, thong_bao: 'Chưa hiểu, hãy chọn món bằng tay.' }, 502, origin)
  }

  const hopLe =
    payloadGui.che_do === 'phan'
      ? laKetQuaPhanHopLe(parsed, payloadGui.cac_phan.length)
      : laKetQuaWhatIfHopLe(parsed)

  if (!hopLe) {
    return json({ ok: false, thong_bao: 'Chưa hiểu, hãy chọn món bằng tay.' }, 502, origin)
  }

  return json({ ok: true, du_lieu: parsed }, 200, origin)
})

// Chuỗi model Gemini dùng chung cho các Edge Function.
// Thử lần lượt các model trong secret `LLM_CHAIN`, mỗi model chờ tối đa `LLM_TIMEOUT` giây.
// Gặp 429, 503, 404 (hoặc 5xx / timeout) thì chuyển model kế; gặp 400, 401, 403 thì dừng ngay.
// Tắt "suy nghĩ" (thinkingBudget 0) cho nhanh: các hàm chỉ chọn trong danh sách và trả JSON ngắn.
// Model không nhận cấu hình này (400) thì gọi lại đúng model đó, không kèm cấu hình.

export type GeminiPart =
  | { text: string }
  | { inlineData: { mimeType: string; data: string } }

export type GeminiContent = {
  role: 'user' | 'model'
  parts: GeminiPart[]
}

export type GoiLLMOptions = {
  systemPrompt: string
  contents: GeminiContent[]
  temperature?: number
  responseMimeType?: string
}

export type KetQuaLLM =
  | { ok: true; text: string; model: string }
  | { ok: false; status: number; thongBao: string }

export const THONG_BAO_AI_BAN = 'AI đang bận, hãy chọn món từ danh sách.'

const CHUOI_MAC_DINH = ['gemini-flash-latest', 'gemini-flash-lite-latest']
const TIMEOUT_MAC_DINH_MS = 20_000
const MA_DUNG_NGAY = new Set([400, 401, 403])
const MA_THU_MODEL_KE = new Set([429, 503, 404, 500, 502, 504])

function docChuoiModel(): string[] {
  const raw = Deno.env.get('LLM_CHAIN')
  if (!raw) return CHUOI_MAC_DINH
  const ds = raw
    .split(',')
    .map((m) => m.trim())
    .filter(Boolean)
  return ds.length > 0 ? ds : CHUOI_MAC_DINH
}

function docTimeoutMs(): number {
  const raw = Deno.env.get('LLM_TIMEOUT')
  if (!raw) return TIMEOUT_MAC_DINH_MS
  const giay = Number(raw)
  return Number.isFinite(giay) && giay > 0 ? Math.round(giay * 1000) : TIMEOUT_MAC_DINH_MS
}

/** Gọi Gemini lần lượt theo `LLM_CHAIN`, trả về text JSON hoặc thông báo lỗi tiếng Việt. */
export async function goiLLM(opts: GoiLLMOptions): Promise<KetQuaLLM> {
  const key = Deno.env.get('GEMINI_API_KEY')
  if (!key) {
    return { ok: false, status: 500, thongBao: 'AI chưa được cấu hình.' }
  }

  const chuoi = docChuoiModel()
  const timeoutMs = docTimeoutMs()

  const goi = (model: string, tatSuyNghi: boolean) =>
    fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: opts.systemPrompt }] },
        contents: opts.contents,
        generationConfig: {
          responseMimeType: opts.responseMimeType ?? 'application/json',
          temperature: opts.temperature ?? 0.2,
          ...(tatSuyNghi && { thinkingConfig: { thinkingBudget: 0 } }),
        },
      }),
      signal: AbortSignal.timeout(timeoutMs),
    })

  for (const model of chuoi) {
    try {
      const batDau = Date.now()
      let res = await goi(model, true)
      if (res.status === 400) {
        console.error('Gemini', model, 400, 'thử lại không kèm thinkingConfig:', (await res.text()).slice(0, 200))
        res = await goi(model, false)
      }

      if (MA_DUNG_NGAY.has(res.status)) {
        console.error('Gemini', model, res.status, (await res.text()).slice(0, 300))
        return {
          ok: false,
          status: res.status === 400 ? 400 : 500,
          thongBao: res.status === 400 ? 'Yêu cầu gửi AI không hợp lệ.' : 'AI chưa được cấu hình đúng.',
        }
      }

      if (MA_THU_MODEL_KE.has(res.status) || !res.ok) {
        console.error('Gemini', model, res.status, (await res.text()).slice(0, 300))
        continue
      }

      const data = await res.json()
      const text = data?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? '').join('')
      if (typeof text === 'string' && text.trim()) {
        console.log('Gemini', model, 'ok', Date.now() - batDau, 'ms')
        return { ok: true, text, model }
      }
      console.error('Gemini', model, 'empty response')
    } catch (e) {
      console.error('Gemini', model, String(e))
    }
  }

  return { ok: false, status: 503, thongBao: THONG_BAO_AI_BAN }
}

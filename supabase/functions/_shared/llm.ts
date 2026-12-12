// Chuỗi model Gemini dùng chung cho các Edge Function.
// Thử lần lượt các model trong secret `LLM_CHAIN`, mỗi model chờ tối đa `LLM_TIMEOUT` giây.
// Gặp 429, 503, 404 (hoặc 5xx / timeout) thì chuyển model kế; gặp 400, 401, 403 thì dừng ngay.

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
const TIMEOUT_MAC_DINH_MS = 30_000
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

  for (const model of chuoi) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: opts.systemPrompt }] },
            contents: opts.contents,
            generationConfig: {
              responseMimeType: opts.responseMimeType ?? 'application/json',
              temperature: opts.temperature ?? 0.2,
            },
          }),
          signal: AbortSignal.timeout(timeoutMs),
        },
      )

      if (MA_DUNG_NGAY.has(res.status)) {
        console.error('Gemini', model, res.status, (await res.text()).slice(0, 300))
        return {
          ok: false,
          status: res.status === 400 ? 400 : 500,
          thongBao: res.status === 400 ? 'Yêu cầu gửi AI không hợp lệ.' : 'AI chưa được cấu hình đúng.',
        }
      }

      if (MA_THU_MODEL_KE.has(res.status)) {
        console.error('Gemini', model, res.status, (await res.text()).slice(0, 300))
        continue
      }

      if (!res.ok) {
        console.error('Gemini', model, res.status, (await res.text()).slice(0, 300))
        continue
      }

      const data = await res.json()
      const text = data?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? '').join('')
      if (typeof text === 'string' && text.trim()) {
        return { ok: true, text, model }
      }
      console.error('Gemini', model, 'empty response')
    } catch (e) {
      console.error('Gemini', model, String(e))
    }
  }

  return { ok: false, status: 503, thongBao: THONG_BAO_AI_BAN }
}

// Chuỗi model Gemini dùng chung cho các Edge Function.
// Thử lần lượt các model trong secret `LLM_CHAIN`, mỗi lần gọi chờ tối đa `LLM_TIMEOUT` giây,
// cả lượt không quá TONG_MS để người dùng không chờ quá lâu.
// 503 (model đông người dùng) thì chờ 1,5 giây, gọi lại đúng model đó 1 lần rồi mới chuyển model kế.
// 429, 404, 5xx khác, timeout thì chuyển model kế; 401, 403 thì dừng ngay.
// Giảm "suy nghĩ" cho nhanh, thử lần lượt: thinkingBudget 0 (Gemini 2.5), thinkingLevel low (Gemini 3),
// rồi không kèm cấu hình. Model trả 400 cho kiểu nào thì nhớ lại, lần sau bỏ qua kiểu đó.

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
const TIMEOUT_MAC_DINH_MS = 12_000
const TONG_MS = 25_000
const MA_DUNG_NGAY = new Set([400, 401, 403])
const MA_THU_MODEL_KE = new Set([429, 503, 404, 500, 502, 504])

/** Các kiểu giảm "suy nghĩ", thử theo thứ tự; undefined là không kèm cấu hình. */
const KIEU_SUY_NGHI: (Record<string, unknown> | undefined)[] = [{ thinkingBudget: 0 }, { thinkingLevel: 'low' }, undefined]
/** Kiểu đầu tiên model nhận được (nhớ trong lúc hàm còn chạy). */
const kieuTot = new Map<string, number>()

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

  const batDauLuot = Date.now()
  const conLai = () => TONG_MS - (Date.now() - batDauLuot)

  const goi = (model: string, kieu: number, choMs: number) =>
    fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: opts.systemPrompt }] },
        contents: opts.contents,
        generationConfig: {
          responseMimeType: opts.responseMimeType ?? 'application/json',
          temperature: opts.temperature ?? 0.2,
          ...(KIEU_SUY_NGHI[kieu] && { thinkingConfig: KIEU_SUY_NGHI[kieu] }),
        },
      }),
      signal: AbortSignal.timeout(choMs),
    })

  for (const model of chuoi) {
    let daGoiLai503 = false
    let kieu = kieuTot.get(model) ?? 0
    while (conLai() > 1500) {
      const batDau = Date.now()
      try {
        const res = await goi(model, kieu, Math.min(timeoutMs, conLai()))
        const ms = Date.now() - batDau

        if (res.status === 400 && kieu < KIEU_SUY_NGHI.length - 1) {
          console.error('Gemini', model, 400, ms, 'ms, bỏ kiểu suy nghĩ', kieu, (await res.text()).slice(0, 120))
          kieu += 1
          kieuTot.set(model, kieu)
          continue
        }
        if (MA_DUNG_NGAY.has(res.status)) {
          console.error('Gemini', model, res.status, (await res.text()).slice(0, 300))
          return {
            ok: false,
            status: res.status === 400 ? 400 : 500,
            thongBao: res.status === 400 ? 'Yêu cầu gửi AI không hợp lệ.' : 'AI chưa được cấu hình đúng.',
          }
        }
        if (res.status === 503 && !daGoiLai503 && conLai() > 4000) {
          console.error('Gemini', model, 503, ms, 'ms, chờ 1,5 s rồi gọi lại')
          await res.body?.cancel()
          daGoiLai503 = true
          await new Promise((r) => setTimeout(r, 1500))
          continue
        }
        if (MA_THU_MODEL_KE.has(res.status) || !res.ok) {
          console.error('Gemini', model, res.status, ms, 'ms', (await res.text()).slice(0, 200))
          break
        }

        const data = await res.json()
        const text = data?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? '').join('')
        if (typeof text === 'string' && text.trim()) {
          const u = data?.usageMetadata ?? {}
          console.log('Gemini', model, 'ok', ms, 'ms', 'kiểu', kieu, 'token vào', u.promptTokenCount, 'ra', u.candidatesTokenCount, 'nghĩ', u.thoughtsTokenCount ?? 0, 'tổng lượt', Date.now() - batDauLuot, 'ms')
          return { ok: true, text, model }
        }
        console.error('Gemini', model, 'empty response', ms, 'ms')
        break
      } catch (e) {
        console.error('Gemini', model, String(e), Date.now() - batDau, 'ms')
        break
      }
    }
  }

  console.error('Gemini hết model, tổng lượt', Date.now() - batDauLuot, 'ms')
  return { ok: false, status: 503, thongBao: THONG_BAO_AI_BAN }
}

// Giao diện gọi AI: màn hình chỉ gọi qua đây, không gọi thẳng Supabase hay Gemini.
// Bản giả (aiGia.ts) dùng khi chưa cấu hình Supabase; bản thật (aiSupabase.ts) gọi Edge Functions.

import type { BoLocAI } from '../lib/goiYLoc'
import type { Bua, KetQuaAI, MonAIDoan, MonUocTinhAI } from '../types'

export type KetQuaWhatIfAI = {
  monCu: string
  monMoi: string | null
  soLanMoiTuan: number | null
  uocTinhMonCu: MonUocTinhAI
  uocTinhMonMoi: MonUocTinhAI | null
}

export type AI = {
  /** true khi đang dùng bản giả: màn hình hiện nhãn "AI giả lập" để không ai tưởng là thật. */
  laGia: boolean
  /** Gửi ảnh (đã thu nhỏ), nhận tối đa 3 món đoán, xếp theo độ tự tin giảm dần. */
  nhanDienMon(anh: Blob): Promise<KetQuaAI<MonAIDoan[]>>
  /**
   * Ước tính các phần gõ bằng chữ mà danh sách món không có (ô "Mình đã ăn gì?").
   * Trả đúng thứ tự và số phần đã gửi; số liệu cho 1 đơn vị.
   */
  uocTinh(cacPhan: { ten: string; donVi: string | null }[]): Promise<KetQuaAI<MonUocTinhAI[]>>
  /** Phân tích câu What-if ("đổi trà sữa thành trà không đường, 5 lần/tuần") bằng hàm uoc-tinh. */
  uocTinhWhatIf(cau: string): Promise<KetQuaAI<KetQuaWhatIfAI>>
  /** Chuyển câu yêu cầu của người dùng thành bộ lọc cho màn Gợi ý món (hàm goi-y-loc). */
  goiYLoc(cau: string, bua: Bua): Promise<KetQuaAI<BoLocAI>>
}

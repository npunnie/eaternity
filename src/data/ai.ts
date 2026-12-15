// Giao diện gọi AI: màn hình chỉ gọi qua đây, không gọi thẳng Supabase hay Gemini.
// Bản giả (aiGia.ts) dùng khi chưa cấu hình Supabase; bản thật (aiSupabase.ts) gọi Edge Functions.

import type { BoLocAI } from '../lib/goiYLoc'
import type { KetQuaKhoAI } from '../lib/scanKho'
import type { KetQuaTimCongThuc } from '../lib/timCongThuc'
import type { Bua, KetQuaAI, MonAIDoan, MonAn, MonMenuAI, MonUocTinhAI } from '../types'

/** Chế độ của hàm scan-kho; trùng giá trị kho_lo.nguon_nhap. */
export type CheDoQuetKho = 'hoa_don' | 'anh_do_moi' | 'kiem_ke'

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
  /** Đọc ảnh menu quán (hàm scan-menu): món theo thứ tự trên menu, kèm giá nếu đọc được. */
  docMenu(anh: Blob): Promise<KetQuaAI<MonMenuAI[]>>
  /** Đọc ảnh hóa đơn, đồ mới mua hoặc tủ lạnh (hàm scan-kho): nguyên liệu và số phần, chưa ghi vào Kho. */
  quetKho(anh: Blob, cheDo: CheDoQuetKho): Promise<KetQuaAI<KetQuaKhoAI>>
  /** ✦ Tìm công thức (hàm tim-cong-thuc): 2–3 công thức từ nguyên liệu người dùng gõ, có định lượng kèm gam. */
  timCongThuc(v: DauVaoTimCongThuc): Promise<KetQuaAI<KetQuaTimCongThuc>>
}

export type DauVaoTimCongThuc = {
  cau: string
  /** Đồ đang có kèm lượng ("Trứng gà: 4 quả (200 g)"). */
  khoDangCo: string[]
  /** Bảng món: tên nguyên liệu gửi AI, và để khớp nguyên liệu AI trả về. */
  bangMon: readonly MonAn[]
  cheDoAn: 'binh_thuong' | 'chay'
}

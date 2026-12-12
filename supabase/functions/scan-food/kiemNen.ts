// Kiểm "nền" của món (cơm, phở, bún, mì...) sau khi AI trả kết quả scan-food.
// Không dùng API của Deno để chạy được cả trong Edge Function lẫn vitest.
//
// Lý do: prompt v1 cho AI chọn tên trong danh sách khi "gần giống". Ảnh cơm thịt bò
// (không có trong danh sách) bị gán "Phở bò tái nạm" vì trùng chữ "bò". Từ v2, AI tả
// ảnh trước ở `mo_ta.nen`; hàm này hạ độ tự tin món nào có nền trong tên khác nền AI đã tả.

/** Thứ tự quan trọng: "bánh mì" và "bánh canh" phải xét trước "mì". */
const NEN_THEO_TU_KHOA: Array<[string, string]> = [
  ['bánh mì', 'bánh mì'],
  ['bánh canh', 'bánh canh'],
  ['hủ tiếu', 'hủ tiếu'],
  ['hủ tíu', 'hủ tiếu'],
  ['phở', 'phở'],
  ['bún', 'bún'],
  ['miến', 'miến'],
  ['udon', 'mì'],
  ['ramen', 'mì'],
  ['mì', 'mì'],
  ['nui', 'nui'],
  ['xôi', 'xôi'],
  ['cơm', 'cơm'],
]

/** Đọc nền tinh bột từ một chuỗi (tên món hoặc `mo_ta.nen`). Không nhận ra thì trả null. */
export function nenCua(chuoi: string): string | null {
  const s = chuoi.normalize('NFC').toLowerCase()
  for (const [tu, nen] of NEN_THEO_TU_KHOA) {
    if (s.includes(tu)) return nen
  }
  return null
}

/** AI đôi khi chép cả nhãn dạng món "[com] " ở đầu tên. Bỏ nhãn đó. */
export function boNhanDangMon(ten: string): string {
  return ten.replace(/^\s*\[[a-z_]+\]\s*/i, '').trim()
}

export const DO_TU_TIN_KHI_LECH_NEN = 0.2

type MonAI = { ten_mon: string; do_tu_tin: number; [k: string]: unknown }
type KetQuaAI = { la_do_an: boolean; mon: MonAI[]; mo_ta?: unknown; [k: string]: unknown }

/**
 * Chuẩn hoá tên và hạ độ tự tin món lệch nền, rồi xếp lại theo độ tự tin.
 * Chỉ hạ khi cả hai phía đều đọc được nền (không đoán khi thiếu thông tin).
 * Trả về số món bị hạ để ghi log.
 */
export function apNen<T extends KetQuaAI>(kq: T): { kq: T; soMonBiHa: number } {
  if (!kq.la_do_an || !Array.isArray(kq.mon)) return { kq, soMonBiHa: 0 }
  const moTa = kq.mo_ta && typeof kq.mo_ta === 'object' ? (kq.mo_ta as Record<string, unknown>) : null
  const nenAnh = moTa && typeof moTa.nen === 'string' ? nenCua(moTa.nen) : null

  let soMonBiHa = 0
  const mon = kq.mon.map((m) => {
    const ten = boNhanDangMon(m.ten_mon)
    const nenTen = nenCua(ten)
    if (nenAnh && nenTen && nenAnh !== nenTen && m.do_tu_tin > DO_TU_TIN_KHI_LECH_NEN) {
      soMonBiHa++
      return { ...m, ten_mon: ten, do_tu_tin: DO_TU_TIN_KHI_LECH_NEN }
    }
    return { ...m, ten_mon: ten }
  })
  // sort ổn định: món cùng độ tự tin giữ thứ tự AI đưa ra.
  mon.sort((a, b) => b.do_tu_tin - a.do_tu_tin)
  return { kq: { ...kq, mon }, soMonBiHa }
}

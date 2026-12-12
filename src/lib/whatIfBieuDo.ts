// Số cho biểu đồ What-if: kcal cộng dồn từ món đang thay, giữ thói quen cũ so với đổi sang món mới.
// Tách khỏi giao diện để test được.

import { kcalSauSoNgay, NGAY_MOI_THANG } from './nutrition'

export type DiemWhatIf = { ngay: number; truoc: number; sau: number }

/** Một điểm mỗi `buoc` ngày, từ ngày 0 đến `soNgay` (luôn có điểm cuối). */
export function diemBieuDoWhatIf(
  kcalCu: number,
  kcalMoi: number,
  soLanMoiTuan: number,
  soNgay = NGAY_MOI_THANG,
  buoc = 1,
): DiemWhatIf[] {
  const ds: DiemWhatIf[] = []
  for (let n = 0; n <= soNgay; n += buoc) ds.push(diem(n))
  if (ds[ds.length - 1].ngay !== soNgay) ds.push(diem(soNgay))
  return ds

  function diem(ngay: number): DiemWhatIf {
    return {
      ngay,
      truoc: kcalSauSoNgay(kcalCu, soLanMoiTuan, ngay),
      sau: kcalSauSoNgay(kcalMoi, soLanMoiTuan, ngay),
    }
  }
}

/** Đọc số lần mỗi tuần người dùng gõ; ngoài 0–21 hoặc không phải số nguyên thì null. */
export function docSoLan(chu: string): number | null {
  const s = chu.trim()
  if (!/^\d{1,2}$/.test(s)) return null
  const n = Number(s)
  return n <= 21 ? n : null
}

/** Đọc số kcal người dùng gõ (0–5.000, số nguyên). */
export function docKcal(chu: string): number | null {
  const s = chu.trim().replace(/\./g, '')
  if (!/^\d{1,4}$/.test(s)) return null
  const n = Number(s)
  return n <= 5000 ? n : null
}

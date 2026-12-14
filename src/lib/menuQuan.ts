// Xếp món đọc từ ảnh menu quán bằng điểm của Meal Picker, gắn nhãn Nên chọn / Được / Không hợp.
// Tách khỏi giao diện để test được.

import type { Bua, DinhDuong, MonAn, MonMenuAI } from '../types'
import { diemDinhDuong, mucTieuBua, trongSo } from './mealPicker'

export type NhanMenu = 'nen' | 'duoc' | 'khong'
/** Vì sao món chưa hợp bữa này: nói lý do thay vì chê món. */
export type LyDoMenu =
  | { loai: 'du_ngay'; kcal: number }
  | { loai: 'nhieu_bua'; kcal: number }
  | { loai: 'it_kcal' }
  | { loai: 'it_dam' }
export type MonMenuXep = MonMenuAI & { mon: MonAn | null; dd: DinhDuong; diem: number; nhan: NhanMenu; lyDo: LyDoMenu | null }

/** Ngưỡng điểm (điểm tối đa = buProtein + vuaKcal = 0,6). */
export const nguongMenu = { nen: 0.5, duoc: 0.3 } as const

/** Món khớp bảng lấy số của bảng; món lạ lấy số AI ước tính. Món không có số thì bỏ. */
export function xepMenu(
  ds: readonly MonMenuAI[],
  monTheoId: ReadonlyMap<string, MonAn>,
  v: { mucTieuNgay: DinhDuong; daAn: DinhDuong; bua: Bua },
): MonMenuXep[] {
  const muc = mucTieuBua(v.mucTieuNgay, v.daAn, v.bua)
  const conKcal = Math.max(v.mucTieuNgay.kcal - v.daAn.kcal, 0)
  const kq: MonMenuXep[] = []
  for (const m of ds) {
    const mon = m.monId ? (monTheoId.get(m.monId) ?? null) : null
    const dd: DinhDuong | null = mon
      ? { kcal: mon.kcal, proteinG: mon.proteinG, carbG: mon.carbG, fatG: mon.fatG }
      : m.uocTinh
    if (!dd) continue
    const quaNang = dd.kcal > conKcal + trongSo.quaNangDu
    const diem = diemDinhDuong(dd, muc) - (quaNang ? trongSo.truQuaNang : 0)
    const nhan: NhanMenu = diem >= nguongMenu.nen ? 'nen' : diem >= nguongMenu.duoc ? 'duoc' : 'khong'
    const lyDo: LyDoMenu | null =
      nhan === 'nen'
        ? null
        : quaNang
          ? { loai: 'du_ngay', kcal: Math.round(dd.kcal - conKcal) }
          : dd.kcal > muc.kcal * 1.2
            ? { loai: 'nhieu_bua', kcal: Math.round(dd.kcal - muc.kcal) }
            : dd.kcal < muc.kcal * 0.5
              ? { loai: 'it_kcal' }
              : dd.proteinG < muc.proteinG * 0.5
                ? { loai: 'it_dam' }
                : null
    kq.push({ ...m, mon, dd, diem, nhan, lyDo })
  }
  return kq.sort((a, b) => b.diem - a.diem)
}

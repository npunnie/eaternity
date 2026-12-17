// Kiểm kết quả JSON của hàm goi-y-loc (nút ✦ AI gợi ý) trước khi đặt bộ lọc trong Gợi ý món.
// AI chỉ trả mã bộ lọc; mã lạ bị bỏ, không chọn món, không trả số.

import { boDau } from '../data/ngay'
import type { DangMon } from '../types'
import type { LocDinhDuong, TieuChiSapXep } from './mealPicker'

export type PhongCach = 'viet' | 'tay' | 'healthy' | 'ngot' | 'chay'

export type BoLocAI = {
  dangMon: DangMon[]
  phongCach: PhongCach | null
  dinhDuong: LocDinhDuong[]
  sapXep: TieuChiSapXep[]
  tuKho: boolean
  tim: string | null
  hieuLa: string
  tuChoi: string | null
}

const DANG_MON: readonly DangMon[] = ['com', 'nuoc', 'banh', 'nhe', 'uong']
const PHONG_CACH: readonly PhongCach[] = ['viet', 'tay', 'healthy', 'ngot', 'chay']
const DINH_DUONG: readonly LocDinhDuong[] = ['dam', 'itkcal', 'itbeo']
const SAP_XEP: readonly TieuChiSapXep[] = ['dam', 'kcal', 'beo']

const chuoi = (x: unknown) => (typeof x === 'string' && x.trim() ? x.trim() : null)
/** Giữ mã hợp lệ, bỏ trùng, giữ thứ tự. */
const locMa = <T extends string>(x: unknown, hopLe: readonly T[]): T[] =>
  Array.isArray(x) ? [...new Set(x.filter((v): v is T => hopLe.includes(v as T)))] : []

/** Trả bộ lọc đã làm sạch; null nếu không phải object hoặc thiếu cả `hieu_la` lẫn `tu_choi`. */
export function kiemTraBoLocAI(raw: unknown): BoLocAI | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const r = raw as Record<string, unknown>
  const hieuLa = chuoi(r.hieu_la)
  const tuChoi = chuoi(r.tu_choi)
  if (!hieuLa && !tuChoi) return null
  if (tuChoi)
    return {
      dangMon: [],
      phongCach: null,
      dinhDuong: [],
      sapXep: [],
      tuKho: false,
      tim: null,
      hieuLa: hieuLa ?? '',
      tuChoi,
    }
  return {
    dangMon: locMa(r.dang_mon, DANG_MON),
    phongCach: PHONG_CACH.includes(r.phong_cach as PhongCach) ? (r.phong_cach as PhongCach) : null,
    dinhDuong: locMa(r.dinh_duong, DINH_DUONG),
    sapXep: locMa(r.sap_xep, SAP_XEP),
    tuKho: r.tu_kho === true,
    tim: chuoi(r.tim),
    hieuLa: hieuLa ?? '',
    tuChoi: null,
  }
}

/** Bộ lọc trống: không có điều kiện nào (câu khó hiểu hoặc bị từ chối). */
export const boLocTrong = (b: BoLocAI) =>
  !b.dangMon.length && !b.phongCach && !b.dinhDuong.length && !b.sapXep.length && !b.tuKho && !b.tim

// ---------- Dùng bộ lọc trên màn Gợi ý món ----------

/** Phong cách AI trả → nhãn món trong bảng món. "viet" = món không có nhãn mon_tay. */
export function khopPhongCach(nhan: readonly string[], pc: PhongCach | null): boolean {
  if (!pc) return true
  if (pc === 'viet') return !nhan.includes('mon_tay')
  if (pc === 'tay') return nhan.includes('mon_tay')
  if (pc === 'ngot') return nhan.includes('nhieu_duong')
  if (pc === 'chay') return nhan.includes('chay')
  return nhan.includes('it_dau_mo') || nhan.includes('nhieu_rau') // healthy
}

/** Tên món có chứa từ tìm (không phân biệt dấu, hoa thường). */
export function khopTim(ten: string, tim: string | null): boolean {
  if (!tim) return true
  const bo = (s: string) => boDau(s).replace(/\s+/g, ' ').trim()
  return bo(ten).includes(bo(tim))
}

// Từ khóa → bộ lọc, dùng khi AI lỗi hoặc hết lượt. So sau khi bỏ dấu.
const TU_DANG_MON: [RegExp, DangMon][] = [
  [/\b(bun|pho|mi|hu tieu|mien|canh|mon nuoc|nuoc leo)\b/, 'nuoc'],
  [/\bcom\b/, 'com'],
  // "Món khô" = không phải món nước: cơm, bánh.
  [/\b(mon kho|an kho|do kho)\b/, 'com'],
  [/\b(mon kho|an kho|do kho)\b/, 'banh'],
  [/\b(banh mi|sandwich|burger|pizza)\b/, 'banh'],
  [/\b(an vat|an nhe|mon nhe|che|snack)\b/, 'nhe'],
  [/\b(uong|tra sua|tra|ca phe|nuoc ep|sinh to)\b/, 'uong'],
]
const TU_DINH_DUONG: [RegExp, LocDinhDuong][] = [
  [/\b(dam|protein|tang co)\b/, 'dam'],
  [/\b(it kcal|it calo|giam can|it nang luong|nhe bung|an nhe)\b/, 'itkcal'],
  [/\b(duoi|khong qua|toi da|it hon) \d+ ?(kcal|calo|cal)\b/, 'itkcal'],
  [/\b(it beo|it dau|it mo)\b/, 'itbeo'],
]
const TU_PHONG_CACH: [RegExp, PhongCach][] = [
  [/\b(an chay|mon chay|do chay|thuan chay)\b/, 'chay'],
  [/\b(ngot|trang mieng)\b/, 'ngot'],
  [/\b(mon tay|kieu tay|mon au)\b/, 'tay'],
  [/\b(healthy|lanh manh|eat clean)\b/, 'healthy'],
]

/** Bộ lọc bằng từ khóa trong câu, khi không gọi được AI. */
export function locTuKhoa(cau: string): BoLocAI {
  const k = boDau(cau).replace(/\s+/g, ' ')
  const tim = <T>(ds: [RegExp, T][]) => [...new Set(ds.filter(([re]) => re.test(k)).map(([, v]) => v))]
  return {
    dangMon: tim(TU_DANG_MON),
    phongCach: tim(TU_PHONG_CACH)[0] ?? null,
    dinhDuong: tim(TU_DINH_DUONG),
    sapXep: /\b(duoi|khong qua|toi da|it hon) \d+ ?(kcal|calo|cal)\b/.test(k) ? ['kcal'] : [],
    tuKho: /\b(tu lanh|trong kho|do co san|tu nau|con (trung|thit|rau|com))\b/.test(k),
    tim: null,
    hieuLa: '',
    tuChoi: null,
  }
}

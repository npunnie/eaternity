// Cài đặt và số đếm lưu trên trình duyệt (localStorage), không cần bảng mới trong Supabase:
// - Luôn có: đồ người dùng tự đánh dấu "nhà lúc nào cũng có" (thêm hoặc bỏ so với cột nhom = co_san).
// - Chống lãng phí: số lần dùng kịp đồ sắp hết hạn, số lần bỏ đi.
// - Nhắc đồ sắp hết hạn: bật/tắt, giờ nhắc, báo trước mấy ngày, ngày đã nhắc gần nhất.
// Đổi trình duyệt hoặc xóa dữ liệu trình duyệt thì mất, giống chế độ ẩn danh.

import type { CongThuc, LoKho, MonAn, Ngay } from '../types'
import { soNgayGiua, tapCoSan } from './kho'

export type NoiLuuThietBi = Pick<Storage, 'getItem' | 'setItem'>

const KHOA = {
  luonCo: 'eaternity.luonCo',
  langPhi: 'eaternity.langPhi',
  nhac: 'eaternity.nhac',
  congThucAI: 'eaternity.congThucAI',
} as const

const noiMacDinh = (): NoiLuuThietBi | null => {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage
  } catch {
    return null
  }
}

function doc<T>(khoa: string, macDinh: T, noi: NoiLuuThietBi | null): T {
  try {
    const s = noi?.getItem(khoa)
    return s ? { ...macDinh, ...(JSON.parse(s) as Partial<T>) } : macDinh
  } catch {
    return macDinh
  }
}
function ghi(khoa: string, giaTri: unknown, noi: NoiLuuThietBi | null) {
  try {
    noi?.setItem(khoa, JSON.stringify(giaTri))
  } catch {
    // Trình duyệt chặn lưu (chế độ riêng tư): bỏ qua, app vẫn chạy.
  }
}

// ---------- Luôn có ----------

export type LuonCo = { them: string[]; bo: string[] }

export const docLuonCo = (noi = noiMacDinh()): LuonCo => doc(KHOA.luonCo, { them: [], bo: [] }, noi)

/** Tập món "luôn có": mặc định theo bảng món (co_san), cộng món người dùng thêm, trừ món người dùng bỏ. */
export function tapLuonCo(ds: readonly MonAn[], lc: LuonCo = docLuonCo()): Set<string> {
  const tap = tapCoSan(ds)
  for (const id of lc.them) tap.add(id)
  for (const id of lc.bo) tap.delete(id)
  return tap
}

/** Bật/tắt "luôn có" cho một món. `macDinh` = món có nhom = co_san trong bảng món. */
export function doiLuonCo(monId: string, macDinh: boolean, bat: boolean, noi = noiMacDinh()): LuonCo {
  const lc = docLuonCo(noi)
  const them = lc.them.filter((x) => x !== monId)
  const bo = lc.bo.filter((x) => x !== monId)
  if (bat && !macDinh) them.push(monId)
  if (!bat && macDinh) bo.push(monId)
  const moi = { them, bo }
  ghi(KHOA.luonCo, moi, noi)
  return moi
}

// ---------- Chống lãng phí ----------

export type LangPhi = { dungKip: number; boDi: number; daBo: string[] }

export const docLangPhi = (noi = noiMacDinh()): LangPhi => doc(KHOA.langPhi, { dungKip: 0, boDi: 0, daBo: [] }, noi)

/** Lô "sắp hết hạn": còn 0–3 ngày (chưa quá hạn). */
export const sapHetHan = (lo: Pick<LoKho, 'hanDung'>, ngay: Ngay) => {
  const n = soNgayGiua(ngay, lo.hanDung)
  return n >= 0 && n <= 3
}

/** Cộng số đếm. Dùng kịp chỉ tính khi lô đang sắp hết hạn (gọi nơi trừ Kho). */
export function ghiLangPhi(loai: 'dungKip' | 'boDi', n = 1, noi = noiMacDinh(), ten?: string): LangPhi {
  const lp = docLangPhi(noi)
  const daBo = loai === 'boDi' && ten ? [ten, ...lp.daBo.filter((x) => x !== ten)].slice(0, 8) : lp.daBo
  const moi = { ...lp, [loai]: lp[loai] + n, daBo }
  ghi(KHOA.langPhi, moi, noi)
  return moi
}

// ---------- Nhắc đồ sắp hết hạn ----------

export type CaiDatNhac = {
  bat: boolean
  /** Giờ nhắc trong ngày, 0–23. */
  gio: number
  /** Báo khi còn ≤ bao nhiêu ngày. */
  truoc: number
  /** Ngày đã nhắc gần nhất, để mỗi ngày chỉ nhắc 1 lần. */
  daNhac: Ngay | null
}

export const NHAC_MAC_DINH: CaiDatNhac = { bat: false, gio: 17, truoc: 1, daNhac: null }

export const docNhac = (noi = noiMacDinh()): CaiDatNhac => doc(KHOA.nhac, NHAC_MAC_DINH, noi)
export function luuNhac(c: CaiDatNhac, noi = noiMacDinh()) {
  ghi(KHOA.nhac, c, noi)
}

/** Lô cần nhắc: còn hạn và còn ≤ `truoc` ngày. */
export function loCanNhac(lo: readonly LoKho[], ngay: Ngay, truoc: number): LoKho[] {
  return lo.filter((l) => {
    const n = soNgayGiua(ngay, l.hanDung)
    return n >= 0 && n <= truoc
  })
}

/** Đến lúc nhắc chưa: đã bật, đã qua giờ nhắc, hôm nay chưa nhắc. */
export const denGioNhac = (c: CaiDatNhac, ngay: Ngay, gioHienTai: number) =>
  c.bat && gioHienTai >= c.gio && c.daNhac !== ngay

/** Đồ "luôn có" mặc định theo bảng món (nhom = co_san), trước khi người dùng thêm, bỏ. */
export const tapCoSanMacDinh = tapCoSan

// ---------- ✦ Công thức AI đã lên món (bảng recipes chỉ ghi từ server, nên lưu trên máy) ----------

/** Lưu công thức AI đã thêm vào thực đơn (tối đa 30, mới nhất trước) để Lên món, Đi chợ biết nguyên liệu. */
export function luuCongThucAI(ct: CongThuc, noi = noiMacDinh()) {
  const ds = docCongThucAI(noi).filter((c) => c.id !== ct.id)
  ghi(KHOA.congThucAI, [ct, ...ds].slice(0, 30), noi)
}

export function docCongThucAI(noi = noiMacDinh()): CongThuc[] {
  try {
    const ds: unknown = JSON.parse(noi?.getItem(KHOA.congThucAI) ?? '[]')
    return Array.isArray(ds) ? (ds as CongThuc[]) : []
  } catch {
    return []
  }
}

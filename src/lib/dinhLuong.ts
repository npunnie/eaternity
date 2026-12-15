// Định lượng nguyên liệu dễ đo: đổi "lượng" của công thức (số khẩu phần của nguyên liệu, theo cột khau_phan)
// ra chữ như "2 quả (100 g)", "5 muỗng canh (50 g)", "200 ml". 0 nghĩa là gia vị, nêm vừa ăn.

import { boDau } from '../data/ngay'
import type { MonAn } from '../types'

/** Nguyên liệu khau_phan tính bằng gam nhưng có cách đo dễ hơn: số gam của 1 muỗng canh. */
const GAM_MOI_MUONG: Record<string, number> = {
  'yen mach': 10,
  'bot mi': 8,
  'kim chi': 15,
  'gao': 15,
}

/** Lượng 0 của công thức là "ăn kèm": cơm, gạo thì vẫn ghi 1 phần dễ đo, còn lại là gia vị. */
const AN_KEM: Record<string, string> = {
  'com trang': '1 chén (150 g)',
  'gao': '1 chén cơm (70 g gạo)',
  'gao lut nau chin': '1 chén (150 g)',
}

const soDep = (n: number) => {
  const r = Math.round(n * 10) / 10
  if (Math.abs(r - Math.round(r)) < 0.05) return String(Math.round(r))
  if (Math.abs(r * 2 - Math.round(r * 2)) < 0.05) return Math.floor(r) ? `${Math.floor(r)} rưỡi` : 'nửa'
  return String(r).replace('.', ',')
}

/** Tách khau_phan "1 quả vừa" → { so: 1, donVi: 'quả vừa' }. Không có số đầu thì so = 1. */
export function tachKhauPhan(khauPhan: string): { so: number; donVi: string } {
  const m = khauPhan.trim().match(/^(\d+(?:[.,]\d+)?)\s*(.*)$/)
  return m ? { so: Number(m[1].replace(',', '.')), donVi: m[2] || 'phần' } : { so: 1, donVi: khauPhan.trim() || 'phần' }
}

/** Chữ định lượng của `luong` khẩu phần nguyên liệu `mon`. */
export function dinhLuong(luong: number, mon: Pick<MonAn, 'ten' | 'khauPhan' | 'khauPhanG'> | undefined): string {
  if (!mon) return luong > 0 ? `${soDep(luong)} phần` : 'vừa ăn'
  if (luong <= 0) return AN_KEM[boDau(mon.ten)] ?? 'vừa ăn'
  const { so, donVi } = tachKhauPhan(mon.khauPhan)
  const tong = luong * so
  const gam = mon.khauPhanG ? Math.round(luong * mon.khauPhanG) : null
  if (donVi === 'g' || donVi === 'ml') {
    const muong = GAM_MOI_MUONG[boDau(mon.ten)]
    if (donVi === 'g' && muong) return `${soDep(tong / muong)} muỗng canh (${Math.round(tong)} g)`
    return `${Math.round(tong)} ${donVi}`
  }
  return gam ? `${soDep(tong)} ${donVi} (${gam} g)` : `${soDep(tong)} ${donVi}`
}

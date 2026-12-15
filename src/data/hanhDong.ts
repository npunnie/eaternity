// Hành động dùng chung giữa các màn: Ăn một món, Nấu một công thức (trừ Kho rồi ghi Nhật ký).
// Chỉ gọi giao diện Kho, nên chạy được cả với Kho tạm lẫn Supabase.

import { truKho } from '../lib/kho'
import { ghiLangPhi, sapHetHan } from '../lib/thietBi'
import type { Bua, CongThuc, Ngay } from '../types'
import type { Kho } from './kho'

/** Ghi 1 phần món vào Nhật ký. */
export function anMon(kho: Kho, monId: string, ngay: Ngay, bua: Bua) {
  return kho.themNhatKy({ ngay, bua, monId, soKhauPhan: 1, cachNhap: 'tay' })
}

/**
 * Nấu công thức: trừ Kho (lô hết hạn sớm dùng trước), ghi lại lô đổi số lượng, rồi ghi Nhật ký.
 * Trả false nếu công thức chưa gắn món (chưa ghi được Nhật ký).
 */
export async function nauCongThuc(kho: Kho, ct: CongThuc, ngay: Ngay, bua: Bua): Promise<boolean> {
  const lo = await kho.danhSachLo()
  const sau = new Map(truKho(lo, ct.nguyenLieu, ngay).lo.map((l) => [l.id, l.soLuong]))
  let dungKip = 0
  for (const l of lo) {
    if (sau.get(l.id) === l.soLuong) continue
    if (sapHetHan(l, ngay)) dungKip++
    await kho.suaLo(l.id, { soLuong: sau.get(l.id) ?? 0 })
  }
  if (dungKip) ghiLangPhi('dungKip', dungKip)
  if (!ct.monId) return false
  await anMon(kho, ct.monId, ngay, bua)
  return true
}

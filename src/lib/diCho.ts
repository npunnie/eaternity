// Danh sách Đi chợ: nguyên liệu còn thiếu của các món đã lên (plan_items),
// trừ đồ đang có trong Kho và đồ co_san. Món ăn ngoài không cần mua gì.
// Các món được xét theo thứ tự ngày, bữa; món trước "giữ" đồ trong Kho, món sau chỉ còn phần dư.

import type { Bua, CongThuc, LoKho, MucThucDon, NguyenLieuCongThuc } from '../types'
import { luongDangCo, truKho } from './kho'

const thuTu: Record<Bua, number> = { sang: 0, trua: 1, toi: 2, phu: 3 }

export type DongDiCho = {
  monId: string
  /** Tổng lượng cần mua; 0 nghĩa là chỉ cần có (gia vị chưa có trong nhà). */
  luong: number
  /** Tên các món cần nguyên liệu này, để hiện "cho: Trứng chiên cà chua". */
  choMon: string[]
}

export type KetQuaDiCho = {
  /** Danh sách cần mua, giữ thứ tự xuất hiện. */
  canMua: DongDiCho[]
  /** Món nào thiếu gì (id của dòng thực đơn → nguyên liệu thiếu). Món đủ đồ có mảng rỗng. */
  thieuTheoMon: Record<string, NguyenLieuCongThuc[]>
}

export function lapDanhSachDiCho(
  thucDon: readonly MucThucDon[],
  congThuc: ReadonlyMap<string, CongThuc>,
  lo: readonly LoKho[],
  coSan: ReadonlySet<string>,
): KetQuaDiCho {
  let khoAo: LoKho[] = [...lo]
  const canMua = new Map<string, DongDiCho>()
  const thieuTheoMon: Record<string, NguyenLieuCongThuc[]> = {}

  // Món đã lên bằng công thức ✦ AI (lưu trên máy) có monId, không có congThucId: tìm theo monId.
  const aiTheoMon = new Map([...congThuc.values()].filter((c) => c.nguon === 'ai' && c.monId).map((c) => [c.monId!, c]))
  const xep = [...thucDon].sort((a, b) => a.ngay.localeCompare(b.ngay) || thuTu[a.bua] - thuTu[b.bua])
  for (const muc of xep) {
    const ct = muc.congThucId ? congThuc.get(muc.congThucId) : muc.monId ? aiTheoMon.get(muc.monId) : undefined
    if (!ct) continue
    const thieu: NguyenLieuCongThuc[] = []
    for (const { monId, luong } of ct.nguyenLieu) {
      if (coSan.has(monId)) continue
      const co = luongDangCo(khoAo, monId, muc.ngay)
      const thieuLuong = luong ? Math.max(luong - co, 0) : co > 0 ? null : 0
      if (thieuLuong === null || (luong && thieuLuong === 0)) continue
      thieu.push({ monId, luong: thieuLuong })
      const dong = canMua.get(monId) ?? { monId, luong: 0, choMon: [] }
      dong.luong += thieuLuong
      if (!dong.choMon.includes(ct.ten)) dong.choMon.push(ct.ten)
      canMua.set(monId, dong)
    }
    thieuTheoMon[muc.id] = thieu
    khoAo = truKho(khoAo, ct.nguyenLieu, muc.ngay).lo
  }
  return { canMua: [...canMua.values()], thieuTheoMon }
}

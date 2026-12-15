// ✦ Tìm công thức: kiểm JSON AI trả về, khớp nguyên liệu với bảng món để so Kho và vào Đi chợ,
// đổi thành CongThuc (nguon 'ai') để dùng chung chỗ hiện nguyên liệu, Lên món, Đi chợ.

import { boDau } from '../data/ngay'
import type { CongThuc, MonAn } from '../types'

export type NguyenLieuAI = { ten: string; dinhLuong: string; gam: number; monId: string | null; luong: number }

export type CongThucAI = {
  ten: string
  soPhut: number
  kcal: number
  proteinG: number
  carbG: number
  fatG: number
  nguyenLieu: NguyenLieuAI[]
  cacBuoc: string[]
}

export type KetQuaTimCongThuc = { loiNhan: string; congThuc: CongThucAI[]; tuChoi: string | null }

const chuoi = (x: unknown, dai: number) => (typeof x === 'string' ? x.trim().slice(0, dai) : '')
const so = (x: unknown, toiDa: number) => (typeof x === 'number' && x >= 0 && x <= toiDa ? x : null)

/** Khớp tên AI với nguyên liệu trong bảng: trùng tên không dấu, hoặc tên bảng nằm trọn trong tên AI. */
export function khopNguyenLieu(ten: string, bang: readonly MonAn[]): MonAn | null {
  const k = boDau(ten)
  const nl = bang.filter((m) => m.loai === 'nguyen_lieu')
  const dung = nl.find((m) => boDau(m.ten) === k)
  if (dung) return dung
  let tot: MonAn | null = null
  for (const m of nl) {
    const tm = boDau(m.ten)
    if (` ${k} `.includes(` ${tm} `) && (!tot || tm.length > boDau(tot.ten).length)) tot = m
  }
  return tot
}

/** Kiểm kết quả của hàm tim-cong-thuc. Bỏ công thức thiếu tên, số hoặc nguyên liệu. null khi không dùng được. */
export function kiemTraCongThucAI(raw: unknown, bang: readonly MonAn[]): KetQuaTimCongThuc | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const r = raw as Record<string, unknown>
  const tuChoi = chuoi(r.tu_choi, 200) || null
  const congThuc: CongThucAI[] = []
  for (const x of Array.isArray(r.cong_thuc) ? r.cong_thuc.slice(0, 3) : []) {
    if (!x || typeof x !== 'object') continue
    const c = x as Record<string, unknown>
    const ten = chuoi(c.ten, 80)
    const kcal = so(c.kcal, 2000)
    const proteinG = so(c.protein_g, 200)
    if (!ten || kcal === null || proteinG === null) continue
    const nguyenLieu: NguyenLieuAI[] = []
    for (const y of Array.isArray(c.nguyen_lieu) ? c.nguyen_lieu.slice(0, 12) : []) {
      if (!y || typeof y !== 'object') continue
      const n = y as Record<string, unknown>
      const tenNl = chuoi(n.ten, 40)
      if (!tenNl) continue
      const gam = so(n.gam, 2000) ?? 0
      const m = khopNguyenLieu(tenNl, bang)
      nguyenLieu.push({
        ten: m?.ten ?? tenNl,
        dinhLuong: chuoi(n.dinh_luong, 60) || (gam ? `${gam} g` : 'vừa ăn'),
        gam,
        monId: m?.id ?? null,
        luong: m && gam && m.khauPhanG ? Math.round((gam / m.khauPhanG) * 100) / 100 : 0,
      })
    }
    if (!nguyenLieu.length) continue
    const cacBuoc = (Array.isArray(c.cac_buoc) ? c.cac_buoc : []).map((b) => chuoi(b, 160)).filter(Boolean).slice(0, 8)
    congThuc.push({
      ten,
      soPhut: so(c.so_phut, 180) ?? 20,
      kcal,
      proteinG,
      carbG: so(c.carb_g, 400) ?? 0,
      fatG: so(c.fat_g, 200) ?? 0,
      nguyenLieu,
      cacBuoc,
    })
  }
  const loiNhan = chuoi(r.loi_nhan, 200)
  if (!congThuc.length && !tuChoi) return null
  return { loiNhan, congThuc, tuChoi }
}

/** Đổi công thức AI (đã lưu món ăn monId) thành CongThuc để dùng chung. Chỉ nguyên liệu khớp bảng mới so Kho được. */
export function sangCongThuc(c: CongThucAI, monId: string | null, id: string): CongThuc {
  return {
    id,
    ten: c.ten,
    monId,
    loaiDam: 'ai',
    soPhut: c.soPhut,
    cacBuoc: c.cacBuoc,
    nguon: 'ai',
    kcal: c.kcal,
    proteinG: c.proteinG,
    carbG: c.carbG,
    fatG: c.fatG,
    nguyenLieu: c.nguyenLieu.filter((n) => n.monId).map((n) => ({ monId: n.monId!, luong: n.luong })),
  }
}

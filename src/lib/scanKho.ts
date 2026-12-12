// Kiểm kết quả JSON của hàm scan-kho trước khi hiện bảng xác nhận nhập Kho.
// AI chỉ chọn tên nguyên liệu có sẵn và đếm số phần; hạn dùng app tự tính, không lấy từ AI.

import type { DongKhoAI } from '../types'

const toiDaSoLuong = 100
const nguongCanhBao = 0.6

export type KetQuaKhoAI = {
  /** Dòng nhập được (khớp bảng món), mỗi nguyên liệu một dòng. */
  dong: DongKhoAI[]
  /** Thứ AI thấy mà bảng món không có: chỉ hiện, không nhập. */
  khongKhop: string[]
}

/**
 * null nếu JSON sai định dạng.
 * `nguyenLieuTheoTen`: ten_mon (đúng chữ) → id dòng loai = nguyen_lieu trong bảng foods.
 * - Tên khớp → dòng nhập được; không khớp (kể cả null) → khongKhop.
 * - so_phan không phải số > 0 → bỏ dòng; làm tròn 1 chữ số thập phân, tối đa 100.
 * - Trùng nguyên liệu: cộng số phần, lấy độ tự tin thấp hơn.
 * - Độ tự tin kẹp về 0–1; dưới 0,6 thì canhBao.
 */
export function kiemTraKetQuaKho(raw: unknown, nguyenLieuTheoTen: ReadonlyMap<string, string>): KetQuaKhoAI | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const r = raw as Record<string, unknown>
  if (!Array.isArray(r.dong)) return null
  if (r.co_thuc_pham === false) return { dong: [], khongKhop: [] }
  const theoMon = new Map<string, DongKhoAI>()
  const khongKhop: string[] = []
  for (const d of r.dong) {
    if (!d || typeof d !== 'object') continue
    const x = d as Record<string, unknown>
    const tenGoc = typeof x.ten_goc === 'string' ? x.ten_goc.trim() : ''
    const tenBang = typeof x.ten_trong_danh_sach === 'string' ? x.ten_trong_danh_sach.trim() : ''
    const monId = tenBang ? nguyenLieuTheoTen.get(tenBang) : undefined
    if (!monId) {
      if (tenGoc && !khongKhop.includes(tenGoc)) khongKhop.push(tenGoc)
      continue
    }
    const so = typeof x.so_phan === 'number' && Number.isFinite(x.so_phan) ? x.so_phan : 0
    if (so <= 0) continue
    const doTuTin = Math.min(1, Math.max(0, typeof x.do_tu_tin === 'number' ? x.do_tu_tin : 0))
    const cu = theoMon.get(monId)
    const soLuong = Math.min(toiDaSoLuong, Math.round(((cu?.soLuong ?? 0) + so) * 10) / 10)
    const tin = cu ? Math.min(cu.doTuTin, doTuTin) : doTuTin
    theoMon.set(monId, {
      tenGoc: cu ? `${cu.tenGoc}; ${tenGoc || tenBang}` : tenGoc || tenBang,
      monId,
      soLuong,
      doTuTin: tin,
      canhBao: tin < nguongCanhBao,
    })
  }
  return { dong: [...theoMon.values()], khongKhop }
}

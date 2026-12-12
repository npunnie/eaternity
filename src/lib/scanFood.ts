// Kiểm kết quả JSON của hàm scan-food trước khi hiện cho người dùng chọn.
// Món trong bảng: chỉ lấy mã món (số dinh dưỡng lấy từ bảng). Món lạ: giữ số AI ước tính, gắn nhãn ước tính.

import type { MonAIDoan } from '../types'

const so = (x: unknown) => (typeof x === 'number' && Number.isFinite(x) && x >= 0 ? x : null)

export function docUocTinh(x: unknown): MonAIDoan['uocTinh'] {
  if (!x || typeof x !== 'object') return null
  const r = x as Record<string, unknown>
  const [kcal, proteinG, carbG, fatG] = [so(r.kcal), so(r.protein_g), so(r.carb_g), so(r.fat_g)]
  if (kcal === null || proteinG === null || carbG === null || fatG === null || kcal === 0) return null
  return { kcal: Math.round(kcal), proteinG, carbG, fatG }
}

/**
 * Trả tối đa 3 món, xếp theo độ tự tin giảm dần; null nếu JSON sai định dạng.
 * `monTheoTen`: ten_mon (đúng chữ) → id món trong bảng foods.
 * - Tên có trong bảng → monId, bỏ số AI (kể cả khi AI ghi trong_danh_sach = false).
 * - Tên không có trong bảng → cần uoc_tinh hợp lệ, thiếu thì bỏ món đó.
 * - Trùng tên: giữ lần đầu. Độ tự tin kẹp về 0–1.
 */
export function kiemTraKetQuaScan(raw: unknown, monTheoTen: ReadonlyMap<string, string>): MonAIDoan[] | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const r = raw as Record<string, unknown>
  if (!Array.isArray(r.mon)) return null
  if (r.la_do_an === false) return []
  const ds: MonAIDoan[] = []
  const daCo = new Set<string>()
  for (const m of r.mon) {
    if (!m || typeof m !== 'object') continue
    const x = m as Record<string, unknown>
    const ten = typeof x.ten_mon === 'string' ? x.ten_mon.trim() : ''
    if (!ten || daCo.has(ten)) continue
    const doTuTin = Math.min(1, Math.max(0, typeof x.do_tu_tin === 'number' ? x.do_tu_tin : 0))
    const monId = monTheoTen.get(ten) ?? null
    const uocTinh = monId ? null : docUocTinh(x.uoc_tinh)
    if (!monId && !uocTinh) continue
    daCo.add(ten)
    ds.push({ ten, monId, doTuTin, uocTinh })
  }
  return ds.sort((a, b) => b.doTuTin - a.doTuTin).slice(0, 3)
}

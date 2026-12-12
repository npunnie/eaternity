// Kiểm kết quả JSON của hàm scan-menu trước khi xếp món bằng Meal Picker.
// Món trong bảng: chỉ lấy mã món (số dinh dưỡng lấy từ bảng). Món lạ: giữ số AI ước tính. Giá chỉ để hiện.

import type { MonMenuAI } from '../types'
import { docUocTinh } from './scanFood'

const toiDaMon = 40

/**
 * Trả danh sách món theo thứ tự trên menu; null nếu JSON sai định dạng.
 * `monTheoTen`: ten_mon (đúng chữ) → id món trong bảng foods.
 * - ten_trong_danh_sach có trong bảng → monId, bỏ số AI.
 * - Không khớp → cần uoc_tinh hợp lệ, thiếu thì bỏ món đó.
 * - Giá không phải số ≥ 0 → null. Trùng tên trên menu: giữ lần đầu. Độ tự tin kẹp về 0–1. Tối đa 40 món.
 */
export function kiemTraKetQuaMenu(raw: unknown, monTheoTen: ReadonlyMap<string, string>): MonMenuAI[] | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const r = raw as Record<string, unknown>
  if (!Array.isArray(r.mon)) return null
  if (r.la_menu === false) return []
  const ds: MonMenuAI[] = []
  const daCo = new Set<string>()
  for (const m of r.mon) {
    if (ds.length >= toiDaMon) break
    if (!m || typeof m !== 'object') continue
    const x = m as Record<string, unknown>
    const ten = typeof x.ten_tren_menu === 'string' ? x.ten_tren_menu.trim() : ''
    if (!ten || daCo.has(ten.toLowerCase())) continue
    const tenBang = typeof x.ten_trong_danh_sach === 'string' ? x.ten_trong_danh_sach.trim() : ''
    const monId = (tenBang && monTheoTen.get(tenBang)) || null
    const uocTinh = monId ? null : docUocTinh(x.uoc_tinh)
    if (!monId && !uocTinh) continue
    const gia = typeof x.gia === 'number' && Number.isFinite(x.gia) && x.gia >= 0 ? Math.round(x.gia) : null
    const doTuTin = Math.min(1, Math.max(0, typeof x.do_tu_tin === 'number' ? x.do_tu_tin : 0))
    daCo.add(ten.toLowerCase())
    ds.push({ tenTrenMenu: ten, gia, monId, doTuTin, uocTinh })
  }
  return ds
}

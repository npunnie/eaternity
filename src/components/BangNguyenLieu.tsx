import { vi } from '../i18n/vi'
import { dinhLuong } from '../lib/dinhLuong'
import { luongDangCo } from '../lib/kho'
import type { LoKho, MonAn, Ngay, NguyenLieuCongThuc } from '../types'

const t = vi.nguyenLieu

/**
 * Nguyên liệu của món tự nấu, định lượng dễ đo ("2 quả (100 g)"), so với Kho:
 * đủ, Kho có bao nhiêu, thiếu bao nhiêu (phần thiếu vào Đi chợ khi Lên món).
 */
export function BangNguyenLieu(props: {
  nguyenLieu: readonly NguyenLieuCongThuc[]
  monTheoId: ReadonlyMap<string, MonAn>
  lo: readonly LoKho[]
  coSan: ReadonlySet<string>
  ngay: Ngay
  nho?: boolean
}) {
  return (
    <ul className={`flex flex-col gap-1 ${props.nho ? 'text-xs' : 'text-sm'}`}>
      {props.nguyenLieu.map(({ monId, luong }) => {
        const mon = props.monTheoId.get(monId)
        const co = luongDangCo(props.lo, monId, props.ngay)
        const thieu = luong > 0 ? Math.max(luong - co, 0) : co > 0 ? 0 : luong
        let trangThai: string
        let mau = 'text-muted'
        if (props.coSan.has(monId)) trangThai = t.luonCo
        else if (luong > 0 && thieu > 0) {
          trangThai = co > 0 ? t.thieu(dinhLuong(thieu, mon)) : t.chuaCo
          mau = 'text-red-700'
        } else if (luong === 0 && co === 0) {
          trangThai = t.chuaCo
          mau = 'text-red-700'
        } else trangThai = t.du(luong > 0 ? dinhLuong(co, mon) : '')
        return (
          <li key={monId} className="flex justify-between gap-2">
            <span>
              <span className="font-semibold">{mon?.ten ?? monId}</span>
              <span className="text-muted"> · {dinhLuong(luong, mon)}</span>
            </span>
            <span className={`shrink-0 text-right ${mau}`}>{trangThai}</span>
          </li>
        )
      })}
    </ul>
  )
}

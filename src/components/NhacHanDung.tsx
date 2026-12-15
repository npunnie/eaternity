import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router'
import { homNay, kho } from '../data'
import { vi } from '../i18n/vi'
import { guiThongBao, ngheNhacThu, noiDungNhac, type NoiDungNhac } from '../lib/nhacHan'
import { denGioNhac, docNhac, luuNhac } from '../lib/thietBi'
import { ngayHienThi } from './ngayHienThi'

const t = vi.nhacHan

/**
 * Nhắc đồ sắp hết hạn theo cài đặt ở Hồ sơ: mỗi ngày một lần, sau giờ nhắc, khi app đang mở.
 * Hiện thẻ nhắc trong app (giống demo) và gửi thông báo trình duyệt nếu đã được cho phép.
 */
export function NhacHanDung() {
  const [nhac, setNhac] = useState<(NoiDungNhac & { luc: string }) | null>(null)

  const hien = useCallback(async (thu: boolean) => {
    const c = docNhac()
    const ngay = homNay()
    if (!thu && !denGioNhac(c, ngay, new Date().getHours())) return
    try {
      const [lo, mon] = await Promise.all([kho.danhSachLo(), kho.danhSachMon()])
      const ten = new Map(mon.map((m) => [m.id, m.ten]))
      const nd = noiDungNhac(lo, (id) => ten.get(id) ?? id, ngay, c.truoc)
      if (!thu) luuNhac({ ...docNhac(), daNhac: ngay })
      if (!thu && !nd.coDo) return
      setNhac({ ...nd, luc: `${ngayHienThi()} · ${String(thu ? new Date().getHours() : c.gio).padStart(2, '0')}:00` })
      guiThongBao(nd.tieuDe, nd.noiDung)
    } catch {
      // Không đọc được Kho: lần sau thử lại.
    }
  }, [])

  useEffect(() => {
    const dau = window.setTimeout(() => void hien(false), 0)
    const hen = window.setInterval(() => void hien(false), 5 * 60 * 1000)
    const khiHien = () => document.visibilityState === 'visible' && void hien(false)
    document.addEventListener('visibilitychange', khiHien)
    const bo = ngheNhacThu(() => void hien(true))
    return () => {
      window.clearTimeout(dau)
      window.clearInterval(hen)
      document.removeEventListener('visibilitychange', khiHien)
      bo()
    }
  }, [hien])

  if (!nhac) return null
  const dong = () => setNhac(null)
  return (
    <div
      role="alert"
      className="fixed inset-x-2.5 top-2.5 z-40 mx-auto flex max-w-[520px] items-start gap-2.5 rounded-[18px] border border-[#F5C9AE] bg-white/[.98] px-3 py-2.5 shadow-[0_10px_30px_rgba(90,50,20,.28)]"
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#FFF1CC] text-2xl" aria-hidden="true">
        🔔
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-[3px]">
        <p className="text-[11px] font-bold text-muted">
          {vi.appName} · {nhac.luc}
        </p>
        <p className="text-sm font-bold">{nhac.tieuDe}</p>
        <p className="text-xs leading-snug">{nhac.noiDung}</p>
        <div className="mt-1 flex gap-1.5">
          {nhac.coDo && (
            <Link
              to="/goi-y-mon?kho=1"
              onClick={dong}
              className="flex min-h-9 items-center rounded-full bg-[#2F6E95] px-3 text-xs font-bold text-white"
            >
              {t.goiYMon}
            </Link>
          )}
          <button type="button" onClick={dong} className="min-h-9 rounded-full border border-line bg-white px-3 text-xs font-semibold">
            {t.deSau}
          </button>
        </div>
      </div>
      <button type="button" onClick={dong} aria-label={t.dong} className="size-8 text-lg text-muted">
        ×
      </button>
    </div>
  )
}

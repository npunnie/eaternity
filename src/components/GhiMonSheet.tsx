import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { homNay, kho } from '../data'
import { vi } from '../i18n/vi'
import { baoDaGhi, ngheMoGhiMon } from '../lib/suKien'
import { GhiBangChu } from './GhiBangChu'

const t = vi.khung

// Bảng "Mình đã ăn gì?" mở từ nút "+ Ghi món" (menu trái) hoặc nút "+" (thanh dưới), theo demo:
// 2 ô lớn (Chụp ảnh món, + 250 ml nước), ô gõ món, rồi các lối khác (Menu quán, Nhập Kho bằng ảnh, Thử "nếu…").
export function GhiMonSheet() {
  const [mo, setMo] = useState(false)
  const [lan, setLan] = useState(0)

  useEffect(
    () =>
      ngheMoGhiMon(() => {
        setLan((n) => n + 1)
        setMo(true)
      }),
    [],
  )
  useEffect(() => {
    if (!mo) return
    const phim = (e: KeyboardEvent) => e.key === 'Escape' && setMo(false)
    window.addEventListener('keydown', phim)
    return () => window.removeEventListener('keydown', phim)
  }, [mo])

  if (!mo) return null
  const dong = () => setMo(false)
  const themNuoc = async () => {
    try {
      const n = await kho.themNuoc(250)
      baoDaGhi({ nhan: t.daThemNuoc, lam: () => kho.xoaNuoc(n.id) })
      dong()
    } catch {
      /* lỗi mạng: giữ bảng mở để bấm lại */
    }
  }
  const o = 'flex min-h-[52px] items-center gap-2 rounded-[14px] bg-cream p-2.5 text-sm font-bold hover:bg-[#F3EBD3]'
  const nho = 'flex min-h-[34px] items-center rounded-full border border-line px-3 text-xs font-semibold hover:border-brand'
  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center lg:items-center">
      <button type="button" aria-label={t.dong} onClick={dong} className="absolute inset-0 bg-ink/40" />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.ghiMonNhan}
        className="relative flex max-h-[88dvh] w-full max-w-md flex-col gap-2.5 overflow-y-auto rounded-t-[22px] bg-white px-4 pb-4 pt-3 lg:max-w-lg lg:rounded-[22px]"
      >
        <div className="flex items-center justify-between">
          <span className="text-base font-bold">{vi.pages.nhatKy.chu.tieuDe}</span>
          <button
            type="button"
            onClick={dong}
            aria-label={t.dong}
            className="flex size-9 items-center justify-center rounded-full text-lg hover:bg-cream"
          >
            ×
          </button>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Link to="/chup-anh" onClick={dong} className={o}>
            <span className="text-xl" aria-hidden="true">
              📷
            </span>
            {t.chupAnh}
          </Link>
          <button type="button" onClick={() => void themNuoc()} className={o}>
            <span className="text-xl" aria-hidden="true">
              💧
            </span>
            {t.nuoc}
          </button>
        </div>
        <GhiBangChu key={lan} nhung ngay={homNay()} onDaLuu={dong} />
        <div className="flex flex-wrap items-center gap-1.5 border-t border-line pt-2.5">
          <span className="text-xs text-muted">{t.khac}</span>
          <Link to="/menu-quan" onClick={dong} className={nho}>
            {t.menuQuan}
          </Link>
          <Link to="/nhap-kho-anh?che_do=hoa_don" onClick={dong} className={nho}>
            {t.nhapKhoAnh}
          </Link>
          <Link to="/what-if" onClick={dong} className={nho}>
            {t.thuNeu}
          </Link>
        </div>
      </div>
    </div>
  )
}

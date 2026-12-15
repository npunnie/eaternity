import { NavLink } from 'react-router'
import { vi } from '../i18n/vi'
import { moGhiMon } from '../lib/suKien'
import { LeafIcon } from './Icons'
import { navItems } from './navItems'
import { ngayHienThi } from './ngayHienThi'
import { useSoCanhBao } from './useSoCanhBao'

// Menu bên trái (từ 1024 px), theo demo: rộng 210 px, logo, 6 mục, nút "+ Ghi món", ngày ở đáy.
export function Sidebar() {
  const canhBao = useSoCanhBao()
  return (
    <aside className="sticky top-0 hidden h-dvh w-[210px] shrink-0 flex-col gap-[18px] border-r border-line bg-white/70 px-3 py-[18px] backdrop-blur lg:flex">
      <div className="flex items-center gap-2 px-1.5">
        <LeafIcon className="size-7" />
        <span className="text-[17px] font-bold text-brand">{vi.appName}</span>
      </div>
      <nav aria-label="Điều hướng chính">
        <ul className="flex flex-col gap-1">
          {navItems.map((n) => (
            <li key={n.to}>
              <NavLink
                to={n.to}
                end={n.to === '/'}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm transition-colors ${
                    isActive ? `${n.activeBg} font-bold text-ink` : 'font-medium text-muted hover:bg-cream'
                  }`
                }
              >
                <span className="relative">
                  <n.Icon className="size-5" />
                  {n.to === '/kho' && canhBao > 0 && (
                    <span className="absolute -right-1.5 -top-1.5 flex size-4 items-center justify-center rounded-full bg-red-600 text-[10px] font-bold text-white">
                      {canhBao}
                      <span className="sr-only"> đồ sắp hết hạn</span>
                    </span>
                  )}
                </span>
                {'labelDai' in n ? n.labelDai : n.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <button
        type="button"
        onClick={moGhiMon}
        className="flex min-h-11 items-center justify-center gap-1.5 rounded-full bg-brand text-sm font-bold text-white hover:bg-brand-strong"
      >
        <span className="text-xl leading-none" aria-hidden="true">
          +
        </span>
        {vi.khung.moGhiMon}
      </button>
      <p className="mt-auto flex items-center gap-1.5 px-1.5 text-xs font-semibold text-muted">📅 {ngayHienThi()}</p>
    </aside>
  )
}

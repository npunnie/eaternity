import { NavLink } from 'react-router'
import { vi } from '../i18n/vi'
import { moGhiMon } from '../lib/suKien'
import { navItems } from './navItems'
import { useSoCanhBao } from './useSoCanhBao'

const muc = navItems.filter((n) => !('chiMayTinh' in n))

// Thanh dưới trên điện thoại, theo demo: cao 72 px, 2 mục, nút "+" tròn 58 px ở giữa (Ghi món), 2 mục.
export function BottomNav() {
  const canhBao = useSoCanhBao()
  const o = (n: (typeof muc)[number]) => (
    <NavLink
      key={n.to}
      to={n.to}
      end={n.to === '/'}
      className={({ isActive }) =>
        `flex h-[72px] flex-col items-center justify-center gap-[3px] text-[11px] leading-tight ${
          isActive ? 'font-bold text-ink' : 'font-medium text-muted'
        }`
      }
    >
      {({ isActive }) => (
        <>
          <span className={`relative flex h-7 w-10 items-center justify-center rounded-full ${isActive ? n.activeBg : ''}`}>
            <n.Icon className="size-5" />
            {n.to === '/kho' && canhBao > 0 && (
              <span className="absolute -right-0.5 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-600 px-1 text-[11px] font-bold text-white">
                {canhBao}
                <span className="sr-only"> đồ sắp hết hạn</span>
              </span>
            )}
          </span>
          {n.label}
        </>
      )}
    </NavLink>
  )
  return (
    <nav aria-label="Điều hướng chính" className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-white lg:hidden">
      <div className="mx-auto grid h-[72px] max-w-md grid-cols-5">
        {muc.slice(0, 2).map(o)}
        <div className="flex items-start justify-center">
          <button
            type="button"
            onClick={moGhiMon}
            aria-label={vi.khung.moGhiMon}
            className="-mt-5 flex size-[58px] items-center justify-center rounded-full bg-brand text-3xl font-light text-white shadow-lg hover:bg-brand-strong"
          >
            +
          </button>
        </div>
        {muc.slice(2).map(o)}
      </div>
    </nav>
  )
}

import { Link, Outlet } from 'react-router'
import { vi } from '../i18n/vi'
import { BottomNav } from './BottomNav'
import { Decor } from './Decor'
import { ChatIcon, LeafIcon } from './Icons'
import { Sidebar } from './Sidebar'
import { ThongBaoHoanTac } from './ThongBaoHoanTac'

// Khung chung. Máy tính (từ 1024 px): menu bên trái, nội dung rộng tới 72rem.
// Điện thoại: thanh trên + thanh điều hướng dưới, nội dung một cột.
export function Layout() {
  return (
    <div className="relative isolate min-h-dvh lg:flex">
      <Decor />
      <Sidebar />
      <div className="min-w-0 flex-1 pb-20 lg:pb-0">
        <header className="sticky top-0 z-10 border-b border-line bg-cream/95 backdrop-blur lg:hidden">
          <div className="mx-auto flex h-14 max-w-md items-center gap-2 px-4">
            <LeafIcon className="size-6" />
            <span className="text-lg font-bold text-brand">{vi.appName}</span>
            <Link
              to="/tro-ly"
              className="ml-auto flex h-9 items-center gap-1 rounded-full border border-[#C7DEEC] bg-white px-3 text-xs font-bold text-[#235673]"
            >
              <ChatIcon className="size-4" />
              {vi.nav.troLy}
            </Link>
          </div>
        </header>
        <main className="mx-auto flex max-w-md flex-col gap-4 px-4 py-5 lg:max-w-6xl lg:gap-6 lg:px-10 lg:py-10">
          <Outlet />
        </main>
      </div>
      <BottomNav />
      <ThongBaoHoanTac />
    </div>
  )
}

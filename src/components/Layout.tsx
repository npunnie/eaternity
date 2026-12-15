import { Link, Outlet } from 'react-router'
import { vi } from '../i18n/vi'
import { BottomNav } from './BottomNav'
import { Decor } from './Decor'
import { GhiMonSheet } from './GhiMonSheet'
import { ChatIcon, LeafIcon, UserIcon } from './Icons'
import { ngayHienThi } from './ngayHienThi'
import { NhacHanDung } from './NhacHanDung'
import { Sidebar } from './Sidebar'
import { ThongBaoHoanTac } from './ThongBaoHoanTac'

// Khung chung theo demo. Máy tính (từ 1024 px): menu trái 210 px, nội dung rộng tới 960 px.
// Điện thoại: thanh trên 56 px (logo, ngày, Trợ lý, Hồ sơ), thanh dưới có nút "+" Ghi món.
export function Layout() {
  return (
    <div className="relative isolate min-h-dvh lg:flex">
      <Decor />
      <Sidebar />
      <div className="min-w-0 flex-1 pb-24 lg:pb-0">
        <header className="sticky top-0 z-10 border-b border-line bg-cream/95 backdrop-blur lg:hidden">
          <div className="mx-auto flex h-14 max-w-md items-center gap-1.5 px-[18px]">
            <LeafIcon className="size-6" />
            <span className="text-[17px] font-bold text-brand">{vi.appName}</span>
            <span className="ml-auto rounded-full bg-white px-2.5 py-1.5 text-xs font-semibold text-muted">
              {ngayHienThi()}
            </span>
            <Link
              to="/tro-ly"
              aria-label={vi.khung.tenNgan.troLy}
              className="ml-1.5 flex h-9 items-center gap-1 rounded-full border border-[#C7DEEC] bg-white px-2.5 text-xs font-bold text-[#235673]"
            >
              <ChatIcon className="size-4" />
              {vi.khung.tenNgan.troLy}
            </Link>
            <Link
              to="/ho-so"
              aria-label={vi.nav.hoSo}
              className="flex size-9 items-center justify-center rounded-full border border-line bg-white"
            >
              <UserIcon className="size-5" />
            </Link>
          </div>
        </header>
        <main className="mx-auto flex max-w-md flex-col gap-4 px-4 py-5 lg:max-w-[960px] lg:gap-6 lg:px-8 lg:pb-8 lg:pt-[26px]">
          <Outlet />
        </main>
      </div>
      <BottomNav />
      <GhiMonSheet />
      <ThongBaoHoanTac />
      <NhacHanDung />
    </div>
  )
}

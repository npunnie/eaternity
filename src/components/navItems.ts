import { vi } from '../i18n/vi'
import { ChatIcon, DiaryIcon, FridgeIcon, HomeIcon, SparkIcon, UserIcon } from './Icons'

// Mục điều hướng theo demo. Máy tính: menu trái đủ 6 mục (labelDai). Điện thoại: thanh dưới 4 mục + nút "+" ở giữa;
// Trợ lý và Hồ sơ ở thanh trên (chiMayTinh). What-if mở từ bảng Ghi món và Tổng quan.
export const navItems = [
  { to: '/', label: vi.nav.tongQuan, Icon: HomeIcon, activeBg: 'bg-[#E3F2D9]' },
  { to: '/nhat-ky', label: vi.nav.nhatKy, Icon: DiaryIcon, activeBg: 'bg-[#FFF0DC]' },
  { to: '/goi-y-mon', label: vi.nav.goiYMon, Icon: SparkIcon, activeBg: 'bg-[#F1E8FC]' },
  { to: '/kho', label: vi.khung.tenNgan.kho, labelDai: vi.khung.tenNgan.khoDai, Icon: FridgeIcon, activeBg: 'bg-[#E1EEF7]' },
  { to: '/tro-ly', label: vi.nav.troLy, Icon: ChatIcon, activeBg: 'bg-[#E1EEF7]', chiMayTinh: true },
  { to: '/ho-so', label: vi.nav.hoSo, Icon: UserIcon, activeBg: 'bg-[#E3EFFA]', chiMayTinh: true },
] as const

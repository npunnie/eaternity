import { vi } from '../i18n/vi'
import { ChatIcon, DiaryIcon, FridgeIcon, HomeIcon, SparkIcon, UserIcon } from './Icons'

// Danh sách mục điều hướng dùng chung cho menu bên trái (máy tính) và thanh dưới (điện thoại).
// activeBg: màu nền khi đang chọn, cùng tông với icon. chiMayTinh: không có ở thanh dưới (điện thoại dùng nút trên thanh trên).
export const navItems = [
  { to: '/', label: vi.nav.tongQuan, Icon: HomeIcon, activeBg: 'bg-[#E3F2D9]' },
  { to: '/nhat-ky', label: vi.nav.nhatKy, Icon: DiaryIcon, activeBg: 'bg-[#FFF0DC]' },
  { to: '/goi-y-mon', label: vi.nav.goiYMon, Icon: SparkIcon, activeBg: 'bg-[#F1E8FC]' },
  { to: '/kho', label: vi.nav.kho, Icon: FridgeIcon, activeBg: 'bg-[#E1EEF7]' },
  { to: '/tro-ly', label: vi.nav.troLy, Icon: ChatIcon, activeBg: 'bg-[#E1EEF7]', chiMayTinh: true },
  { to: '/what-if', label: vi.nav.whatIf, Icon: SparkIcon, activeBg: 'bg-[#FFF0DC]', chiMayTinh: true },
  { to: '/ho-so', label: vi.nav.hoSo, Icon: UserIcon, activeBg: 'bg-[#E3EFFA]' },
]

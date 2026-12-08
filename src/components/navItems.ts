import { vi } from '../i18n/vi'
import { DiaryIcon, HomeIcon, SparkIcon, UserIcon } from './Icons'

// Danh sách mục điều hướng dùng chung cho menu bên trái (máy tính) và thanh dưới (điện thoại).
// activeBg: màu nền khi đang chọn, cùng tông với icon.
export const navItems = [
  { to: '/', label: vi.nav.tongQuan, Icon: HomeIcon, activeBg: 'bg-[#FBE3D3]' },
  { to: '/nhat-ky', label: vi.nav.nhatKy, Icon: DiaryIcon, activeBg: 'bg-[#FDEBD3]' },
  { to: '/goi-y-mon', label: vi.nav.goiYMon, Icon: SparkIcon, activeBg: 'bg-[#E4EFF7]' },
  { to: '/ho-so', label: vi.nav.hoSo, Icon: UserIcon, activeBg: 'bg-[#E4EFF7]' },
]

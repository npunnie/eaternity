import type { ReactNode } from 'react'
import type { Bua } from '../types'

// Mỗi bữa một biểu tượng và một màu.
export const buaGiaoDien: Record<Bua, { mau: string; icon: ReactNode }> = {
  sang: {
    mau: 'bg-[#FFF1CC]',
    icon: (
      <svg viewBox="0 0 24 24" className="size-6" aria-hidden="true">
        <path d="M5 17a7 7 0 0 1 14 0Z" fill="#F5E84B" />
        <path
          d="M2 17h20M12 4v3M4.9 9.9l1.8 1.3M19.1 9.9l-1.8 1.3"
          stroke="#E0A23A"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
  trua: {
    mau: 'bg-[#FFE4CC]',
    icon: (
      <svg viewBox="0 0 24 24" className="size-6" aria-hidden="true">
        <circle cx="12" cy="12" r="5" fill="#F28C28" />
        <path
          d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"
          stroke="#F28C28"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
  toi: {
    mau: 'bg-[#DDEBF4]',
    icon: (
      <svg viewBox="0 0 24 24" className="size-6" aria-hidden="true">
        <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z" fill="#2F6E95" />
        <path d="M17 4l.6 1.4L19 6l-1.4.6L17 8l-.6-1.4L15 6l1.4-.6Z" fill="#F5E84B" />
      </svg>
    ),
  },
  phu: {
    mau: 'bg-[#FDE3DC]',
    icon: (
      <svg viewBox="0 0 24 24" className="size-6" aria-hidden="true">
        <path d="M6 8h12l-1.4 12.2a1 1 0 0 1-1 .8H8.4a1 1 0 0 1-1-.8Z" fill="#F4A28C" />
        <path d="M5 8h14M12.5 8l2-6h3" stroke="#E76F51" strokeWidth="1.8" strokeLinecap="round" fill="none" />
        <circle cx="10" cy="16" r="1" fill="#fff" />
        <circle cx="13.5" cy="14" r="1" fill="#fff" />
      </svg>
    ),
  },
}

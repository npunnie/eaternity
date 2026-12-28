// Biểu tượng hai tông màu (nền nhạt + viền đậm), mỗi mục một màu riêng cho dễ nhận ra.
type IconProps = { className?: string }

const base = {
  viewBox: '0 0 24 24',
  'aria-hidden': true,
  strokeWidth: 1.8,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
}

export function LeafIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path
        d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"
        fill="#E7EAC2"
        stroke="#607829"
      />
      <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" fill="none" stroke="#607829" />
    </svg>
  )
}

export function HomeIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1Z" fill="#E7EAC2" stroke="#607829" />
    </svg>
  )
}

export function DiaryIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <rect x="4" y="3" width="16" height="18" rx="2.5" fill="#FDDDBA" stroke="#EE7302" />
      <path d="M8 8h8M8 12h8M8 16h5" fill="none" stroke="#EE7302" />
    </svg>
  )
}

export function SparkIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M11 3l2.2 5.8L19 11l-5.8 2.2L11 19l-2.2-5.8L3 11l5.8-2.2Z" fill="#FCEFC7" stroke="#293379" />
      <path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9Z" fill="#E5A300" stroke="none" />
    </svg>
  )
}

export function ChatIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path
        d="M4 5h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H10l-5 4v-4H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z"
        fill="#DADDEF"
        stroke="#293379"
      />
      <path d="M12 8l.9 2.1L15 11l-2.1.9L12 14l-.9-2.1L9 11l2.1-.9Z" fill="#293379" stroke="none" />
    </svg>
  )
}

export function UserIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <circle cx="12" cy="8" r="4" fill="#DADDEF" stroke="#293379" />
      <path d="M4 21c0-4 4-6 8-6s8 2 8 6Z" fill="#DADDEF" stroke="#293379" />
    </svg>
  )
}

export function FridgeIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <rect x="5" y="2.5" width="14" height="19" rx="3" fill="#DADDEF" stroke="#293379" />
      <path d="M5 10h14M8.5 6v1.5M8.5 13v3" stroke="#293379" />
    </svg>
  )
}

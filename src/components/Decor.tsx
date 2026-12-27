// Rau củ quả trang trí ở góc màn hình máy tính (hình phẳng, màu theo bảng màu Eatertinity).
// Chỉ để trang trí: ẩn với trình đọc màn hình, không nhận bấm.
const DO = '#B81817'
const CAM = '#EE7302'
const VANG = '#E5A300'
const XANH = '#A6AF32'
const LA = '#607829'

export function Decor() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 hidden overflow-hidden lg:block">
      <svg width="320" height="230" viewBox="0 0 320 230" className="absolute top-0 right-0">
        {/* Lá rau */}
        <path d="M300 -6C270 18 262 52 276 86C302 66 316 30 300 -6Z" fill={LA} />
        <path d="M300 -6C292 26 284 56 276 86" stroke="#fff" strokeOpacity={0.35} strokeWidth={2} fill="none" />
        {/* Cà rốt */}
        <path d="M212 34C228 26 246 34 248 50L170 130C163 134 157 128 161 121Z" fill={CAM} />
        <path d="M200 64l10 6M188 82l9 6M218 52l9 5" stroke="#fff" strokeOpacity={0.4} strokeWidth={2.5} strokeLinecap="round" />
        <path d="M244 40C252 22 266 14 280 16C270 26 260 34 248 46Z" fill={XANH} />
        <path d="M246 42C246 22 240 10 230 4C230 20 234 32 242 46Z" fill={LA} />
        {/* Cà chua */}
        <circle cx="282" cy="132" r="30" fill={DO} />
        <path d="M268 116C272 112 278 110 284 111" stroke="#fff" strokeOpacity={0.45} strokeWidth={4} strokeLinecap="round" fill="none" />
        <path d="M282 104l6 -8l2 9l9 -3l-6 8l8 4l-10 1l1 9l-6 -7l-6 7l1 -9l-10 -1l8 -4l-6 -8l9 3Z" fill={LA} />
        {/* Lát chanh */}
        <circle cx="222" cy="172" r="24" fill={VANG} />
        <circle cx="222" cy="172" r="18" fill="#FCEFC7" />
        <path d="M222 156v32M206 172h32M211 161l22 22M233 161l-22 22" stroke={VANG} strokeWidth={2.5} />
        {/* Hạt đậu */}
        <path d="M120 40C140 20 180 22 190 34C172 54 140 60 120 40Z" fill={XANH} />
        <circle cx="140" cy="38" r="6" fill={LA} />
        <circle cx="156" cy="36" r="6" fill={LA} />
        <circle cx="172" cy="35" r="6" fill={LA} />
      </svg>
      <svg width="300" height="220" viewBox="0 0 300 220" className="absolute bottom-0 left-64 opacity-80">
        {/* Quả cam */}
        <circle cx="70" cy="170" r="36" fill={CAM} />
        <circle cx="58" cy="158" r="5" fill="#fff" fillOpacity={0.35} />
        <path d="M70 134C76 120 88 114 100 116C94 128 84 134 70 134Z" fill={LA} />
        {/* Cà tím */}
        <path d="M150 120C176 126 190 160 178 190C168 214 132 214 122 190C114 170 122 146 150 120Z" fill="#293379" />
        <path d="M138 140C134 150 133 160 134 170" stroke="#fff" strokeOpacity={0.35} strokeWidth={4} strokeLinecap="round" fill="none" />
        <path d="M150 120C140 116 134 106 136 98C146 102 152 110 156 118C162 110 170 106 178 108C172 118 162 124 150 120Z" fill={XANH} />
        {/* Nấm */}
        <path d="M216 186h20l4 34h-28Z" fill="#FCEFC7" />
        <path d="M196 188C196 160 256 160 256 188Z" fill={DO} />
        <circle cx="214" cy="176" r="4" fill="#fff" />
        <circle cx="236" cy="172" r="3" fill="#fff" />
        {/* Lá */}
        <path d="M10 120C20 92 46 82 66 92C58 116 34 128 10 120Z" fill={XANH} />
        <path d="M14 118C30 108 46 100 62 94" stroke="#fff" strokeOpacity={0.35} strokeWidth={2} fill="none" />
        <path d="M262 140C282 124 300 128 304 134C292 152 274 156 262 140Z" fill={LA} />
      </svg>
    </div>
  )
}

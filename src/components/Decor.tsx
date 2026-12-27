// Rau củ quả trang trí ở 4 góc vùng nội dung (máy tính), hình phẳng theo bảng màu Eatertinity.
// Chỉ để trang trí: ẩn với trình đọc màn hình, không nhận bấm, nằm dưới các thẻ.
const DO = '#B81817'
const CAM = '#EE7302'
const VANG = '#E5A300'
const XANH = '#A6AF32'
const LA = '#607829'
const CHAM = '#293379'
const KEM = '#FCEFC7'

/** Cành lá nhỏ có quả mọng. */
function NhanhLa({ x, y, xoay = 0 }: { x: number; y: number; xoay?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${xoay})`}>
      <path d="M0 0v26" stroke={LA} strokeWidth={2} />
      <path d="M0 8C-12 2 -16 -6 -14 -12C-4 -10 0 -2 0 8Z" fill={XANH} />
      <path d="M0 16C12 10 16 2 14 -4C4 -2 0 6 0 16Z" fill={LA} />
      <path d="M0 24C-11 20 -15 13 -13 8C-4 9 0 16 0 24Z" fill={XANH} />
      <circle cx="0" cy="-14" r="5" fill={DO} />
    </g>
  )
}

/** Lá cải xoăn màu chàm. */
function LaCai({ x, y, xoay = 0 }: { x: number; y: number; xoay?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${xoay})`} opacity={0.8}>
      <path
        d="M0 0C6 -10 16 -14 22 -10C20 -18 28 -26 36 -22C38 -30 48 -32 52 -26C58 -30 66 -26 64 -18C72 -16 72 -6 64 -4C70 2 64 10 56 8C56 16 46 18 42 12C38 20 28 20 26 12C20 18 10 14 12 6C4 8 -2 4 0 0Z"
        fill={CHAM}
      />
      <path d="M2 2C20 -4 40 -10 62 -14" stroke="#fff" strokeOpacity={0.4} strokeWidth={2} fill="none" />
    </g>
  )
}

export function Decor() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 hidden overflow-hidden lg:block">
      {/* Trên trái (cột hẹp cạnh menu): cà chua, đậu Hà Lan, cành lá */}
      <svg width="86" height="210" viewBox="0 0 86 210" className="absolute top-2 left-[212px]">
        <circle cx="42" cy="48" r="24" fill={CAM} />
        <path d="M28 38C32 33 37 31 42 31" stroke="#fff" strokeOpacity={0.45} strokeWidth={4} strokeLinecap="round" fill="none" />
        <path d="M42 26l4 -8l2 8l9 -2l-6 6l8 4l-10 0l1 9l-5 -7l-5 7l1 -9l-10 0l8 -4l-6 -6l9 2Z" fill={LA} />
        <g transform="translate(44 112) rotate(-70)">
          <path d="M-32 0C-21 -16 21 -16 32 0C21 14 -21 14 -32 0Z" fill={LA} />
          <circle cx="-14" cy="0" r="6" fill={XANH} />
          <circle cx="0" cy="0" r="6" fill={XANH} />
          <circle cx="14" cy="0" r="6" fill={XANH} />
        </g>
        <NhanhLa x={42} y={172} xoay={-10} />
      </svg>

      {/* Trên phải: lá cải, ớt chuông vàng, lát dưa leo, cành lá */}
      <svg width="190" height="250" viewBox="0 0 190 250" className="absolute top-2 right-0">
        <LaCai x={18} y={44} xoay={20} />
        <path d="M128 40C118 40 108 50 110 70C112 92 124 104 140 104C156 104 168 92 170 70C172 50 162 40 152 40C146 36 134 36 128 40Z" fill={VANG} />
        <path d="M122 60C120 70 122 82 128 90" stroke="#fff" strokeOpacity={0.4} strokeWidth={4} strokeLinecap="round" fill="none" />
        <path d="M140 40C140 30 144 24 150 20" stroke={LA} strokeWidth={5} strokeLinecap="round" fill="none" />
        <path d="M128 42C134 34 146 34 152 42C146 46 134 46 128 42Z" fill={LA} />
        <circle cx="150" cy="148" r="24" fill={LA} />
        <circle cx="150" cy="148" r="19" fill="#E7EAC2" />
        {[0, 60, 120, 180, 240, 300].map((g) => (
          <ellipse key={g} cx="150" cy="139" rx="2.5" ry="4.5" fill={LA} transform={`rotate(${g} 150 148)`} />
        ))}
        <NhanhLa x={154} y={206} xoay={15} />
      </svg>

      {/* Dưới trái (cột hẹp cạnh menu): hành boa rô, củ cải, cà rốt */}
      <svg width="86" height="330" viewBox="0 0 86 330" className="absolute bottom-0 left-[212px]">
        <g transform="translate(38 0)">
          <path d="M-8 86L-16 6L-5 4L-1 84Z" fill={LA} />
          <path d="M1 86L4 0L15 2L10 86Z" fill={XANH} />
          <path d="M8 88L24 14L33 18L17 90Z" fill={LA} />
          <rect x="-7" y="84" width="22" height="32" rx="6" fill="#FFFFFF" stroke="#D9D3B8" strokeWidth={1.5} />
          <rect x="-6" y="85" width="20" height="9" fill={XANH} opacity={0.6} />
          <path d="M-1 116l-4 10M4 116v12M9 116l4 10" stroke="#B9AE88" strokeWidth={2} strokeLinecap="round" />
        </g>
        <g transform="translate(40 202)">
          <path d="M-4 -24C-18 -36 -23 -48 -18 -55C-7 -50 -2 -38 -4 -24Z" fill={LA} />
          <path d="M4 -24C16 -38 26 -44 33 -39C26 -28 16 -24 4 -24Z" fill={XANH} />
          <path d="M0 -26C20 -26 27 -9 23 4C20 16 9 21 0 32C-9 21 -20 16 -23 4C-27 -9 -20 -26 0 -26Z" fill={DO} />
          <path d="M-12 -11C-14 -4 -12 4 -9 7" stroke="#fff" strokeOpacity={0.45} strokeWidth={4} strokeLinecap="round" fill="none" />
        </g>
        <g transform="translate(50 290) rotate(-30)">
          <path d="M-9 -34C-4 -39 4 -39 9 -34L2 34C1 38 -1 38 -2 34Z" fill={CAM} />
          <path d="M-5 -17l6 2M-3 0l5 2M-2 17l4 1" stroke="#fff" strokeOpacity={0.45} strokeWidth={2.5} strokeLinecap="round" />
          <path d="M0 -36C-5 -48 -3 -56 2 -60C5 -51 5 -43 0 -36Z" fill={LA} />
          <path d="M2 -36C9 -46 15 -50 20 -48C17 -41 10 -36 2 -36Z" fill={XANH} />
          <path d="M-2 -36C-10 -44 -17 -46 -20 -43C-15 -38 -9 -36 -2 -36Z" fill={XANH} />
        </g>
      </svg>

      {/* Dưới phải: lá cải, cam cắt lát, cà tím, chanh */}
      <svg width="280" height="200" viewBox="0 0 280 200" className="absolute right-0 bottom-0">
        <LaCai x={6} y={150} xoay={-10} />
        <circle cx="232" cy="56" r="28" fill={CAM} />
        <circle cx="232" cy="56" r="22" fill="#FDDDBA" />
        {[0, 45, 90, 135, 180, 225, 270, 315].map((g) => (
          <path key={g} d="M232 56L232 36" stroke={CAM} strokeWidth={2.5} transform={`rotate(${g} 232 56)`} />
        ))}
        <g transform="translate(168 132) rotate(35)">
          <path d="M-8 -30C6 -34 16 -24 18 -8C22 14 24 34 10 46C-4 56 -24 50 -28 32C-32 14 -22 0 -18 -12C-16 -22 -14 -28 -8 -30Z" fill={CHAM} />
          <path d="M-16 8C-20 18 -20 28 -14 36" stroke="#fff" strokeOpacity={0.35} strokeWidth={5} strokeLinecap="round" fill="none" />
          <path d="M-18 -26C-8 -40 10 -40 18 -24C6 -20 -8 -20 -18 -26Z" fill={LA} />
          <path d="M0 -34V-52" stroke={LA} strokeWidth={6} strokeLinecap="round" />
        </g>
        <g transform="translate(236 150) rotate(-25)">
          <path d="M-32 0A32 32 0 0 0 32 0Z" fill={VANG} />
          <path d="M-26 0A26 26 0 0 0 26 0Z" fill={KEM} />
          {[30, 60, 90, 120, 150].map((g) => (
            <path key={g} d="M0 0L26 0" stroke={VANG} strokeWidth={2.5} transform={`rotate(${g})`} />
          ))}
        </g>
      </svg>
    </div>
  )
}

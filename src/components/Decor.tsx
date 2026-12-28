import type { CSSProperties, ReactNode } from 'react'

// Rau củ quả trang trí theo ảnh mẫu (27/12): rải ở 4 góc vùng nội dung trên máy tính.
// Nằm dưới thẻ và chữ (chữ được phép đè lên). Ẩn với trình đọc màn hình, không nhận bấm.
// Vị trí đo từ ảnh mẫu: tính từ mép trái vùng nội dung (sau menu 210 px) hoặc mép phải, trên, dưới.

const TRAI = 210 // bề rộng menu trái

function Hinh(props: { w: number; h: number; style: CSSProperties; children: ReactNode }) {
  return (
    <svg width={props.w} height={props.h} viewBox={`0 0 ${props.w} ${props.h}`} className="absolute" style={props.style}>
      {props.children}
    </svg>
  )
}

/** Cành lá nhỏ: 4 lá xanh nhạt và quả mọng hồng. */
function CanhLa({ qua }: { qua: 'tren' | 'duoi' }) {
  const la = (x: number, y: number, xoay: number) => (
    <g transform={`translate(${x} ${y}) rotate(${xoay})`}>
      <path d="M0 0C6 -6 16 -6 22 0C16 6 6 6 0 0Z" fill="#A9C97B" />
      <path d="M2 0H19" stroke="#E4EFC9" strokeWidth={1.2} />
    </g>
  )
  return (
    <>
      {qua === 'tren' && <circle cx="22" cy="10" r="9" fill="#F590B0" />}
      {la(2, 30, -20)}
      {la(26, 32, -35)}
      {la(8, 54, -70)}
      {la(26, 50, 15)}
      {qua === 'duoi' && <circle cx="30" cy="66" r="9" fill="#F590B0" />}
    </>
  )
}

/** Lá cải xoăn màu tím xanh: cuống giữa, các thùy tròn hai bên. */
function LaCai() {
  const C = '#6E77C1'
  return (
    <g fill={C}>
      <path d="M2 26L64 22" stroke={C} strokeWidth={5} strokeLinecap="round" fill="none" />
      {[12, 26, 40, 52].map((x, i) => (
        <g key={x}>
          <ellipse cx={x} cy={14 - i} rx={7} ry={11 - i} transform={`rotate(-25 ${x} ${14 - i})`} />
          <ellipse cx={x + 4} cy={36 - i * 2} rx={7} ry={11 - i} transform={`rotate(25 ${x + 4} ${36 - i * 2})`} />
        </g>
      ))}
      <ellipse cx={62} cy={22} rx={8} ry={7} />
    </g>
  )
}

export function Decor() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 hidden overflow-hidden lg:block">
      {/* ---- Trên trái ---- */}
      {/* Cà chua */}
      <Hinh w={64} h={70} style={{ left: TRAI + 16, top: 22 }}>
        <circle cx="32" cy="40" r="27" fill="#EF5F1E" />
        <path d="M32 16L28 4L36 6Z" fill="#2F7A33" />
        <path d="M32 16C26 12 18 12 14 16C20 20 28 20 32 16ZM32 16C38 11 46 12 50 16C44 21 36 20 32 16Z" fill="#2F7A33" />
      </Hinh>
      {/* Đậu Hà Lan */}
      <Hinh w={60} h={70} style={{ left: TRAI + 90, top: 22 }}>
        <g transform="translate(30 35) rotate(-50)">
          <path d="M-34 0C-24 -16 24 -16 36 -4C26 14 -20 16 -34 0Z" fill="#40872F" />
          <circle cx="-14" cy="-2" r="7.5" fill="#8DBF4A" />
          <circle cx="2" cy="-3" r="7.5" fill="#8DBF4A" />
          <circle cx="18" cy="-4" r="7.5" fill="#8DBF4A" />
        </g>
      </Hinh>
      {/* Cành lá + quả hồng */}
      <Hinh w={56} h={76} style={{ left: TRAI + 18, top: 100 }}>
        <CanhLa qua="tren" />
      </Hinh>

      {/* ---- Trên phải ---- */}
      {/* Lá cải */}
      <Hinh w={70} h={50} style={{ right: 98, top: 22 }}>
        <g transform="rotate(12 35 25)">
          <LaCai />
        </g>
      </Hinh>
      {/* Ớt chuông vàng */}
      <Hinh w={60} h={80} style={{ right: 28, top: 18 }}>
        <path d="M30 14C30 8 33 3 37 1" stroke="#4E9A3A" strokeWidth={6} strokeLinecap="round" fill="none" />
        <path
          d="M10 22C18 16 26 18 30 20C34 18 42 16 50 22C56 28 56 46 54 60C52 72 44 76 30 74C16 76 8 72 6 60C4 46 4 28 10 22Z"
          fill="#F5CF3A"
        />
        <path d="M30 20V66" stroke="#E9BD22" strokeWidth={2} opacity={0.6} />
      </Hinh>
      {/* Lát dưa leo */}
      <Hinh w={50} h={50} style={{ right: 21, top: 106 }}>
        <circle cx="25" cy="25" r="23" fill="#C6DE94" />
        {[0, 72, 144, 216, 288].map((g) => (
          <ellipse key={g} cx="25" cy="14" rx="4.5" ry="8" fill="#1F6B2F" transform={`rotate(${g} 25 25)`} />
        ))}
      </Hinh>
      {/* Cành lá + quả hồng */}
      <Hinh w={56} h={76} style={{ right: 14, top: 172 }}>
        <CanhLa qua="duoi" />
      </Hinh>

      {/* ---- Dưới trái ---- */}
      {/* Hành boa rô */}
      <Hinh w={56} h={132} style={{ left: TRAI + 14, bottom: 96 }}>
        <path d="M10 82L4 6L16 4L20 82Z" fill="#127244" />
        <path d="M20 82L22 0L34 2L32 82Z" fill="#0E6038" />
        <path d="M32 82L42 4L54 8L42 84Z" fill="#127244" />
        <rect x="10" y="80" width="34" height="34" rx="4" fill="#CFE39A" />
        <path d="M20 114v12M27 114v14M34 114v12" stroke="#7C83B4" strokeWidth={2.5} strokeLinecap="round" />
      </Hinh>
      {/* Củ cải hồng */}
      <Hinh w={70} h={92} style={{ left: TRAI + 20, bottom: 8 }}>
        <path d="M34 34C22 34 10 28 8 16C8 6 18 2 26 6C32 10 34 22 34 34Z" fill="#127244" />
        <path d="M36 34C48 34 60 28 62 16C62 6 52 2 44 6C38 10 36 22 36 34Z" fill="#127244" />
        <path d="M35 30C52 30 62 42 60 58C58 72 46 80 35 80C24 80 12 72 10 58C8 42 18 30 35 30Z" fill="#F292BD" />
        <path d="M35 80V90" stroke="#F292BD" strokeWidth={3} strokeLinecap="round" />
      </Hinh>
      {/* Cà rốt */}
      <Hinh w={96} h={80} style={{ left: TRAI + 98, bottom: 10 }}>
        <g transform="translate(48 40) rotate(-38)">
          <path d="M-46 2C-30 -2 10 -14 26 -14C36 -14 40 -2 34 8C22 16 -20 14 -44 8C-50 6 -50 4 -46 2Z" fill="#F57E3B" />
          <path d="M34 -8L52 -18M36 -2L56 -6M34 4L52 8" stroke="#2F7A33" strokeWidth={4} strokeLinecap="round" />
        </g>
      </Hinh>

      {/* ---- Dưới phải ---- */}
      {/* Lá cải */}
      <Hinh w={70} h={50} style={{ right: 175, bottom: 20 }}>
        <g transform="rotate(-4 35 25)">
          <LaCai />
        </g>
      </Hinh>
      {/* Cam cắt lát */}
      <Hinh w={58} h={58} style={{ right: 21, bottom: 97 }}>
        <circle cx="29" cy="29" r="28" fill="#F07A1E" />
        <circle cx="29" cy="29" r="23" fill="#FFCC95" />
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
          <path key={i} d="M29 29L29 9" stroke="#F07A1E" strokeWidth={2.5} transform={`rotate(${i * 45 + 22.5} 29 29)`} />
        ))}
        <circle cx="29" cy="29" r="3" fill="#F07A1E" />
      </Hinh>
      {/* Cà tím */}
      <Hinh w={84} h={80} style={{ right: 80, bottom: 18 }}>
        <g transform="translate(42 42) rotate(-28)">
          <path d="M-36 6C-36 -8 -22 -16 -6 -14C6 -14 14 -22 26 -20C36 -18 38 -6 34 4C28 18 12 26 -6 26C-24 26 -36 20 -36 6Z" fill="#646BBB" />
          <path d="M-24 4C-22 -2 -16 -6 -10 -6" stroke="#fff" strokeOpacity={0.4} strokeWidth={4} strokeLinecap="round" fill="none" />
          <path d="M20 -22C26 -28 34 -28 38 -20C40 -12 34 -8 28 -10C24 -14 20 -16 20 -22Z" fill="#7DB043" />
          <path d="M34 -24L40 -36" stroke="#7DB043" strokeWidth={4} strokeLinecap="round" />
        </g>
      </Hinh>
      {/* Chanh cắt miếng */}
      <Hinh w={80} h={80} style={{ right: 12, bottom: 8 }}>
        <g transform="translate(44 30) rotate(-35)">
          <path d="M-34 0A34 34 0 0 0 34 0Z" fill="#F5C518" />
          <path d="M-28 0A28 28 0 0 0 28 0Z" fill="#FFE76A" />
          {[30, 60, 90, 120, 150].map((g) => (
            <path key={g} d="M0 0L28 0" stroke="#F5C518" strokeWidth={2} transform={`rotate(${g})`} />
          ))}
        </g>
      </Hinh>
    </div>
  )
}

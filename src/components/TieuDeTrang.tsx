import { useState, type ReactNode } from 'react'
import { vi } from '../i18n/vi'

/** Tiêu đề trang theo demo: chữ to + nút 💡 34 px mở mẹo dùng trang (ẩn sẵn cho gọn). */
export function TieuDeTrang(props: { ten: ReactNode; meo: readonly string[]; phai?: ReactNode }) {
  const [mo, setMo] = useState(false)
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="flex items-center gap-2 text-xl font-bold lg:text-[26px]">
          {props.ten}
          <button
            type="button"
            onClick={() => setMo((x) => !x)}
            aria-expanded={mo}
            aria-label={vi.khung.meoTrang}
            className="flex size-[34px] shrink-0 items-center justify-center rounded-full border border-[#E8DFA8] bg-white text-base"
          >
            💡
          </button>
        </h1>
        {props.phai && <div className="ml-auto">{props.phai}</div>}
      </div>
      {mo && (
        <ul className="mt-2 list-disc rounded-xl bg-cream px-6 py-3 text-sm">
          {props.meo.map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
      )}
    </div>
  )
}

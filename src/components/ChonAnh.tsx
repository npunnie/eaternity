import { useEffect, useMemo } from 'react'
import { DUNG_LUONG_TOI_DA, thuNhoAnh } from '../lib/anh'
import { vi } from '../i18n/vi'

const t = vi.pages.chupAnh

/** Nút chọn hoặc chụp ảnh, thu nhỏ trước khi gửi AI, kèm ảnh xem trước. Dùng cho Menu quán và Nhập Kho bằng ảnh. */
export function ChonAnh(props: { anh: Blob | null; onAnh: (anh: Blob | null) => void; onLoi: (thongBao: string) => void }) {
  const url = useMemo(() => (props.anh ? URL.createObjectURL(props.anh) : ''), [props.anh])
  // Giải phóng ảnh xem trước khi đổi ảnh hoặc rời trang.
  useEffect(() => () => void (url && URL.revokeObjectURL(url)), [url])

  async function chon(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (file.size > DUNG_LUONG_TOI_DA) return props.onLoi(t.anhQuaLon)
    try {
      props.onAnh(await thuNhoAnh(file))
    } catch {
      props.onLoi(t.loiAnh)
    }
  }

  return (
    <div className="flex items-center gap-3">
      {url && <img src={url} alt="" className="size-16 rounded-xl object-cover" />}
      <label className="cursor-pointer rounded-xl border border-brand px-4 py-2.5 text-sm font-semibold text-brand hover:bg-brand-soft has-focus-visible:outline-2 has-focus-visible:outline-brand">
        {props.anh ? t.doiAnh : t.chonAnh}
        <input type="file" accept="image/*" className="sr-only" onChange={chon} />
      </label>
    </div>
  )
}

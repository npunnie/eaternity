import { useEffect, useRef, useState } from 'react'
import { vi } from '../i18n/vi'
import { baoNhatKyDoi, ngheDaGhi, type HoanTac } from '../lib/suKien'

const t = vi.khung
const GIU_MS = 6000

// Thông báo nhỏ ở đáy màn hình sau khi ghi món, có nút Hoàn tác trong 6 giây.
export function ThongBaoHoanTac() {
  const [h, setH] = useState<HoanTac | null>(null)
  const [chu, setChu] = useState('')
  const [dang, setDang] = useState(false)
  const hen = useRef<number | undefined>(undefined)

  const dongSau = (ms: number) => {
    window.clearTimeout(hen.current)
    hen.current = window.setTimeout(() => (setH(null), setChu('')), ms)
  }

  useEffect(() => {
    const bo = ngheDaGhi((moi) => {
      setH(moi)
      setChu(moi.nhan)
      dongSau(GIU_MS)
    })
    return () => {
      bo()
      window.clearTimeout(hen.current)
    }
  }, [])

  const hoanTac = async () => {
    if (!h || dang) return
    setDang(true)
    try {
      await h.lam()
      setChu(t.daHoanTac)
      baoNhatKyDoi()
    } catch {
      setChu(t.loiHoanTac)
    } finally {
      setDang(false)
      setH(null)
      dongSau(2500)
    }
  }

  if (!chu) return null
  return (
    <div
      role="status"
      className="fixed inset-x-4 bottom-24 z-30 mx-auto flex max-w-md items-center gap-3 rounded-2xl bg-ink px-4 py-2 text-sm text-white shadow-lg lg:bottom-6"
    >
      <span className="min-w-0 flex-1 truncate">{chu}</span>
      {h && (
        <button
          type="button"
          onClick={() => void hoanTac()}
          disabled={dang}
          className="min-h-9 shrink-0 rounded-full px-3 font-bold text-[#BFE3A6] hover:bg-white/10 disabled:opacity-60"
        >
          {t.hoanTac}
        </button>
      )}
    </div>
  )
}

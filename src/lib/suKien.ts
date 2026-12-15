import { useEffect, useState } from 'react'

// Sự kiện trong trình duyệt để các màn hình đọc lại nhật ký và hiện nút Hoàn tác.
const NHAT_KY_DOI = 'eaternity:nhat-ky-doi'
const DA_GHI = 'eaternity:da-ghi'
const MO_GHI_MON = 'eaternity:mo-ghi-mon'

export type HoanTac = { nhan: string; lam: () => Promise<void> }

/** Báo nhật ký hoặc nước vừa đổi, để Tổng quan và Nhật ký đọc lại. */
export function baoNhatKyDoi() {
  window.dispatchEvent(new Event(NHAT_KY_DOI))
}

/** Số tăng lên mỗi lần nhật ký đổi. Dùng làm phụ thuộc của useEffect. */
export function useNhatKyDoi(): number {
  const [n, setN] = useState(0)
  useEffect(() => {
    const nghe = () => setN((x) => x + 1)
    window.addEventListener(NHAT_KY_DOI, nghe)
    return () => window.removeEventListener(NHAT_KY_DOI, nghe)
  }, [])
  return n
}

/** Vừa ghi xong: báo nhật ký đổi và hiện thông báo có nút Hoàn tác. */
export function baoDaGhi(h: HoanTac) {
  baoNhatKyDoi()
  window.dispatchEvent(new CustomEvent<HoanTac>(DA_GHI, { detail: h }))
}

export function ngheDaGhi(fn: (h: HoanTac) => void): () => void {
  const nghe = (e: Event) => fn((e as CustomEvent<HoanTac>).detail)
  window.addEventListener(DA_GHI, nghe)
  return () => window.removeEventListener(DA_GHI, nghe)
}

/** Mở bảng "Mình đã ăn gì?" từ bất kỳ đâu. */
export function moGhiMon() {
  window.dispatchEvent(new Event(MO_GHI_MON))
}

export function ngheMoGhiMon(fn: () => void): () => void {
  window.addEventListener(MO_GHI_MON, fn)
  return () => window.removeEventListener(MO_GHI_MON, fn)
}

/** Vừa ghi các dòng Nhật ký này: Hoàn tác thì xóa chúng. */
export function baoDaGhiDong(nhan: string, ids: string[], xoa: (id: string) => Promise<void>) {
  baoDaGhi({
    nhan,
    lam: async () => {
      for (const id of ids) await xoa(id)
    },
  })
}

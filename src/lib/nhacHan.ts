// Nhắc đồ sắp hết hạn: nội dung thông báo và gửi bằng Notification của trình duyệt.
// Chỉ chạy khi app đang mở (hoặc mở lại sau giờ nhắc): chưa có Web Push từ server.

import { vi } from '../i18n/vi'
import type { LoKho, Ngay } from '../types'
import { soNgayGiua } from './kho'

const t = vi.nhacHan

export type NoiDungNhac = { tieuDe: string; noiDung: string; coDo: boolean }

/** Nội dung nhắc: lô còn ≤ `truoc` ngày (kể cả đã quá hạn), gần hết hạn nhất trước. */
export function noiDungNhac(lo: readonly LoKho[], ten: (monId: string) => string, ngay: Ngay, truoc: number): NoiDungNhac {
  const ds = lo
    .map((l) => ({ l, n: soNgayGiua(ngay, l.hanDung) }))
    .filter((x) => x.n <= truoc)
    .sort((a, b) => a.n - b.n)
  if (!ds.length) return { tieuDe: t.on, noiDung: t.onPhu(truoc), coDo: false }
  const qua = ds.filter((x) => x.n < 0).length
  const tieuDe = qua ? t.quaVaSap(qua, ds.length - qua) : t.sapHet(ds.length)
  const ten3 = ds.slice(0, 3).map((x) => `${ten(x.l.monId)} (${t.con(x.n)})`).join(', ')
  return { tieuDe, noiDung: ten3 + (ds.length > 3 ? t.va(ds.length - 3) : '') + '.', coDo: true }
}

export type KetQuaGui = 'da_gui' | 'bi_chan' | 'khong_ho_tro'

/** Xin quyền thông báo (gọi ngay trong lúc bấm nút, trình duyệt mới cho hỏi). */
export async function xinQuyenThongBao(): Promise<KetQuaGui> {
  if (typeof Notification === 'undefined') return 'khong_ho_tro'
  const quyen = Notification.permission === 'default' ? await Notification.requestPermission() : Notification.permission
  return quyen === 'granted' ? 'da_gui' : 'bi_chan'
}

/** Gửi thông báo của trình duyệt nếu đã được cho phép. */
export function guiThongBao(tieuDe: string, noiDung: string): KetQuaGui {
  if (typeof Notification === 'undefined') return 'khong_ho_tro'
  if (Notification.permission !== 'granted') return 'bi_chan'
  try {
    new Notification(tieuDe, { body: noiDung, tag: 'eaternity-han-dung', icon: '/favicon.svg' })
    return 'da_gui'
  } catch {
    // Android Chrome không cho new Notification ngoài service worker.
    return 'khong_ho_tro'
  }
}

const NHAC_THU = 'eaternity:nhac-thu'
/** Hồ sơ bấm "Gửi thử": khung app hiện nhắc ngay. */
export function baoNhacThu() {
  window.dispatchEvent(new Event(NHAC_THU))
}
export function ngheNhacThu(fn: () => void): () => void {
  window.addEventListener(NHAC_THU, fn)
  return () => window.removeEventListener(NHAC_THU, fn)
}

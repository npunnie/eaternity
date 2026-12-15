import { describe, expect, it } from 'vitest'
import type { LoKho } from '../types'
import { noiDungNhac } from './nhacHan'

const lo = (id: string, hanDung: string): LoKho =>
  ({ id, monId: id, soLuong: 1, ngayNhap: '2026-12-01', hanDung, nguonNhap: 'tay' }) as LoKho
const ten = (id: string) => ({ a: 'Trứng gà', b: 'Cà chua', c: 'Sữa', d: 'Rau muống', e: 'Thịt' })[id] ?? id

describe('noiDungNhac', () => {
  it('Kho ổn khi không có lô nào tới hạn', () => {
    const k = noiDungNhac([lo('a', '2026-12-20')], ten, '2026-12-15', 1)
    expect(k.coDo).toBe(false)
    expect(k.noiDung).toContain('1 ngày')
  })
  it('đếm quá hạn, sắp hết, gần nhất trước, tối đa 3 tên', () => {
    const k = noiDungNhac(
      [lo('a', '2026-12-16'), lo('b', '2026-12-14'), lo('c', '2026-12-15'), lo('d', '2026-12-17'), lo('e', '2026-12-30')],
      ten,
      '2026-12-15',
      2,
    )
    expect(k.tieuDe).toBe('1 món đã quá hạn, 3 món sắp hết hạn')
    expect(k.noiDung).toBe('Cà chua (quá hạn), Sữa (hôm nay), Trứng gà (ngày mai) và 1 món khác.')
  })
})

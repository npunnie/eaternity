import { describe, expect, it } from 'vitest'
import { diemBieuDoWhatIf, docKcal, docSoLan } from './whatIfBieuDo'

describe('diemBieuDoWhatIf', () => {
  it('trà sữa 350 → trà không đường 0, 5 lần/tuần: ngày 30 là 7.500 và 0', () => {
    const ds = diemBieuDoWhatIf(350, 0, 5)
    expect(ds).toHaveLength(31)
    expect(ds[0]).toEqual({ ngay: 0, truoc: 0, sau: 0 })
    expect(ds[30]).toEqual({ ngay: 30, truoc: 7500, sau: 0 })
  })
  it('chênh lệch ngày 30 khớp ví dụ trong hướng dẫn: −140 kcal/ngày → −4.200', () => {
    const cuoi = diemBieuDoWhatIf(500, 360, 7).at(-1)!
    expect(cuoi.sau - cuoi.truoc).toBe(-4200)
  })
  it('bước 7 ngày vẫn có điểm cuối', () => {
    expect(diemBieuDoWhatIf(100, 0, 7, 30, 7).map((d) => d.ngay)).toEqual([0, 7, 14, 21, 28, 30])
  })
})

describe('đọc số người dùng gõ', () => {
  it('số lần mỗi tuần 0–21', () => {
    expect(docSoLan('5')).toBe(5)
    expect(docSoLan('0')).toBe(0)
    expect(docSoLan('22')).toBeNull()
    expect(docSoLan('2,5')).toBeNull()
    expect(docSoLan('')).toBeNull()
  })
  it('kcal 0–5.000', () => {
    expect(docKcal('350')).toBe(350)
    expect(docKcal('1.200')).toBe(1200)
    expect(docKcal('-5')).toBeNull()
    expect(docKcal('9000')).toBeNull()
  })
})

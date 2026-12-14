import { describe, expect, it } from 'vitest'
import type { MonAn, MonMenuAI } from '../types'
import { xepMenu } from './menuQuan'

const mon = (id: string, kcal: number, proteinG: number): MonAn =>
  ({ id, ten: id, kcal, proteinG, carbG: 0, fatG: 0 }) as MonAn
const bang = new Map([
  ['vua', mon('vua', 700, 46)],
  ['nhe', mon('nhe', 150, 3)],
])
const dong = (tenTrenMenu: string, monId: string | null, uocTinh: MonMenuAI['uocTinh'] = null): MonMenuAI => ({
  tenTrenMenu,
  gia: null,
  monId,
  doTuTin: 0.8,
  uocTinh,
})
const v = { mucTieuNgay: { kcal: 2000, proteinG: 100, carbG: 250, fatG: 65 }, daAn: { kcal: 0, proteinG: 0, carbG: 0, fatG: 0 }, bua: 'trua' as const }

describe('xepMenu', () => {
  it('bữa trưa 2.000 kcal (mục tiêu bữa 700 kcal, khoảng 46 g đạm): món vừa kcal đủ đạm là Nên chọn, món nhẹ ít đạm là Không hợp', () => {
    const kq = xepMenu([dong('Nhẹ', 'nhe'), dong('Vừa', 'vua')], bang, v)
    expect(kq.map((m) => [m.tenTrenMenu, m.nhan])).toEqual([
      ['Vừa', 'nen'],
      ['Nhẹ', 'khong'],
    ])
    expect(kq[1].lyDo).toEqual({ loai: 'it_kcal' })
    expect(kq[0].lyDo).toBeNull()
    expect(kq[0].diem).toBeCloseTo(0.6)
  })
  it('món lạ dùng số AI ước tính; không có số thì bỏ', () => {
    const kq = xepMenu(
      [dong('Lạ', null, { kcal: 600, proteinG: 20, carbG: 70, fatG: 20 }), dong('Mất', 'khong-co')],
      bang,
      v,
    )
    expect(kq.map((m) => m.tenTrenMenu)).toEqual(['Lạ'])
    expect(kq[0].nhan).toBe('duoc')
  })
  it('món nặng hơn phần còn lại của ngày quá 150 kcal bị trừ điểm', () => {
    const daAn = { kcal: 1700, proteinG: 80, carbG: 200, fatG: 50 }
    const kq = xepMenu([dong('Vừa', 'vua')], bang, { ...v, daAn })[0]
    expect(kq.nhan).toBe('khong')
    expect(kq.lyDo).toEqual({ loai: 'du_ngay', kcal: 400 })
  })
})

describe('ngưỡng nhãn', () => {
  it('bữa sáng (mục tiêu 500 kcal): món 720 kcal đủ đạm chỉ là Được, không phải Nên chọn', () => {
    const kq = xepMenu([dong('Nặng', null, { kcal: 720, proteinG: 32, carbG: 75, fatG: 32 })], bang, { ...v, bua: 'sang' })
    expect(kq[0].nhan).toBe('duoc')
  })
})

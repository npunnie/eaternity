import { describe, expect, it } from 'vitest'
import { dinhLuong, tachKhauPhan } from './dinhLuong'

const m = (ten: string, khauPhan: string, khauPhanG: number | null) => ({ ten, khauPhan, khauPhanG })

describe('dinhLuong', () => {
  it('đơn vị đếm được kèm gam', () => {
    expect(dinhLuong(2, m('Trứng gà', '1 quả', 50))).toBe('2 quả (100 g)')
    expect(dinhLuong(1.5, m('Cơm trắng', '1 chén', 150))).toBe('1 rưỡi chén (225 g)')
    expect(dinhLuong(0.5, m('Đậu hũ trắng', '1 bìa', 100))).toBe('nửa bìa (50 g)')
  })
  it('gam, ml; đồ khô đổi ra muỗng canh', () => {
    expect(dinhLuong(1.5, m('Ức gà', '100 g', 100))).toBe('150 g')
    expect(dinhLuong(1, m('Sữa tươi không đường', '200 ml', 200))).toBe('200 ml')
    expect(dinhLuong(0.8, m('Yến mạch', '50 g', 50))).toBe('4 muỗng canh (40 g)')
  })
  it('lượng 0 là gia vị', () => {
    expect(dinhLuong(0, m('Nước mắm', '1 muỗng canh', 15))).toBe('vừa ăn')
    expect(dinhLuong(0, m('Cơm trắng', '1 chén', 150))).toBe('1 chén (150 g)')
  })
  it('tách khẩu phần', () => {
    expect(tachKhauPhan('1 quả vừa')).toEqual({ so: 1, donVi: 'quả vừa' })
    expect(tachKhauPhan('200 ml')).toEqual({ so: 200, donVi: 'ml' })
  })
})

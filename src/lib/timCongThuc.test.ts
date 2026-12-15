import { describe, expect, it } from 'vitest'
import { monMau } from '../data/monMau'
import { lapDanhSachDiCho } from './diCho'
import { khopNguyenLieu, kiemTraCongThucAI, sangCongThuc } from './timCongThuc'

const trung = monMau.find((m) => m.id === 'nl-trung')!

describe('kiemTraCongThucAI', () => {
  const raw = {
    loi_nhan: 'Có 2 món',
    cong_thuc: [
      {
        ten: 'Trứng chiên phô mai',
        so_phut: 10,
        kcal: 380,
        protein_g: 20,
        nguyen_lieu: [
          { ten: 'trứng gà', dinh_luong: '2 quả (100 g)', gam: 100 },
          { ten: 'Phô mai lát', dinh_luong: '2 lát (40 g)', gam: 40 },
        ],
        cac_buoc: ['Đánh trứng', 'Chiên'],
      },
      { ten: 'Thiếu số', nguyen_lieu: [{ ten: 'Trứng gà' }] },
    ],
  }
  const kq = kiemTraCongThucAI(raw, monMau)!
  it('giữ công thức đủ số; khớp nguyên liệu bảng, đổi gam ra lượng', () => {
    expect(kq.congThuc).toHaveLength(1)
    const [a, b] = kq.congThuc[0].nguyenLieu
    expect(a).toMatchObject({ ten: trung.ten, monId: trung.id, luong: 100 / trung.khauPhanG! })
    expect(b).toMatchObject({ ten: 'Phô mai lát', monId: null, dinhLuong: '2 lát (40 g)' })
  })
  it('món đã lên bằng công thức AI: nguyên liệu thiếu vào Đi chợ', () => {
    const ct = sangCongThuc(kq.congThuc[0], 'm1', 'ai:1')
    const { canMua } = lapDanhSachDiCho(
      [{ id: 'p', ngay: '2026-12-15', bua: 'trua', congThucId: null, monId: 'm1' }],
      new Map([[ct.id, ct]]),
      [],
      new Set(),
    )
    expect(canMua.map((d) => d.monId)).toEqual([trung.id])
  })
  it('từ chối hoặc JSON hỏng', () => {
    expect(kiemTraCongThucAI({ cong_thuc: [], tu_choi: 'y_te' }, monMau)?.tuChoi).toBe('y_te')
    expect(kiemTraCongThucAI({ cong_thuc: [] }, monMau)).toBeNull()
    expect(kiemTraCongThucAI('x', monMau)).toBeNull()
  })
  it('không khớp món ăn, chỉ khớp nguyên liệu', () => {
    expect(khopNguyenLieu('Trứng gà ta', monMau)?.id).toBe(trung.id)
  })
})

import { describe, expect, it } from 'vitest'
import { tapCoSan } from './kho'
import { ct, HOM, lo, mon } from './khoTest.fixture'
import { chonMon, diemDinhDuong, mucTieuBua, trongSo, tyLeBua, type DauVaoChonMon } from './mealPicker'

const ngay = { kcal: 2000, proteinG: 80, carbG: 250, fatG: 60 }
const chuaAn = { kcal: 0, proteinG: 0, carbG: 0, fatG: 0 }

const monAn = [
  mon('com_ga', { kcal: 700, proteinG: 35, dangMon: 'com' }),
  mon('pho', { kcal: 450, proteinG: 25, dangMon: 'nuoc' }),
  mon('tra_sua', { kcal: 350, proteinG: 3, dangMon: 'uong', nhan: ['do_uong'] }),
  mon('trung_ca_nha', { kcal: 500, proteinG: 20, khuVuc: 'tu_nau', dangMon: 'com' }),
  mon('trung', { loai: 'nguyen_lieu' }),
  mon('com', { loai: 'nguyen_lieu', nhom: 'co_san' }),
]
const congThuc = [
  ct('r_du', 'Trứng chiên cà chua', [['trung', 2], ['ca_chua', 1], ['com', 0]], [520, 20]),
  ct('r_thieu', 'Gà kho gừng', [['ga', 300], ['gung', 1], ['com', 0]], [600, 40]),
]
const dauVao: DauVaoChonMon = {
  monAn,
  congThuc,
  lo: [lo('a', 'trung', 4, HOM), lo('b', 'ca_chua', 2, '2026-12-09')],
  coSan: tapCoSan(monAn),
  ngay: HOM,
  bua: 'trua',
  mucTieuNgay: ngay,
  daAn: chuaAn,
}
const ten = (ds: ReturnType<typeof chonMon>) => ds.map((g) => (g.kieu === 'mon' ? g.mon.id : g.congThuc.id))

describe('mục tiêu bữa', () => {
  it('tỷ lệ các bữa cộng lại bằng 1', () => {
    expect(Object.values(tyLeBua).reduce((a, b) => a + b, 0)).toBeCloseTo(1)
  })
  it('phần của bữa, không quá phần kcal còn lại, tối thiểu 120 kcal', () => {
    expect(mucTieuBua(ngay, chuaAn, 'trua')).toEqual({ kcal: 700, proteinG: 36 })
    expect(mucTieuBua(ngay, { ...chuaAn, kcal: 1700, proteinG: 80 }, 'toi').kcal).toBe(300)
    expect(mucTieuBua(ngay, { ...chuaAn, kcal: 2100 }, 'toi').kcal).toBe(120)
  })
  it('điểm dinh dưỡng cao nhất khi đủ protein và đúng kcal', () => {
    expect(diemDinhDuong({ kcal: 700, proteinG: 36, carbG: 0, fatG: 0 }, { kcal: 700, proteinG: 36 })).toBeCloseTo(0.6)
  })
})

describe('chonMon', () => {
  it('Ăn ngoài chỉ có món khu_vuc an_ngoai, không có nguyên liệu và công thức', () => {
    expect(ten(chonMon({ ...dauVao, cachAn: 'an_ngoai' })).sort()).toEqual(['com_ga', 'pho', 'tra_sua'])
  })
  it('Tự nấu có món tự nấu trong bảng món và công thức', () => {
    expect(ten(chonMon({ ...dauVao, cachAn: 'tu_nau' })).sort()).toEqual(['r_du', 'r_thieu', 'trung_ca_nha'])
  })
  it('Nấu từ Kho: chỉ công thức, món đủ đồ xếp trước dù điểm dinh dưỡng thấp hơn', () => {
    const ds = chonMon({ ...dauVao, nauTuKho: true })
    expect(ten(ds)).toEqual(['r_du', 'r_thieu'])
    expect(ds[1].kieu === 'tu_nau' && ds[1].trangThai.thieu.map((t) => t.monId)).toEqual(['ga', 'gung'])
  })
  it('món dùng đồ hết hạn hôm nay xếp trên món tương tự không dùng (Việc 8 của C)', () => {
    // Hai công thức giống hệt số dinh dưỡng và đều đủ đồ; chỉ khác hạn dùng của nguyên liệu chính.
    const hai = [ct('r_xa', 'Trứng hấp', [['trung_b', 2]]), ct('r_gap', 'Trứng chiên', [['trung', 2]])]
    const lo2 = [lo('a', 'trung', 2, HOM), lo('c', 'trung_b', 2, '2026-12-20')]
    const ds = chonMon({ ...dauVao, congThuc: hai, lo: lo2, cachAn: 'tu_nau', nauTuKho: true })
    expect(ten(ds)).toEqual(['r_gap', 'r_xa'])
    // 1 dòng nguyên liệu hết hạn hôm nay: doGap = 1, cứu đồ = 1 / 1,2; dòng kia còn 12 ngày: 0.
    expect(ds[0].diem - ds[1].diem).toBeCloseTo(trongSo.doSapHetHan / 1.2)
  })
  it('Nấu từ Kho: món dùng đồ sắp hết hạn lên đầu, trước món đủ đồ không dùng (feedback 17/12)', () => {
    const hai = [ct('r_khong', 'Trứng chiên', [['trung_b', 2]]), ct('r_gap', 'Trứng cà', [['trung', 2], ['ca_chua_x', 1]])]
    const lo2 = [lo('a', 'trung', 2, HOM), lo('c', 'trung_b', 2, '2026-12-30')]
    const ds = chonMon({ ...dauVao, congThuc: hai, lo: lo2, nauTuKho: true })
    expect(ten(ds)).toEqual(['r_gap', 'r_khong'])
  })
  it('đồ uống ở bữa chính bị trừ điểm, ở bữa phụ thì không', () => {
    const trua = chonMon({ ...dauVao, cachAn: 'an_ngoai' })
    expect(ten(trua).at(-1)).toBe('tra_sua')
    const diemPhu = chonMon({ ...dauVao, cachAn: 'an_ngoai', bua: 'phu' }).find((g) => g.kieu === 'mon' && g.mon.id === 'tra_sua')!
    const diemTrua = trua.find((g) => g.kieu === 'mon' && g.mon.id === 'tra_sua')!
    expect(diemPhu.diem).toBeGreaterThan(diemTrua.diem)
  })
  it('món nặng hơn phần còn lại của ngày bị đẩy xuống', () => {
    const ds = chonMon({ ...dauVao, cachAn: 'an_ngoai', bua: 'toi', daAn: { ...chuaAn, kcal: 1500, proteinG: 70 } })
    expect(ten(ds)[0]).toBe('pho')
  })
  it('lọc dạng món, nhiều đạm, và sắp xếp ít kcal', () => {
    expect(ten(chonMon({ ...dauVao, cachAn: 'an_ngoai', dangMon: ['nuoc'] }))).toEqual(['pho'])
    expect(ten(chonMon({ ...dauVao, cachAn: 'an_ngoai', dangMon: ['nuoc', 'uong'] })).sort()).toEqual(['pho', 'tra_sua'])
    expect(ten(chonMon({ ...dauVao, cachAn: 'an_ngoai', dinhDuong: ['dam'] })).sort()).toEqual(['com_ga', 'pho'])
    const ucGa = mon('uc_ga', { kcal: 300, proteinG: 30 })
    expect(ten(chonMon({ ...dauVao, monAn: [...monAn, ucGa], cachAn: 'an_ngoai', dinhDuong: ['dam', 'itkcal'] }))).toEqual(['uc_ga'])
    expect(ten(chonMon({ ...dauVao, cachAn: 'an_ngoai', sapXep: ['kcal'] }))).toEqual(['tra_sua', 'pho', 'com_ga'])
  })
  it('sắp xếp nhiều tiêu chí theo thứ tự ưu tiên', () => {
    const ds = [
      mon('a', { kcal: 400, proteinG: 30, fatG: 20 }),
      mon('b', { kcal: 300, proteinG: 30, fatG: 10 }),
      mon('c', { kcal: 200, proteinG: 10, fatG: 5 }),
    ]
    const v = { ...dauVao, monAn: ds, congThuc: [], cachAn: 'an_ngoai' as const }
    expect(ten(chonMon({ ...v, sapXep: ['dam', 'kcal'] }))).toEqual(['b', 'a', 'c'])
    expect(ten(chonMon({ ...v, sapXep: ['beo', 'dam'] }))).toEqual(['c', 'b', 'a'])
  })
  it('món đã có công thức chỉ hiện một lần, dạng món lấy theo món gắn với công thức', () => {
    const gan = { ...dauVao, congThuc: [{ ...congThuc[0], monId: 'trung_ca_nha' }, congThuc[1]] }
    expect(ten(chonMon({ ...gan, cachAn: 'tu_nau' })).sort()).toEqual(['r_du', 'r_thieu'])
    const nuoc = { ...gan, congThuc: [{ ...congThuc[0], monId: 'pho' }] }
    expect(ten(chonMon({ ...nuoc, cachAn: 'tu_nau', dangMon: ['nuoc'] }))).toEqual(['r_du'])
  })
})

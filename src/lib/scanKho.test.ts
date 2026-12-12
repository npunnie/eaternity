import { describe, expect, it } from 'vitest'
import viDu from '../../supabase/functions/scan-kho/vi-du.json'
import { SYSTEM_PROMPT } from '../../supabase/functions/scan-kho/prompt'
import md from '../../supabase/functions/scan-kho/prompt.md?raw'
import { kiemTraKetQuaKho } from './scanKho'

const bang = new Map([
  ['Cà chua', 'n1'],
  ['Trứng gà', 'n2'],
  ['Thịt heo', 'n3'],
  ['Mì gói', 'n4'],
  ['Ức gà', 'n5'],
  ['Cải ngọt', 'n6'],
  ['Cà rốt', 'n7'],
])

describe('kiemTraKetQuaKho', () => {
  it('prompt.ts chép đúng prompt.md', () => {
    expect(md).toContain(SYSTEM_PROMPT)
  })
  it('hóa đơn: dòng khớp nhập được, đồ không có trong bảng chỉ hiện', () => {
    const kq = kiemTraKetQuaKho(viDu.hoa_don, bang)!
    expect(kq.dong.map((d) => [d.monId, d.soLuong, d.canhBao])).toEqual([
      ['n1', 10, false],
      ['n2', 10, false],
      ['n3', 3, false],
      ['n4', 5, false],
    ])
    expect(kq.khongKhop).toEqual(['NUOC NGOT 330ML'])
  })
  it('đồ mới mua: thịt độ tự tin thấp thì cảnh báo', () => {
    const kq = kiemTraKetQuaKho(viDu.anh_do_moi, bang)!
    expect(kq.dong.find((d) => d.monId === 'n5')).toMatchObject({ soLuong: 4, canhBao: true })
  })
  it('không có thực phẩm: rỗng', () => {
    expect(kiemTraKetQuaKho(viDu.khong_co_thuc_pham, bang)).toEqual({ dong: [], khongKhop: [] })
  })
  it('gộp trùng, bỏ số phần sai, kẹp tối đa 100', () => {
    const kq = kiemTraKetQuaKho(
      {
        co_thuc_pham: true,
        dong: [
          { ten_goc: 'CA CHUA 500G', ten_trong_danh_sach: 'Cà chua', so_phan: 5, do_tu_tin: 0.9 },
          { ten_goc: 'CA CHUA BI', ten_trong_danh_sach: 'Cà chua', so_phan: 2.25, do_tu_tin: 0.5 },
          { ten_goc: 'TRUNG', ten_trong_danh_sach: 'Trứng gà', so_phan: 0, do_tu_tin: 0.9 },
          { ten_goc: 'MI THUNG', ten_trong_danh_sach: 'Mì gói', so_phan: 300, do_tu_tin: 1.5 },
        ],
      },
      bang,
    )!
    expect(kq.dong).toEqual([
      { tenGoc: 'CA CHUA 500G; CA CHUA BI', monId: 'n1', soLuong: 7.3, doTuTin: 0.5, canhBao: true },
      { tenGoc: 'MI THUNG', monId: 'n4', soLuong: 100, doTuTin: 1, canhBao: false },
    ])
  })
  it('sai định dạng thì null', () => {
    expect(kiemTraKetQuaKho(null, bang)).toBeNull()
    expect(kiemTraKetQuaKho({ co_thuc_pham: true }, bang)).toBeNull()
  })
})

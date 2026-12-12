import { describe, expect, it } from 'vitest'
import viDu from '../../supabase/functions/scan-menu/vi-du.json'
import { SYSTEM_PROMPT } from '../../supabase/functions/scan-menu/prompt'
import md from '../../supabase/functions/scan-menu/prompt.md?raw'
import { kiemTraKetQuaMenu } from './scanMenu'

const bang = new Map([
  ['Cơm thịt kho trứng', 'f1'],
  ['Cơm cá kho rau muống', 'f2'],
  ['Trà sữa handmade', 'f3'],
  ['Trà vải', 'f4'],
])

describe('kiemTraKetQuaMenu', () => {
  it('prompt.ts chép đúng prompt.md', () => {
    expect(md).toContain(SYSTEM_PROMPT)
  })
  it('giữ thứ tự menu; món trong bảng lấy mã món, món lạ giữ số ước tính', () => {
    const kq = kiemTraKetQuaMenu(viDu.menu_quan_com, bang)!
    expect(kq.map((m) => [m.tenTrenMenu, m.monId, m.gia])).toEqual([
      ['Cơm thịt kho trứng', 'f1', 35000],
      ['Cơm cá kho', 'f2', 35000],
      ['Cơm gà xối mỡ', null, 40000],
      ['Cơm bò lúc lắc', null, 45000],
      ['Canh chua', null, null],
    ])
    expect(kq[0].uocTinh).toBeNull()
    expect(kq[3].uocTinh).toEqual({ kcal: 650, proteinG: 32, carbG: 72, fatG: 25 })
  })
  it('đồ uống', () => {
    expect(kiemTraKetQuaMenu(viDu.menu_tra_sua, bang)!.map((m) => m.monId)).toEqual(['f3', 'f4', null])
  })
  it('không phải menu: rỗng', () => {
    expect(kiemTraKetQuaMenu(viDu.khong_phai_menu, bang)).toEqual([])
  })
  it('tên khớp sai mà thiếu số thì bỏ; giá sai thành null; bỏ trùng; kẹp độ tự tin', () => {
    const kq = kiemTraKetQuaMenu(
      {
        la_menu: true,
        mon: [
          { ten_tren_menu: 'Lẩu thái', gia: 'nhiều', ten_trong_danh_sach: 'Lẩu thái', do_tu_tin: 2, uoc_tinh: null },
          { ten_tren_menu: 'Trà vải', gia: -1, ten_trong_danh_sach: 'Trà vải', do_tu_tin: 2, uoc_tinh: null },
          { ten_tren_menu: 'trà vải', gia: 30000, ten_trong_danh_sach: 'Trà vải', do_tu_tin: 0.9, uoc_tinh: null },
        ],
      },
      bang,
    )
    expect(kq).toEqual([{ tenTrenMenu: 'Trà vải', gia: null, monId: 'f4', doTuTin: 1, uocTinh: null }])
  })
  it('tối đa 40 món', () => {
    const mon = Array.from({ length: 50 }, (_, i) => ({ ten_tren_menu: `Món ${i}`, ten_trong_danh_sach: 'Trà vải' }))
    expect(kiemTraKetQuaMenu({ la_menu: true, mon }, bang)).toHaveLength(40)
  })
  it('sai định dạng thì null', () => {
    expect(kiemTraKetQuaMenu(null, bang)).toBeNull()
    expect(kiemTraKetQuaMenu({ la_menu: true }, bang)).toBeNull()
  })
})

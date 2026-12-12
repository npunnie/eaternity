import { describe, expect, it } from 'vitest'
import { apNen, boNhanDangMon, DO_TU_TIN_KHI_LECH_NEN, nenCua } from './kiemNen.ts'
import viDu from './vi-du.json'

describe('nenCua', () => {
  it('đọc nền từ tên món trong bảng foods', () => {
    expect(nenCua('Phở bò tái nạm')).toBe('phở')
    expect(nenCua('Bún bò Huế')).toBe('bún')
    expect(nenCua('Cơm bò xào hành tây')).toBe('cơm')
    expect(nenCua('Udon bò')).toBe('mì')
    expect(nenCua('Miến trộn Japchae bò')).toBe('miến')
  })

  it('"bánh mì" không bị đọc thành "mì"', () => {
    expect(nenCua('Bánh mì thịt')).toBe('bánh mì')
  })

  it('không nhận ra thì trả null', () => {
    expect(nenCua('Gỏi khô bò')).toBeNull()
    expect(nenCua('khác')).toBeNull()
  })
})

describe('boNhanDangMon', () => {
  it('bỏ nhãn [dang_mon] AI chép nhầm', () => {
    expect(boNhanDangMon('[com] Cơm bò xào hành tây')).toBe('Cơm bò xào hành tây')
    expect(boNhanDangMon('Cơm tấm sườn')).toBe('Cơm tấm sườn')
  })
})

describe('apNen', () => {
  it('ảnh cơm thịt bò: "Phở bò tái nạm" bị hạ và xuống cuối', () => {
    const { kq, soMonBiHa } = apNen({
      mo_ta: { nen: 'cơm', co_nuoc_dung: false, dam_chinh: 'bò', cach_nau: 'xào' },
      la_do_an: true,
      mon: [
        { ten_mon: '[nuoc] Phở bò tái nạm', trong_danh_sach: true, do_tu_tin: 0.82, uoc_tinh: null },
        { ten_mon: 'Cơm bò xào hành tây', trong_danh_sach: true, do_tu_tin: 0.5, uoc_tinh: null },
      ],
    })
    expect(soMonBiHa).toBe(1)
    expect(kq.mon.map((m) => m.ten_mon)).toEqual(['Cơm bò xào hành tây', 'Phở bò tái nạm'])
    expect(kq.mon[1].do_tu_tin).toBe(DO_TU_TIN_KHI_LECH_NEN)
  })

  it('không có mo_ta (model cũ) thì giữ nguyên độ tự tin', () => {
    const { kq, soMonBiHa } = apNen({
      la_do_an: true,
      mon: [{ ten_mon: 'Phở bò tái nạm', trong_danh_sach: true, do_tu_tin: 0.82, uoc_tinh: null }],
    })
    expect(soMonBiHa).toBe(0)
    expect(kq.mon[0].do_tu_tin).toBe(0.82)
  })

  it('món không đọc được nền (bánh xèo) không bị hạ', () => {
    const { soMonBiHa } = apNen({
      mo_ta: { nen: 'cơm' },
      la_do_an: true,
      mon: [{ ten_mon: 'Gỏi khô bò', trong_danh_sach: true, do_tu_tin: 0.7, uoc_tinh: null }],
    })
    expect(soMonBiHa).toBe(0)
  })

  it('mọi ví dụ trong vi-du.json đã đúng nền, không món nào bị hạ', () => {
    for (const vd of Object.values(viDu)) {
      expect(apNen(vd as Parameters<typeof apNen>[0]).soMonBiHa).toBe(0)
    }
  })
})

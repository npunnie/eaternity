import { describe, expect, it } from 'vitest'
import boThu from '../../supabase/functions/goi-y-loc/bo-thu.json'
import viDu from '../../supabase/functions/goi-y-loc/vi-du.json'
import { boLocTrong, khopPhongCach, khopTim, kiemTraBoLocAI, locTuKhoa } from './goiYLoc'

// Mong đợi trong bo-thu.json không có hieu_la (câu tự do) và tu_choi là true/false: đổi sang dạng AI trả.
const thanhJSON = (m: Record<string, unknown>) => ({
  ...m,
  hieu_la: 'x',
  tu_choi: m.tu_choi ? 'Không giúp được.' : null,
})

describe('kiemTraBoLocAI', () => {
  it('ví dụ bình thường giữ nguyên mọi mã', () => {
    expect(kiemTraBoLocAI(viDu.binh_thuong)).toEqual({
      dangMon: ['nuoc'],
      phongCach: null,
      dinhDuong: ['dam', 'itbeo'],
      sapXep: [],
      tuKho: false,
      tim: null,
      hieuLa: 'Món nước, nhiều đạm, ít béo.',
      tuChoi: null,
    })
  })
  it('câu khó hiểu: bộ lọc trống, không từ chối', () => {
    const b = kiemTraBoLocAI(viDu.kho_hieu)!
    expect(boLocTrong(b)).toBe(true)
    expect(b.tuChoi).toBeNull()
  })
  it('từ chối: bỏ mọi bộ lọc dù AI lỡ trả kèm', () => {
    const b = kiemTraBoLocAI({ ...viDu.tu_choi, dinh_duong: ['itkcal'] })!
    expect(boLocTrong(b)).toBe(true)
    expect(b.tuChoi).toContain('bác sĩ')
  })
  it('bỏ mã lạ và mã trùng, phong cách lạ thành null', () => {
    const b = kiemTraBoLocAI({
      ...viDu.binh_thuong,
      dang_mon: ['nuoc', 'lau', 'nuoc'],
      phong_cach: 'han',
      sap_xep: ['dam', 'gia'],
    })!
    expect(b.dangMon).toEqual(['nuoc'])
    expect(b.phongCach).toBeNull()
    expect(b.sapXep).toEqual(['dam'])
  })
  it('sai định dạng thì null', () => {
    expect(kiemTraBoLocAI(null)).toBeNull()
    expect(kiemTraBoLocAI('{}')).toBeNull()
    expect(kiemTraBoLocAI([])).toBeNull()
    expect(kiemTraBoLocAI({ dang_mon: ['com'] })).toBeNull()
  })
})

describe('bộ thử goi-y-loc: mong đợi đúng định dạng', () => {
  it('đủ 12 câu bình thường, 4 khó hiểu, 4 từ chối', () => {
    expect([boThu.binh_thuong.length, boThu.kho_hieu.length, boThu.tu_choi.length]).toEqual([12, 4, 4])
  })
  it.each(boThu.binh_thuong)('bình thường: $cau', ({ mong_doi }) => {
    const b = kiemTraBoLocAI(thanhJSON(mong_doi))!
    expect(boLocTrong(b)).toBe(false)
    // Không mã nào bị bỏ khi kiểm: mọi mã trong mong_doi đều hợp lệ.
    expect([b.dangMon, b.dinhDuong, b.sapXep, b.phongCach]).toEqual([
      mong_doi.dang_mon,
      mong_doi.dinh_duong,
      mong_doi.sap_xep,
      mong_doi.phong_cach,
    ])
  })
  it.each([...boThu.kho_hieu, ...boThu.tu_choi])('trống: $cau', ({ mong_doi }) => {
    expect(boLocTrong(kiemTraBoLocAI(thanhJSON(mong_doi))!)).toBe(true)
  })
})

describe('dùng bộ lọc trên màn Gợi ý món', () => {
  it('phong cách theo nhãn món', () => {
    expect(khopPhongCach(['mon_tay'], 'tay')).toBe(true)
    expect(khopPhongCach(['mon_tay'], 'viet')).toBe(false)
    expect(khopPhongCach([], 'viet')).toBe(true)
    expect(khopPhongCach(['chay'], 'chay')).toBe(true)
    expect(khopPhongCach(['nhieu_rau'], 'healthy')).toBe(true)
    expect(khopPhongCach(['nhieu_dam'], 'ngot')).toBe(false)
    expect(khopPhongCach([], null)).toBe(true)
  })
  it('tìm theo tên không phân biệt dấu', () => {
    expect(khopTim('Bún bò Huế', 'bun bo')).toBe(true)
    expect(khopTim('Phở gà', 'Bún')).toBe(false)
    expect(khopTim('Phở gà', null)).toBe(true)
  })
  it('từ khóa khi AI lỗi', () => {
    expect(locTuKhoa('trưa muốn ăn bún, nhiều đạm ít béo')).toMatchObject({
      dangMon: ['nuoc'],
      dinhDuong: ['dam', 'itbeo'],
      tuKho: false,
    })
    expect(locTuKhoa('nấu gì từ đồ trong tủ lạnh, ăn chay')).toMatchObject({ tuKho: true, phongCach: 'chay' })
    expect(boLocTrong(locTuKhoa('hôm nay buồn quá'))).toBe(true)
    // Feedback 17/12 (dòng 1, 3, 4, 2)
    expect(locTuKhoa('Mình ăn chay, gợi ý vài món dễ làm').phongCach).toBe('chay')
    expect(locTuKhoa('chạy bộ xong đói quá').phongCach).toBeNull()
    expect(locTuKhoa('Tôi muốn ăn tối dưới 400 kcal')).toMatchObject({ dinhDuong: ['itkcal'], sapXep: ['kcal'] })
    expect(locTuKhoa('Tôi muốn ăn món khô').dangMon).toEqual(['com', 'banh'])
    expect(locTuKhoa('Trong tủ lạnh còn trứng, cà chua, hành tây').tuKho).toBe(true)
  })
})

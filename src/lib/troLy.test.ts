import { describe, expect, it } from 'vitest'
import { congThucMau } from '../data/congThucMau'
import { monMau } from '../data/monMau'
import { tapCoSan } from './kho'
import { HOM, lo } from './khoTest.fixture'
import {
  buaConLai,
  buaTrongCau,
  canHoiTruoc,
  cauHoiMau,
  damBaoHoiTruoc,
  cauTraLoi,
  hoiCaNgay,
  monKhopCau,
  docBoLoc,
  duongDanBoLoc,
  boiCanhGuiAI,
  kiemTraTraLoi,
  docMam,
  hoiNgayMai,
  taoBoiCanh,
  troLyGia,
  ungVienChoBua,
  type DauVaoBoiCanh,
} from './troLy'

const nguyenLieu = monMau.find((m) => m.loai === 'nguyen_lieu')!
const dauVao: DauVaoBoiCanh = {
  ngay: HOM,
  gio: 8,
  monAn: monMau,
  congThuc: congThucMau,
  lo: [lo('l1', nguyenLieu.id, 2, '2026-12-09'), lo('l2', nguyenLieu.id, 1, '2026-12-20')],
  coSan: tapCoSan(monMau),
  mucTieuNgay: { kcal: 2000, proteinG: 70, carbG: 250, fatG: 60 },
  daAn: { kcal: 0, proteinG: 0, carbG: 0, fatG: 0 },
  monDaAn: [],
  cheDoAn: 'binh_thuong',
}

describe('buaConLai', () => {
  it('bỏ bữa đã ghi và bữa đã qua giờ; bữa phụ luôn còn', () => {
    expect(buaConLai(8, new Set())).toEqual(['sang', 'trua', 'toi', 'phu'])
    expect(buaConLai(12, new Set(['trua']))).toEqual(['toi', 'phu'])
    expect(buaConLai(22, new Set())).toEqual(['phu'])
  })
})

describe('taoBoiCanh', () => {
  const b = taoBoiCanh(dauVao)
  it('ứng viên có id m: hoặc c:, không trùng, tối đa 40', () => {
    expect(b.ungVien.length).toBeGreaterThan(0)
    expect(b.ungVien.length).toBeLessThanOrEqual(40)
    expect(b.ungVien.every((u) => /^[mc]:/.test(u.id))).toBe(true)
    expect(new Set(b.ungVien.map((u) => u.id)).size).toBe(b.ungVien.length)
  })
  it('còn lại = mục tiêu − đã ăn; đồ hết hạn trong 3 ngày vào kho_can_dung', () => {
    expect(b.conLai).toEqual({ kcal: 2000, protein_g: 70 })
    expect(b.khoCanDung).toEqual([{ ten: nguyenLieu.ten, con_ngay: 1 }])
  })
})

describe('hồ sơ trong bối cảnh', () => {
  it('chưa lưu hồ sơ: ho_so = null', () => {
    expect(boiCanhGuiAI(taoBoiCanh(dauVao)).ho_so).toBeNull()
  })
  it('có hồ sơ: gửi cân nặng, mục tiêu… theo tên cột snake_case', () => {
    const hoSo = { gioiTinh: 'nam', tuoi: 20, chieuCaoCm: 170, canNangKg: 60, mucVanDong: 'vua', mucTieu: 'tang_co', cheDoAn: 'binh_thuong' } as const
    expect(boiCanhGuiAI(taoBoiCanh({ ...dauVao, hoSo })).ho_so).toEqual({
      gioi_tinh: 'nam',
      tuoi: 20,
      chieu_cao_cm: 170,
      can_nang_kg: 60,
      muc_van_dong: 'vua',
      muc_tieu: 'tang_co',
    })
  })
})

describe('cân cả ngày', () => {
  const cau = 'Tôi muốn ăn gà rán vào trưa hôm nay, hãy gia giảm các meal còn lại sao cho ko lố calo và vẫn đủ đạm'
  it('nhận câu muốn cân cả ngày', () => {
    expect(hoiCaNgay(cau)).toBe(true)
    expect(hoiCaNgay('trưa muốn ăn bún')).toBe(false)
  })
  it('lên cả bữa được hỏi lẫn các bữa còn lại; báo bữa chưa ghi', () => {
    const b = taoBoiCanh({ ...dauVao, gio: 11, cau })
    expect(b.caNgay).toBe(true)
    expect(b.buaDuocHoi).toEqual(['trua'])
    expect(b.buaChuaGhi).toEqual(['sang', 'trua', 'toi'])
    const r = troLyGia(b, (bua) => ungVienChoBua(dauVao, bua))
    expect(r.thucDon.map((m) => m.bua)).toEqual(['trua', 'toi'])
  })
  it('chỉ hỏi một bữa thì vẫn chỉ lên bữa đó', () => {
    expect(taoBoiCanh({ ...dauVao, gio: 11, cau: 'trưa muốn ăn bún' }).caNgay).toBe(false)
  })
})

describe('câu hỏi trắc nghiệm', () => {
  const b = taoBoiCanh(dauVao)
  it('giữ câu hỏi hợp lệ (≥ 2 lựa chọn), tối đa 5, bỏ lựa chọn trùng', () => {
    const c = { hoi: 'Tự nấu hay ăn ngoài?', lua_chon: ['Tự nấu', 'Ăn ngoài', 'Tự nấu'] }
    const r = kiemTraTraLoi(
      { loi_nhan: 'Hỏi nhanh nhé', cau_hoi: [c, { hoi: 'Thiếu lựa chọn', lua_chon: ['Có'] }, ...Array(6).fill(c)] },
      b.ungVien,
    )!
    expect(r.cauHoi[0]).toEqual({ hoi: 'Tự nấu hay ăn ngoài?', luaChon: ['Tự nấu', 'Ăn ngoài'], nhieu: false })
    expect(r.cauHoi).toHaveLength(5)
    expect(r.cauHoi.some((x) => x.hoi === 'Thiếu lựa chọn')).toBe(false)
  })
  it('chỉ có câu hỏi (không lời nhắn, không thực đơn) vẫn dùng được', () => {
    expect(kiemTraTraLoi({ cau_hoi: [{ hoi: 'Có tập không?', lua_chon: ['Có', 'Không'], nhieu: false }] }, b.ungVien)?.cauHoi).toHaveLength(1)
  })
  it('gộp đáp án thành tin nhắn "Trả lời:"', () => {
    const ch = [
      { hoi: 'Tự nấu hay ăn ngoài?', luaChon: ['Tự nấu', 'Ăn ngoài'], nhieu: false },
      { hoi: 'Không ăn được gì?', luaChon: ['Bò', 'Hành'], nhieu: true },
      { hoi: 'Có tập không?', luaChon: ['Có', 'Không'], nhieu: false },
    ]
    expect(cauTraLoi(ch, [['Tự nấu'], ['Bò', 'nấm'], []])).toBe(
      'Trả lời:\n- Tự nấu hay ăn ngoài? Tự nấu\n- Không ăn được gì? Bò, nấm\n- Có tập không? chưa chọn',
    )
  })
  it('bản giả lập hỏi trước khi được yêu cầu, có hỏi bữa đã qua giờ chưa ghi', () => {
    const b11 = taoBoiCanh({ ...dauVao, gio: 11 })
    const r = troLyGia({ ...b11, hoiTruoc: true }, (bua) => ungVienChoBua(dauVao, bua))
    expect(r.thucDon).toEqual([])
    const daAn = r.cauHoi.find((c) => c.hoi.startsWith('Hôm nay bạn đã ăn bữa nào'))
    expect(daAn?.luaChon).toEqual(['Bữa sáng', 'Chưa ăn bữa nào'])
    expect(cauHoiMau(b11).length).toBeGreaterThanOrEqual(3)
  })
  it('không hỏi lại điều người dùng đã nói trong câu', () => {
    const b = taoBoiCanh(dauVao)
    const hoi = (cau: string) => cauHoiMau(b, cau).map((c) => c.hoi)
    expect(hoi('lên thực đơn, trưa ăn ngoài')).not.toContain('Bạn muốn tự nấu hay ăn ngoài?')
    expect(hoi('lên thực đơn nhiều đạm')).not.toContain('Hôm nay muốn ăn thế nào?')
    expect(hoi('lên thực đơn hôm nay')).toContain('Bạn muốn tự nấu hay ăn ngoài?')
    expect(cauHoiMau(b).length).toBeLessThanOrEqual(5)
  })
})

describe('app quyết định hỏi trước', () => {
  const b = taoBoiCanh({ ...dauVao, gio: 18 })
  it('lên thực đơn / cân cả ngày: phải hỏi; đã hỏi, tin trả lời, hỏi một bữa: không', () => {
    expect(canHoiTruoc('Lên thực đơn hôm nay', b, false, false)).toBe(true)
    expect(canHoiTruoc('len thuc don giup minh', b, false, false)).toBe(true)
    const caNgay = taoBoiCanh({ ...dauVao, cau: 'trưa ăn gà rán, gia giảm các bữa còn lại' })
    expect(canHoiTruoc('trưa ăn gà rán, gia giảm các bữa còn lại', caNgay, false, false)).toBe(true)
    expect(canHoiTruoc('Lên thực đơn hôm nay', b, true, false)).toBe(false)
    expect(canHoiTruoc('Trả lời:\n- Tự nấu', b, false, true)).toBe(false)
    const motBua = taoBoiCanh({ ...dauVao, cau: 'trưa muốn ăn bún' })
    expect(canHoiTruoc('trưa muốn ăn bún', motBua, false, false)).toBe(false)
    expect(canHoiTruoc('1 ngày ăn 100g protein được ko', b, false, false)).toBe(false)
  })
  it('bắt buộc hỏi mà AI trả thực đơn: app thay bằng thẻ câu hỏi; không bắt buộc thì giữ', () => {
    const ai = troLyGia(b, (bua) => ungVienChoBua(dauVao, bua))
    expect(ai.thucDon.length).toBeGreaterThan(0)
    const r = damBaoHoiTruoc(ai, { ...b, hoiTruoc: true })
    expect(r.thucDon).toEqual([])
    expect(r.cauHoi.length).toBeGreaterThanOrEqual(3)
    expect(damBaoHoiTruoc(ai, b)).toBe(ai)
  })
})

describe('Kho trong bối cảnh', () => {
  const coTrung = { ...dauVao, lo: [lo('t', 'nl-trung', 4, '2026-12-20'), lo('c', 'nl-ca-chua', 3, '2026-12-09')] }
  const b = taoBoiCanh(coTrung)
  it('kho_dang_co: đồ còn hạn kèm lượng dễ đo, hạn gần trước', () => {
    expect(b.khoDangCo).toEqual(['Cà chua: 3 quả (300 g)', 'Trứng gà: 4 quả (200 g)'])
  })
  it('món tự nấu đủ đồ trong Kho có trong ứng viên, trước món ăn ngoài, kèm đồ lấy từ Kho', () => {
    const i = b.ungVien.findIndex((u) => u.id === 'c:ct-trung-chien-ca-chua')
    expect(i).toBeGreaterThanOrEqual(0)
    expect(b.ungVien[i].thieu).toBe(0)
    expect(i).toBeLessThan(b.ungVien.findIndex((u) => u.cach === 'an_ngoai'))
    expect(boiCanhGuiAI(b).ung_vien[i].dung_tu_kho?.length).toBeGreaterThan(0)
  })
  it('bản giả lập chọn món nấu được từ Kho', () => {
    const r = troLyGia(b, (bua) => ungVienChoBua(coTrung, bua))
    expect(r.thucDon.some((m) => m.ungVien.cach === 'tu_nau' && m.ungVien.thieu === 0)).toBe(true)
  })
})

describe('kiemTraTraLoi', () => {
  const b = taoBoiCanh(dauVao)
  const [u1, u2] = b.ungVien
  it('giữ món đúng id, bỏ id lạ, bữa sai mã, bữa trùng; xếp theo bữa', () => {
    const r = kiemTraTraLoi(
      {
        loi_nhan: 'Gợi ý nè',
        thuc_don: [
          { bua: 'toi', mon_id: u2.id, ly_do: 'nhiều đạm' },
          { bua: 'trua', mon_id: u1.id },
          { bua: 'trua', mon_id: u2.id },
          { bua: 'khuya', mon_id: u1.id },
          { bua: 'sang', mon_id: 'm:bia' },
        ],
        hoi_lai: ['Đổi món tối', 42],
      },
      b.ungVien,
    )!
    expect(r.thucDon.map((m) => [m.bua, m.ungVien.id])).toEqual([
      ['trua', u1.id],
      ['toi', u2.id],
    ])
    expect(r.hoiLai).toEqual(['Đổi món tối'])
    expect(r.boLoc).toBeNull()
  })
  it('bộ lọc chỉ giữ mã hợp lệ', () => {
    const r = kiemTraTraLoi(
      {
        loi_nhan: 'x',
        bo_loc: { bua: 'trua', cach_an: 'quan', dang_mon: ['nuoc', 'pizza'], dinh_duong: ['itbeo', 'ngon'] },
      },
      b.ungVien,
    )!
    expect(r.boLoc).toEqual({ bua: 'trua', cachAn: 'tat_ca', dangMon: ['nuoc'], dinhDuong: ['itbeo'] })
  })
  it('từ chối câu y tế: không có thực đơn nhưng vẫn dùng được', () => {
    const r = kiemTraTraLoi({ loi_nhan: 'Bạn nên hỏi bác sĩ.', thuc_don: [], tu_choi: 'y_te' }, b.ungVien)!
    expect(r.tuChoi).toBe('y_te')
    expect(r.thucDon).toEqual([])
  })
  it('JSON vô dụng thì trả null', () => {
    expect(kiemTraTraLoi(null, b.ungVien)).toBeNull()
    expect(kiemTraTraLoi([1, 2], b.ungVien)).toBeNull()
    expect(kiemTraTraLoi({ thuc_don: [{ bua: 'trua', mon_id: 'm:khong_co' }] }, b.ungVien)).toBeNull()
  })
})

describe('mâm từ Kho', () => {
  const monAn = monMau.find((m) => m.loai === 'mon_an')!
  it('món trùng tên bảng món lấy số của bảng; món lạ dùng số AI, đánh dấu ước tính; thiếu số thì bỏ', () => {
    const u = docMam(
      [
        { ten: monAn.ten.toUpperCase(), kcal: 1, protein_g: 1 },
        { ten: 'Bắp cải xào tỏi', kcal: 90, protein_g: 3, fat_g: 5 },
        { ten: 'Trứng chiên' },
      ],
      'trua',
      monMau,
    )!
    expect(u.id).toBe('k:trua')
    expect(u.mam!.map((p) => [p.monId, p.kcal, p.uocTinh])).toEqual([
      [monAn.id, monAn.kcal, monAn.laUocTinh],
      [null, 90, true],
    ])
    expect(u.kcal).toBe(monAn.kcal + 90)
  })
  it('bữa sai mã hoặc không món nào dùng được thì bỏ cả mâm', () => {
    expect(docMam([{ ten: 'Bắp cải luộc', kcal: 40, protein_g: 2 }], 'khuya', monMau)).toBeUndefined()
    expect(docMam([{ ten: 'Bắp cải luộc' }], 'trua', monMau)).toBeUndefined()
  })
  it('kiemTraTraLoi nhận mục thuc_don có mam', () => {
    const b = taoBoiCanh(dauVao)
    const r = kiemTraTraLoi(
      { loi_nhan: 'x', thuc_don: [{ bua: 'trua', mam: [{ ten: 'Bắp cải luộc', kcal: 40, protein_g: 2 }], ly_do: 'dùng bắp cải' }] },
      b.ungVien,
      b.bangMon,
    )!
    expect(r.thucDon[0].ungVien.ten).toBe('Bắp cải luộc')
  })
})

describe('ngày mai', () => {
  it('nhận ra câu hỏi cho ngày mai', () => {
    expect(hoiNgayMai('ngày mai muốn tự nấu bữa trưa')).toBe(true)
    expect(hoiNgayMai('trưa mai ăn gì')).toBe(true)
    expect(hoiNgayMai('trưa nay ăn gì')).toBe(false)
  })
  it('tính đủ mục tiêu và đủ các bữa dù hôm nay đã ăn', () => {
    const b = taoBoiCanh({
      ...dauVao,
      gio: 22,
      daAn: { kcal: 2100, proteinG: 80, carbG: 0, fatG: 0 },
      monDaAn: [{ bua: 'trua', ten: 'Cơm' }],
      cau: 'ngày mai trưa tự nấu',
    })
    expect(b.keHoach).toBe('ngay_mai')
    expect(b.conLai).toEqual({ kcal: 2000, protein_g: 70 })
    expect(b.buaConLai).toEqual(['sang', 'trua', 'toi', 'phu'])
  })
})

describe('bộ lọc qua đường dẫn', () => {
  it('ghi rồi đọc lại ra đúng bộ lọc', () => {
    const l = {
      bua: 'toi' as const,
      cachAn: 'tu_nau' as const,
      dangMon: ['com' as const],
      dinhDuong: ['dam' as const, 'itbeo' as const],
    }
    const url = duongDanBoLoc(l)
    expect(url.startsWith('/goi-y-mon?')).toBe(true)
    expect(docBoLoc(new URLSearchParams(url.split('?')[1]))).toEqual(l)
  })
  it('không mở từ trợ lý thì không lọc', () => {
    expect(docBoLoc(new URLSearchParams('kho=1'))).toBeNull()
  })
})

describe('troLyGia', () => {
  it('mỗi bữa chính còn lại một món, không trùng nhau', () => {
    const b = taoBoiCanh(dauVao)
    const r = troLyGia(b, (bua) => ungVienChoBua(dauVao, bua))
    expect(r.thucDon.map((m) => m.bua)).toEqual(['sang', 'trua', 'toi'])
    expect(new Set(r.thucDon.map((m) => m.ungVien.id)).size).toBe(3)
  })
})

describe('theo câu người dùng gõ', () => {
  it('bữa nhắc tới trong câu; "tôi" không phải bữa tối, "đổi sang" không phải bữa sáng', () => {
    expect(buaTrongCau('trưa muốn ăn bún')).toEqual(['trua'])
    expect(buaTrongCau('Sáng mai ăn gì, tối nấu ở nhà')).toEqual(['sang', 'toi'])
    expect(buaTrongCau('tôi muốn đổi sang món chay')).toEqual([])
    expect(buaTrongCau('ăn vặt gì đây')).toEqual(['phu'])
  })
  it('món khớp loại món, có dấu hay không dấu', () => {
    expect(monKhopCau('muốn ăn bún', monMau).map((m) => m.ten)).toContain('Bún bò Huế')
    expect(monKhopCau('muon an bun', monMau).every((m) => m.ten.startsWith('Bún'))).toBe(true)
    expect(monKhopCau('hôm nay buồn quá', monMau)).toEqual([])
  })
  it('14h hỏi bữa trưa ăn bún: vẫn lên bữa trưa, món bún nằm đầu ứng viên', () => {
    const b = taoBoiCanh({ ...dauVao, gio: 15, cau: 'trưa muốn ăn bún' })
    expect(b.buaConLai).not.toContain('trua')
    expect(b.buaDuocHoi).toEqual(['trua'])
    expect(b.ungVien[0].ten.startsWith('Bún')).toBe(true)
  })
  it('không nhắc bữa nào: giữ như cũ (các bữa còn lại)', () => {
    expect(taoBoiCanh({ ...dauVao, cau: 'lên thực đơn hôm nay' }).buaDuocHoi).toEqual([])
  })
})

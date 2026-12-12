import { describe, expect, it } from 'vitest'
import { congThucMau } from '../data/congThucMau'
import { monMau } from '../data/monMau'
import { tapCoSan } from './kho'
import { HOM, lo } from './khoTest.fixture'
import {
  buaConLai,
  buaTrongCau,
  monKhopCau,
  docBoLoc,
  duongDanBoLoc,
  kiemTraTraLoi,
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

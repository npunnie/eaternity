import { describe, expect, it } from 'vitest'
import type { HoSo } from '../types'
import { congThucMau } from './congThucMau'
import { taoKhoTam, type NoiLuu } from './khoTam'
import { monMau } from './monMau'
import { boDau, ngayCua } from './ngay'

function noiLuuGia(): NoiLuu & { du: Map<string, string> } {
  const du = new Map<string, string>()
  return { du, getItem: (k) => du.get(k) ?? null, setItem: (k, v) => void du.set(k, v) }
}

function taoKho(noiLuu = noiLuuGia(), bayGio = new Date(2026, 11, 8, 12, 0)) {
  let n = 0
  return taoKhoTam({ noiLuu, taoId: () => `id-${++n}`, bayGio: () => bayGio })
}

const hoSo: HoSo = {
  gioiTinh: 'nu',
  tuoi: 20,
  chieuCaoCm: 158,
  canNangKg: 50,
  mucVanDong: 'nhe',
  mucTieu: 'giu_can',
  cheDoAn: 'binh_thuong',
  kcalTuChon: null,
}

describe('hồ sơ', () => {
  it('chưa lưu thì trả null', async () => expect(await taoKho().docHoSo()).toBeNull())
  it('lưu rồi đọc lại đúng', async () => {
    const kho = taoKho()
    await kho.luuHoSo(hoSo)
    expect(await kho.docHoSo()).toEqual(hoSo)
  })
  it('dữ liệu hỏng thì trả null, không lỗi', async () => {
    const nl = noiLuuGia()
    nl.setItem('eaternity.hoSo', '{hỏng')
    expect(await taoKho(nl).docHoSo()).toBeNull()
  })
})

describe('món', () => {
  it('có món mẫu', async () => expect((await taoKho().danhSachMon()).length).toBe(monMau.length))
  it('tìm không dấu, không phân biệt hoa thường', async () => {
    const kq = await taoKho().timMon('COM GA')
    expect(kq.map((m) => m.ten)).toEqual(['Cơm gà xé'])
  })
  it('món AI ước tính được lưu, gắn nhãn ước tính và tìm được', async () => {
    const kho = taoKho()
    const { id: _id, laUocTinh: _l, ...goc } = monMau[0]
    const moi = await kho.luuMonUocTinh({ ...goc, ten: 'Bánh tráng trộn' })
    expect(moi.laUocTinh).toBe(true)
    expect((await kho.timMon('banh trang')).map((m) => m.id)).toEqual([moi.id])
  })
  it('lưu lại món ước tính cùng tên, cùng kcal thì dùng lại, không tạo món trùng', async () => {
    const kho = taoKho()
    const { id: _id, laUocTinh: _l, ...goc } = monMau[0]
    const a = await kho.luuMonUocTinh({ ...goc, ten: 'Bánh tráng trộn' })
    const b = await kho.luuMonUocTinh({ ...goc, ten: 'Bánh tráng trộn' })
    expect(b.id).toBe(a.id)
    expect((await kho.timMon('banh trang')).length).toBe(1)
  })
})

describe('nhật ký ăn', () => {
  it('thêm rồi đọc theo ngày, kèm thông tin món', async () => {
    const kho = taoKho()
    await kho.themNhatKy({ ngay: '2026-12-08', bua: 'trua', monId: 'mau-pho-bo', soKhauPhan: 1, cachNhap: 'tay' })
    await kho.themNhatKy({ ngay: '2026-12-09', bua: 'sang', monId: 'mau-xoi-ga', soKhauPhan: 1, cachNhap: 'tay' })
    const kq = await kho.nhatKyTheoNgay('2026-12-08')
    expect(kq).toHaveLength(1)
    expect(kq[0].mon.ten).toBe('Phở bò')
  })
  it('xóa được', async () => {
    const kho = taoKho()
    const d = await kho.themNhatKy({ ngay: '2026-12-08', bua: 'toi', monId: 'mau-bun-bo', soKhauPhan: 0.5, cachNhap: 'anh' })
    await kho.xoaNhatKy(d.id)
    expect(await kho.nhatKyTheoNgay('2026-12-08')).toEqual([])
  })
  it('chặn số khẩu phần 0 và món không tồn tại', async () => {
    const kho = taoKho()
    await expect(kho.themNhatKy({ ngay: '2026-12-08', bua: 'toi', monId: 'mau-pho-bo', soKhauPhan: 0, cachNhap: 'tay' })).rejects.toThrow()
    await expect(kho.themNhatKy({ ngay: '2026-12-08', bua: 'toi', monId: 'khong-co', soKhauPhan: 1, cachNhap: 'tay' })).rejects.toThrow()
  })
})

describe('nước', () => {
  it('cộng theo ngày giờ máy', async () => {
    const kho = taoKho()
    await kho.themNuoc(250)
    await kho.themNuoc(500)
    const kq = await kho.nuocTheoNgay('2026-12-08')
    expect(kq.reduce((t, n) => t + n.ml, 0)).toBe(750)
    expect(await kho.nuocTheoNgay('2026-12-09')).toEqual([])
  })
  it('chặn lượng nước vô lý', async () => {
    await expect(taoKho().themNuoc(0)).rejects.toThrow()
    await expect(taoKho().themNuoc(5000)).rejects.toThrow()
  })
})

describe('tiện ích', () => {
  it('ngày theo giờ máy', () => expect(ngayCua(new Date(2026, 0, 5, 23, 30))).toBe('2026-01-05'))
  it('bỏ dấu cả chữ đ', () => expect(boDau('Đậu Hũ')).toBe('dau hu'))
})

describe('món mẫu', () => {
  it('id không trùng, số không âm, đều ghi là dữ liệu mẫu', () => {
    expect(new Set(monMau.map((m) => m.id)).size).toBe(monMau.length)
    for (const m of monMau) {
      expect(Math.min(m.kcal, m.proteinG, m.carbG, m.fatG)).toBeGreaterThanOrEqual(0)
      expect(m.nguon).toContain('mẫu')
    }
  })
  it('món tự nấu có nguyên liệu, món ăn ngoài thì không', () => {
    for (const m of monMau.filter((x) => x.loai === 'mon_an')) expect(m.nguyenLieu.length > 0).toBe(m.khuVuc === 'tu_nau')
  })

  it('tên trong cột nguyen_lieu và mã trong công thức đều có dòng nguyên liệu', () => {
    const nl = monMau.filter((m) => m.loai === 'nguyen_lieu')
    for (const m of monMau) for (const ten of m.nguyenLieu) expect(nl.map((x) => x.ten)).toContain(ten)
    for (const ct of congThucMau) {
      for (const { monId } of ct.nguyenLieu) expect(nl.map((x) => x.id)).toContain(monId)
      if (ct.monId) expect(monMau.some((m) => m.id === ct.monId)).toBe(true)
    }
  })
})

describe('Kho và thực đơn', () => {
  it('lần đầu có Kho mẫu, các lần sau đọc lại đúng Kho đã lưu', async () => {
    const noiLuu = noiLuuGia()
    const kho = taoKho(noiLuu)
    const dau = await kho.danhSachLo()
    expect(dau.length).toBeGreaterThan(0)
    await kho.xoaLo(dau[0].id)
    expect((await taoKho(noiLuu).danhSachLo()).length).toBe(dau.length - 1)
  })

  it('thêm lô, sửa về 0 thì lô bị xóa; không thêm được thứ không phải nguyên liệu', async () => {
    const kho = taoKho()
    for (const l of await kho.danhSachLo()) await kho.xoaLo(l.id)
    const lo = await kho.themLo({ monId: 'nl-trung', soLuong: 4, ngayNhap: '2026-12-08', hanDung: '2026-12-22', nguonNhap: 'tay' })
    await kho.suaLo(lo.id, { soLuong: 2 })
    expect((await kho.danhSachLo())[0].soLuong).toBe(2)
    await kho.suaLo(lo.id, { soLuong: 0 })
    expect(await kho.danhSachLo()).toEqual([])
    await expect(kho.themLo({ ...lo, monId: 'mau-pho-bo' })).rejects.toThrow()
    await expect(kho.themLo({ ...lo, soLuong: 0 })).rejects.toThrow()
  })

  it('thực đơn cần đúng một trong hai: công thức hoặc món ăn ngoài', async () => {
    const kho = taoKho()
    const m = await kho.themThucDon({ ngay: '2026-12-09', bua: 'toi', congThucId: 'ct-mi-nau-trung', monId: null })
    expect(await kho.thucDon()).toEqual([m])
    await expect(kho.themThucDon({ ngay: '2026-12-09', bua: 'toi', congThucId: null, monId: null })).rejects.toThrow()
    await kho.xoaThucDon(m.id)
    expect(await kho.thucDon()).toEqual([])
  })
})

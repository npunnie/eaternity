import { describe, expect, it } from 'vitest'
import type { LoKho, MonAn } from '../types'
import { denGioNhac, docLangPhi, doiLuonCo, ghiLangPhi, loCanNhac, NHAC_MAC_DINH, sapHetHan, tapLuonCo, type NoiLuuThietBi } from './thietBi'

const noi = (): NoiLuuThietBi => {
  const m = new Map<string, string>()
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v) }
}
const mon = (id: string, coSan = false) => ({ id, ten: id, loai: 'nguyen_lieu', nhom: coSan ? 'co_san' : undefined }) as MonAn
const lo = (id: string, hanDung: string) => ({ id, monId: id, soLuong: 1, ngayNhap: '2026-12-15', hanDung, nguonNhap: 'tay' }) as LoKho

describe('Luôn có', () => {
  it('mặc định theo co_san; thêm và bỏ được', () => {
    const n = noi()
    const ds = [mon('gao', true), mon('trung')]
    expect([...tapLuonCo(ds, { them: [], bo: [] })]).toEqual(['gao'])
    const lc1 = doiLuonCo('trung', false, true, n)
    expect([...tapLuonCo(ds, lc1)].sort()).toEqual(['gao', 'trung'])
    const lc2 = doiLuonCo('gao', true, false, n)
    expect([...tapLuonCo(ds, lc2)]).toEqual(['trung'])
    const lc3 = doiLuonCo('gao', true, true, n)
    expect(lc3.bo).toEqual([])
  })
})

describe('Chống lãng phí', () => {
  it('đếm dùng kịp, bỏ đi và nhớ tên đồ đã bỏ', () => {
    const n = noi()
    ghiLangPhi('dungKip', 2, n)
    ghiLangPhi('boDi', 1, n, 'Cà chua')
    ghiLangPhi('boDi', 1, n, 'Rau muống')
    expect(docLangPhi(n)).toEqual({ dungKip: 2, boDi: 2, daBo: ['Rau muống', 'Cà chua'] })
  })
  it('sắp hết hạn là còn 0–3 ngày', () => {
    expect(sapHetHan(lo('a', '2026-12-15'), '2026-12-15')).toBe(true)
    expect(sapHetHan(lo('a', '2026-12-18'), '2026-12-15')).toBe(true)
    expect(sapHetHan(lo('a', '2026-12-19'), '2026-12-15')).toBe(false)
    expect(sapHetHan(lo('a', '2026-12-14'), '2026-12-15')).toBe(false)
  })
})

describe('Nhắc đồ sắp hết hạn', () => {
  it('chỉ nhắc khi bật, đã qua giờ, hôm nay chưa nhắc', () => {
    const c = { ...NHAC_MAC_DINH, bat: true, gio: 18 }
    expect(denGioNhac(c, '2026-12-15', 17)).toBe(false)
    expect(denGioNhac(c, '2026-12-15', 18)).toBe(true)
    expect(denGioNhac({ ...c, daNhac: '2026-12-15' }, '2026-12-15', 20)).toBe(false)
    expect(denGioNhac({ ...c, bat: false }, '2026-12-15', 20)).toBe(false)
  })
  it('lô cần nhắc: còn hạn và còn ≤ số ngày báo trước', () => {
    const ds = [lo('a', '2026-12-15'), lo('b', '2026-12-16'), lo('c', '2026-12-17'), lo('d', '2026-12-14')]
    expect(loCanNhac(ds, '2026-12-15', 1).map((l) => l.id)).toEqual(['a', 'b'])
  })
})

describe('docCongThucAI', () => {
  it('đọc lại đúng mảng đã lưu, dữ liệu hỏng thì trả []', async () => {
    const { luuCongThucAI, docCongThucAI } = await import('./thietBi')
    const m = new Map<string, string>()
    const noi = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }
    const ct = { id: 'ai:1', ten: 'A', monId: '1', loaiDam: 'ai', soPhut: 10, cacBuoc: [], nguon: 'ai', kcal: 1, proteinG: 1, carbG: 1, fatG: 1, nguyenLieu: [] }
    luuCongThucAI(ct as never, noi)
    expect(Array.isArray(docCongThucAI(noi))).toBe(true)
    expect(docCongThucAI(noi)[0].id).toBe('ai:1')
    m.set('eaternity.congThucAI', '{"x":1}')
    expect(docCongThucAI(noi)).toEqual([])
  })
})

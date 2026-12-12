// ✦ Trợ lý: phần tính toán, không gọi mạng, không đụng giao diện.
// Luồng: app gom bối cảnh (còn bao nhiêu kcal, đồ sắp hết hạn, danh sách món ứng viên) → hàm tro-ly gửi Gemini
// → AI chỉ CHỌN món trong danh sách ứng viên bằng id, viết lời nhắn và lời khuyên → app kiểm lại JSON
// và tự lấy số kcal, protein từ bảng món (AI không tự đưa số).

import { boDau } from '../data/ngay'
import type { Bua, CongThuc, DangMon, DinhDuong, LoKho, MonAn, Ngay } from '../types'
import type { CachAn } from './goiYMon'
import { soNgayGiua } from './kho'
import { chonMon, type GoiY, type LocDinhDuong } from './mealPicker'
import { thuTuBua } from './nhatKy'

export type TinNhan = { vai: 'nguoi' | 'tro_ly'; noiDung: string }

/** Một món AI được phép chọn. id: "m:<id món>" (ăn ngoài, món đơn) hoặc "c:<id công thức>" (tự nấu). */
export type UngVien = {
  id: string
  ten: string
  cach: 'an_ngoai' | 'tu_nau'
  dangMon: DangMon | null
  kcal: number
  proteinG: number
  fatG: number
  /** Tự nấu: số nguyên liệu còn thiếu trong Kho. */
  thieu?: number
  /** Tự nấu: dùng đồ hết hạn trong 3 ngày. */
  dungDoSapHet?: boolean
}

export type BoiCanh = {
  ngay: Ngay
  gio: number
  mucTieu: { kcal: number; protein_g: number }
  daAn: { kcal: number; protein_g: number; mon: { bua: Bua; ten: string }[] }
  conLai: { kcal: number; protein_g: number }
  buaConLai: Bua[]
  /** Bữa người dùng nhắc tới trong câu vừa gửi (kể cả bữa đã qua giờ). */
  buaDuocHoi: Bua[]
  khoCanDung: { ten: string; con_ngay: number }[]
  cheDoAn: 'binh_thuong' | 'chay'
  ungVien: UngVien[]
}

export type BoLoc = { bua: Bua | null; cachAn: CachAn; dangMon: DangMon[]; dinhDuong: LocDinhDuong[] }
export type MonTrongThucDon = { bua: Bua; ungVien: UngVien; lyDo: string }
export type TraLoiTroLy = {
  loiNhan: string
  hoiLai: string[]
  loiKhuyen: string[]
  thucDon: MonTrongThucDon[]
  boLoc: BoLoc | null
  tuChoi: string | null
}

const BUA: readonly Bua[] = thuTuBua
const DANG_MON: readonly DangMon[] = ['com', 'nuoc', 'banh', 'nhe', 'uong']
const DINH_DUONG: readonly LocDinhDuong[] = ['dam', 'itkcal', 'itbeo']
const TOI_DA_UNG_VIEN = 40
/** Món khớp từ người dùng gõ ("bún", "phở") thêm vào ứng viên trước, tối đa bấy nhiêu món. */
const TOI_DA_MON_KHOP_CAU = 15

/** Bữa nhắc tới trong câu. So có dấu để "tôi" không thành "tối", "đổi sang" không thành "sáng". */
export function buaTrongCau(cau: string): Bua[] {
  const s = ` ${cau.normalize('NFC').toLocaleLowerCase('vi')} `
  const co = (re: RegExp) => re.test(s)
  const kq: Bua[] = []
  if (co(/[\s,.!?]sáng[\s,.!?]/)) kq.push('sang')
  if (co(/[\s,.!?]trưa[\s,.!?]/)) kq.push('trua')
  if (co(/[\s,.!?](tối|chiều tối)[\s,.!?]/)) kq.push('toi')
  if (co(/(bữa phụ|ăn vặt|ăn xế|xế chiều)/)) kq.push('phu')
  return kq
}

/**
 * Món có loại món người dùng gõ: so từ đầu tên món (bỏ dấu) với câu.
 * Khớp 2 chữ đầu ("bánh mì", "hủ tiếu") xếp trước khớp 1 chữ đầu ("bún", "phở").
 */
export function monKhopCau(cau: string, monAn: readonly MonAn[]): MonAn[] {
  const s = ` ${boDau(cau).replace(/[^a-z0-9]+/g, ' ')} `
  const tu = (m: MonAn) => boDau(m.ten).replace(/[^a-z0-9]+/g, ' ').trim().split(' ')
  const hai: MonAn[] = []
  const mot: MonAn[] = []
  for (const m of monAn) {
    if (m.loai !== 'mon_an') continue
    const [a, b] = tu(m)
    if (b && s.includes(` ${a} ${b} `)) hai.push(m)
    else if (a && a.length >= 2 && s.includes(` ${a} `)) mot.push(m)
  }
  return [...hai, ...mot]
}

/** Bữa còn lại hôm nay: bữa chưa ghi món và chưa qua giờ (bữa phụ luôn còn). */
export function buaConLai(gio: number, daGhi: ReadonlySet<Bua>): Bua[] {
  const qua: Record<Bua, boolean> = { sang: gio >= 10, trua: gio >= 14, toi: gio >= 21, phu: false }
  return BUA.filter((b) => !daGhi.has(b) && !qua[b])
}

const thanhUngVien = (g: GoiY): UngVien =>
  g.kieu === 'mon'
    ? {
        id: `m:${g.mon.id}`,
        ten: g.mon.ten,
        cach: g.mon.khuVuc === 'tu_nau' ? 'tu_nau' : 'an_ngoai',
        dangMon: g.mon.dangMon ?? null,
        kcal: g.dd.kcal,
        proteinG: g.dd.proteinG,
        fatG: g.dd.fatG,
      }
    : {
        id: `c:${g.congThuc.id}`,
        ten: g.congThuc.ten,
        cach: 'tu_nau',
        dangMon: null,
        kcal: g.dd.kcal,
        proteinG: g.dd.proteinG,
        fatG: g.dd.fatG,
        thieu: g.trangThai.thieu.length,
        dungDoSapHet: g.trangThai.cuuDo > 0,
      }

export type DauVaoBoiCanh = {
  ngay: Ngay
  gio: number
  monAn: readonly MonAn[]
  congThuc: readonly CongThuc[]
  lo: readonly LoKho[]
  coSan: ReadonlySet<string>
  mucTieuNgay: DinhDuong
  daAn: DinhDuong
  monDaAn: { bua: Bua; ten: string }[]
  cheDoAn: 'binh_thuong' | 'chay'
  /** Câu người dùng vừa gửi: lấy bữa được hỏi và món khớp loại món người dùng gõ. */
  cau?: string
}

/**
 * Gom bối cảnh gửi AI. Ứng viên, tối đa 40:
 * - trước hết các món khớp loại món trong câu (tối đa 15, xếp theo Meal Picker của bữa được hỏi);
 * - rồi mỗi bữa (bữa được hỏi, hoặc bữa còn lại) lấy 12 món điểm cao nhất.
 */
export function taoBoiCanh(v: DauVaoBoiCanh): BoiCanh {
  const conLai = buaConLai(v.gio, new Set(v.monDaAn.map((m) => m.bua)))
  const duocHoi = v.cau ? buaTrongCau(v.cau) : []
  const buaXet = duocHoi.length ? duocHoi : conLai.length ? conLai : (['phu'] as Bua[])
  const ungVien = new Map<string, UngVien>()
  const khop = new Set((v.cau ? monKhopCau(v.cau, v.monAn) : []).map((m) => m.id))
  if (khop.size) {
    const ds = chonMon({ ...v, bua: buaXet[0], cachAn: 'tat_ca' }).filter((g) =>
      khop.has(g.kieu === 'mon' ? g.mon.id : (g.congThuc.monId ?? '')),
    )
    for (const g of ds.slice(0, TOI_DA_MON_KHOP_CAU)) ungVien.set(thanhUngVien(g).id, thanhUngVien(g))
  }
  for (const bua of buaXet) {
    const ds = chonMon({ ...v, bua, cachAn: 'tat_ca' })
    for (const g of ds.slice(0, 12)) {
      const u = thanhUngVien(g)
      if (!ungVien.has(u.id) && ungVien.size < TOI_DA_UNG_VIEN) ungVien.set(u.id, u)
    }
  }
  const tenMon = new Map(v.monAn.map((m) => [m.id, m.ten]))
  const khoCanDung = v.lo
    .map((l) => ({ ten: tenMon.get(l.monId) ?? '', con_ngay: soNgayGiua(v.ngay, l.hanDung) }))
    .filter((l) => l.ten && l.con_ngay >= 0 && l.con_ngay <= 3)
    .sort((a, b) => a.con_ngay - b.con_ngay)
    .slice(0, 8)
  return {
    ngay: v.ngay,
    gio: v.gio,
    mucTieu: { kcal: Math.round(v.mucTieuNgay.kcal), protein_g: Math.round(v.mucTieuNgay.proteinG) },
    daAn: { kcal: Math.round(v.daAn.kcal), protein_g: Math.round(v.daAn.proteinG), mon: v.monDaAn },
    conLai: {
      kcal: Math.round(v.mucTieuNgay.kcal - v.daAn.kcal),
      protein_g: Math.round(v.mucTieuNgay.proteinG - v.daAn.proteinG),
    },
    buaConLai: conLai,
    buaDuocHoi: duocHoi,
    khoCanDung,
    cheDoAn: v.cheDoAn,
    ungVien: [...ungVien.values()],
  }
}

/** Bối cảnh dạng JSON gọn, tên cột snake_case như prompt mô tả. */
export function boiCanhGuiAI(b: BoiCanh) {
  return {
    ngay: b.ngay,
    gio: b.gio,
    muc_tieu: b.mucTieu,
    da_an: b.daAn,
    con_lai: b.conLai,
    bua_con_lai: b.buaConLai,
    bua_duoc_hoi: b.buaDuocHoi,
    kho_can_dung: b.khoCanDung,
    che_do_an: b.cheDoAn,
    ung_vien: b.ungVien.map((u) => ({
      id: u.id,
      ten: u.ten,
      cach: u.cach,
      dang_mon: u.dangMon,
      kcal: Math.round(u.kcal),
      protein_g: Math.round(u.proteinG),
      fat_g: Math.round(u.fatG),
      ...(u.thieu !== undefined && { thieu: u.thieu }),
      ...(u.dungDoSapHet && { dung_do_sap_het: true }),
    })),
  }
}

const chuoi = (x: unknown, toiDa: number) => (typeof x === 'string' ? x.trim().slice(0, toiDa) : '')
const dsChuoi = (x: unknown, soToiDa: number, dai: number) =>
  Array.isArray(x)
    ? x
        .map((s) => chuoi(s, dai))
        .filter(Boolean)
        .slice(0, soToiDa)
    : []
const trong = <T extends string>(x: unknown, ds: readonly T[]): x is T => typeof x === 'string' && ds.includes(x as T)

/**
 * Kiểm JSON AI trả về. Bỏ món không có trong ứng viên, bữa sai mã, chữ quá dài.
 * Trả null khi không dùng được (không phải object, không có lời nhắn lẫn thực đơn).
 */
export function kiemTraTraLoi(raw: unknown, ungVien: readonly UngVien[]): TraLoiTroLy | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const r = raw as Record<string, unknown>
  const theoId = new Map(ungVien.map((u) => [u.id, u]))
  const thucDon: MonTrongThucDon[] = []
  if (Array.isArray(r.thuc_don)) {
    for (const x of r.thuc_don) {
      if (!x || typeof x !== 'object') continue
      const m = x as Record<string, unknown>
      const u = typeof m.mon_id === 'string' ? theoId.get(m.mon_id) : undefined
      if (!u || !trong(m.bua, BUA) || thucDon.some((t) => t.bua === m.bua)) continue
      thucDon.push({ bua: m.bua, ungVien: u, lyDo: chuoi(m.ly_do, 160) })
    }
  }
  thucDon.sort((a, b) => BUA.indexOf(a.bua) - BUA.indexOf(b.bua))

  let boLoc: BoLoc | null = null
  if (r.bo_loc && typeof r.bo_loc === 'object') {
    const l = r.bo_loc as Record<string, unknown>
    boLoc = {
      bua: trong(l.bua, BUA) ? l.bua : null,
      cachAn: trong(l.cach_an, ['an_ngoai', 'tu_nau'] as const) ? l.cach_an : 'tat_ca',
      dangMon: Array.isArray(l.dang_mon) ? l.dang_mon.filter((d): d is DangMon => trong(d, DANG_MON)) : [],
      dinhDuong: Array.isArray(l.dinh_duong) ? l.dinh_duong.filter((d): d is LocDinhDuong => trong(d, DINH_DUONG)) : [],
    }
  }

  const tuChoi = chuoi(r.tu_choi, 300) || null
  const loiNhan = chuoi(r.loi_nhan, 600)
  if (!loiNhan && !thucDon.length && !tuChoi) return null
  return {
    loiNhan,
    hoiLai: dsChuoi(r.hoi_lai, 4, 60),
    loiKhuyen: dsChuoi(r.loi_khuyen, 4, 200),
    thucDon,
    boLoc,
    tuChoi,
  }
}

/** Đường dẫn mở Gợi ý món đã lọc sẵn. */
export function duongDanBoLoc(l: BoLoc): string {
  const q = new URLSearchParams()
  if (l.bua) q.set('bua', l.bua)
  if (l.cachAn !== 'tat_ca') q.set('cach', l.cachAn)
  if (l.dangMon.length) q.set('dang', l.dangMon.join(','))
  if (l.dinhDuong.length) q.set('dd', l.dinhDuong.join(','))
  q.set('tu', 'tro-ly')
  return `/goi-y-mon?${q}`
}

/** Bộ lọc giống một món trong thực đơn: cùng bữa, cùng cách ăn, cùng dạng món. */
export function boLocTheoMon(m: MonTrongThucDon): BoLoc {
  return { bua: m.bua, cachAn: m.ungVien.cach, dangMon: m.ungVien.dangMon ? [m.ungVien.dangMon] : [], dinhDuong: [] }
}

/** Đọc bộ lọc từ đường dẫn (Gợi ý món). Giá trị lạ thì bỏ qua. */
export function docBoLoc(q: URLSearchParams): BoLoc | null {
  if (q.get('tu') !== 'tro-ly') return null
  const ds = (k: string) => (q.get(k) ?? '').split(',').filter(Boolean)
  const bua = q.get('bua')
  const cach = q.get('cach')
  return {
    bua: trong(bua, BUA) ? bua : null,
    cachAn: trong(cach, ['an_ngoai', 'tu_nau'] as const) ? cach : 'tat_ca',
    dangMon: ds('dang').filter((d): d is DangMon => trong(d, DANG_MON)),
    dinhDuong: ds('dd').filter((d): d is LocDinhDuong => trong(d, DINH_DUONG)),
  }
}

/**
 * Trợ lý giả lập (chưa có hàm tro-ly, hoặc chạy trên máy không có Supabase): mỗi bữa còn lại chọn món
 * điểm cao nhất mà chưa chọn ở bữa khác. Không hiểu câu chữ, chỉ để thử giao diện.
 */
export function troLyGia(b: BoiCanh, chonChoBua: (bua: Bua) => UngVien[]): TraLoiTroLy {
  const daChon = new Set<string>()
  const thucDon: MonTrongThucDon[] = []
  for (const bua of b.buaDuocHoi.length ? b.buaDuocHoi : b.buaConLai.filter((x) => x !== 'phu')) {
    const u = chonChoBua(bua).find((x) => !daChon.has(x.id))
    if (!u) continue
    daChon.add(u.id)
    thucDon.push({
      bua,
      ungVien: u,
      lyDo: u.dungDoSapHet ? 'Dùng đồ sắp hết hạn trong Kho' : 'Hợp phần dinh dưỡng còn thiếu',
    })
  }
  return {
    loiNhan: thucDon.length
      ? `Còn khoảng ${b.conLai.kcal} kcal cho hôm nay. Thực đơn gợi ý cho các bữa còn lại:`
      : 'Hôm nay các bữa chính đã ghi xong.',
    hoiLai: ['Trưa muốn ăn ngoài', 'Tối nấu ở nhà', 'Nhiều đạm hơn'],
    loiKhuyen: [],
    thucDon,
    boLoc: null,
    tuChoi: null,
  }
}

/** Ứng viên cho một bữa, theo đúng thứ tự Meal Picker (dùng cho bản giả lập). */
export function ungVienChoBua(v: DauVaoBoiCanh, bua: Bua): UngVien[] {
  return chonMon({ ...v, bua, cachAn: 'tat_ca' })
    .slice(0, 12)
    .map(thanhUngVien)
}

/** Tổng kcal, protein của thực đơn, lấy từ bảng món. */
export function tongThucDon(ds: readonly MonTrongThucDon[]): { kcal: number; proteinG: number } {
  return ds.reduce((a, m) => ({ kcal: a.kcal + m.ungVien.kcal, proteinG: a.proteinG + m.ungVien.proteinG }), {
    kcal: 0,
    proteinG: 0,
  })
}

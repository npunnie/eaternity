// ✦ Trợ lý: phần tính toán, không gọi mạng, không đụng giao diện.
// Luồng: app gom bối cảnh (còn bao nhiêu kcal, đồ sắp hết hạn, danh sách món ứng viên) → hàm tro-ly gửi Gemini
// → AI chỉ CHỌN món trong danh sách ứng viên bằng id, viết lời nhắn và lời khuyên → app kiểm lại JSON
// và tự lấy số kcal, protein từ bảng món (AI không tự đưa số).

import { boDau } from '../data/ngay'
import type { Bua, CongThuc, DangMon, DinhDuong, HoSo, LoKho, MonAn, Ngay } from '../types'
import type { CachAn } from './goiYMon'
import { dinhLuong } from './dinhLuong'
import { luongDangCo, soNgayGiua } from './kho'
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
  /** Tự nấu: tên nguyên liệu còn thiếu (tối đa 3). */
  thieuTen?: string[]
  /** Tự nấu: tên đồ lấy từ Kho (tối đa 4). */
  dungTuKho?: string[]
  /** Mâm từ Kho (id "k:<bữa>"): AI ghép 2–4 món nấu đơn giản từ đồ đang có. */
  mam?: PhanMam[]
}

/** Một món trong mâm. monId: khớp món trong bảng món (lấy số của bảng); null: số do AI ước tính. */
export type PhanMam = {
  ten: string
  monId: string | null
  kcal: number
  proteinG: number
  fatG: number
  uocTinh: boolean
  /** Định lượng dễ đo AI ghi, ví dụ "2 quả trứng (100 g)". */
  dinhLuong?: string
}

/** Hồ sơ gửi AI để trả lời theo đúng người dùng. null: chưa lưu hồ sơ, mục tiêu đang là mức chung. */
export type HoSoGuiAI = Pick<HoSo, 'gioiTinh' | 'tuoi' | 'chieuCaoCm' | 'canNangKg' | 'mucVanDong' | 'mucTieu'>

export type BoiCanh = {
  ngay: Ngay
  /** ngay_mai: người dùng hỏi cho ngày mai, tính đủ mục tiêu cả ngày, chưa ăn gì. */
  keHoach: 'hom_nay' | 'ngay_mai'
  /** Bảng món để app khớp tên món trong mâm AI ghép (không gửi AI). */
  bangMon: readonly MonAn[]
  hoSo: HoSoGuiAI | null
  gio: number
  mucTieu: { kcal: number; protein_g: number }
  daAn: { kcal: number; protein_g: number; mon: { bua: Bua; ten: string }[] }
  conLai: { kcal: number; protein_g: number }
  buaConLai: Bua[]
  /** Bữa người dùng nhắc tới trong câu vừa gửi (kể cả bữa đã qua giờ). */
  buaDuocHoi: Bua[]
  /** Người dùng muốn cân cả ngày ("các bữa còn lại", "gia giảm"): lên cả các bữa còn lại quanh món đã chọn. */
  caNgay: boolean
  /** Bữa chính chưa ghi món, kể cả đã qua giờ (để AI hỏi "đã ăn sáng chưa"). */
  buaChuaGhi: Bua[]
  /** App quyết định lượt này phải hỏi trắc nghiệm trước (AI bắt buộc trả cau_hoi). */
  hoiTruoc: boolean
  khoCanDung: { ten: string; con_ngay: number }[]
  /** Đồ đang có trong Kho (còn hạn), hạn gần trước, tối đa 20. */
  khoDangCo: string[]
  cheDoAn: 'binh_thuong' | 'chay'
  ungVien: UngVien[]
}

export type BoLoc = { bua: Bua | null; cachAn: CachAn; dangMon: DangMon[]; dinhDuong: LocDinhDuong[] }
export type MonTrongThucDon = { bua: Bua; ungVien: UngVien; lyDo: string }
/** Câu hỏi trắc nghiệm AI hỏi trước khi lên thực đơn. App tự thêm ô "Khác" để người dùng tự gõ. */
export type CauHoi = { hoi: string; luaChon: string[]; nhieu: boolean }

export type TraLoiTroLy = {
  loiNhan: string
  /** Hỏi trước (3–5 câu) khi chưa đủ thông tin; có câu hỏi thì chưa có thực đơn. */
  cauHoi: CauHoi[]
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
const TOI_DA_CAU_HOI = 5
/** Tin nhắn trả lời các câu hỏi trắc nghiệm bắt đầu bằng chữ này (prompt dựa vào đó để không hỏi lại). */
export const DAU_TRA_LOI = 'Trả lời:'
/** Món khớp từ người dùng gõ ("bún", "phở") thêm vào ứng viên trước, tối đa bấy nhiêu món. */
const TOI_DA_MON_KHOP_CAU = 15
/** Mỗi bữa lấy trước bấy nhiêu món tự nấu từ Kho (thiếu ít nhất, rồi điểm cao), để AI xét tự nấu trước. */
const MON_TU_KHO_MOI_BUA = 5
/** Chỉ đưa món tự nấu thiếu tối đa bấy nhiêu nguyên liệu vào nhóm "từ Kho". */
const THIEU_TOI_DA_TU_KHO = 2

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

/** Câu muốn cân cả ngày: "các bữa còn lại", "cả ngày", "gia giảm", "cân đối", "bù lại"… (so không dấu). */
export function hoiCaNgay(cau: string): boolean {
  const s = ` ${boDau(cau).replace(/[^a-z0-9]+/g, ' ')} `
  return / (con lai|ca ngay|cac bua|cac meal|gia giam|can doi|can bang|dieu chinh|bu lai|khong lo|ko lo|tong ngay) /.test(s)
}

/** Câu nhờ lên thực đơn nhiều bữa / cả ngày (so không dấu). */
export function hoiThucDon(cau: string): boolean {
  const s = ` ${boDau(cau).replace(/[^a-z0-9]+/g, ' ')} `
  return / (thuc don|len mon|meal plan|ca ngay|hom nay an gi|an gi hom nay|goi y ca ngay|cac bua) /.test(s)
}

/**
 * Lượt này có phải hỏi trắc nghiệm trước không: chưa hỏi lần nào trong cuộc trò chuyện, không phải tin trả lời,
 * và người dùng nhờ lên nhiều bữa (cân cả ngày, hoặc hỏi thực đơn mà không nhắc bữa nào).
 */
export function canHoiTruoc(cau: string, b: Pick<BoiCanh, 'caNgay' | 'buaDuocHoi'>, daHoi: boolean, laTraLoi: boolean): boolean {
  if (daHoi || laTraLoi || cau.trim().startsWith(DAU_TRA_LOI)) return false
  return b.caNgay || (b.buaDuocHoi.length === 0 && hoiThucDon(cau))
}

/** Bữa còn lại hôm nay: bữa chưa ghi món và chưa qua giờ (bữa phụ luôn còn). */
export function buaConLai(gio: number, daGhi: ReadonlySet<Bua>): Bua[] {
  const qua: Record<Bua, boolean> = { sang: gio >= 10, trua: gio >= 14, toi: gio >= 21, phu: false }
  return BUA.filter((b) => !daGhi.has(b) && !qua[b])
}

const thanhUngVien = (g: GoiY, tenMon: ReadonlyMap<string, string>): UngVien =>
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
        thieuTen: g.trangThai.thieu.map((n) => tenMon.get(n.monId) ?? '').filter(Boolean).slice(0, 3),
        dungTuKho: g.trangThai.dung.map((n) => tenMon.get(n.monId) ?? '').filter(Boolean).slice(0, 4),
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
  /** Hồ sơ đã lưu; không có thì AI biết mục tiêu đang là mức chung. */
  hoSo?: HoSo | null
  /** Lượt trước đang lên kế hoạch ngày mai và câu này không nói "nay": vẫn tính cho ngày mai. */
  ngayMai?: boolean
}

/**
 * Gom bối cảnh gửi AI. Ứng viên, tối đa 40:
 * - trước hết các món khớp loại món trong câu (tối đa 15, xếp theo Meal Picker của bữa được hỏi);
 * - rồi mỗi bữa (bữa được hỏi, hoặc bữa còn lại) lấy 12 món điểm cao nhất.
 */
export function taoBoiCanh(v0: DauVaoBoiCanh): BoiCanh {
  const ngayMai = !!v0.ngayMai || (!!v0.cau && hoiNgayMai(v0.cau))
  // Ngày mai: chưa ăn gì, còn đủ các bữa, còn đủ mục tiêu cả ngày.
  const v: DauVaoBoiCanh = ngayMai
    ? { ...v0, gio: 0, monDaAn: [], daAn: { kcal: 0, proteinG: 0, carbG: 0, fatG: 0 } }
    : v0
  const conLai = buaConLai(v.gio, new Set(v.monDaAn.map((m) => m.bua)))
  const duocHoi = v.cau ? buaTrongCau(v.cau) : []
  const caNgay = !!v.cau && duocHoi.length > 0 && hoiCaNgay(v.cau)
  const buaXet = caNgay
    ? [...new Set([...duocHoi, ...conLai])]
    : duocHoi.length
      ? duocHoi
      : conLai.length
        ? conLai
        : (['phu'] as Bua[])
  const daGhi = new Set(v.monDaAn.map((m) => m.bua))
  const tenMon = new Map(v.monAn.map((m) => [m.id, m.ten]))
  const ungVien = new Map<string, UngVien>()
  const them = (g: GoiY) => {
    const u = thanhUngVien(g, tenMon)
    if (!ungVien.has(u.id) && ungVien.size < TOI_DA_UNG_VIEN) ungVien.set(u.id, u)
  }
  const khop = new Set((v.cau ? monKhopCau(v.cau, v.monAn) : []).map((m) => m.id))
  if (khop.size) {
    const ds = chonMon({ ...v, bua: buaXet[0], cachAn: 'tat_ca' }).filter((g) =>
      khop.has(g.kieu === 'mon' ? g.mon.id : (g.congThuc.monId ?? '')),
    )
    ds.slice(0, TOI_DA_MON_KHOP_CAU).forEach(them)
  }
  // Món tự nấu từ Kho trước (đủ đồ hoặc thiếu ít), rồi món điểm cao nhất (cả ăn ngoài).
  for (const bua of buaXet) {
    chonMon({ ...v, bua, nauTuKho: true })
      .filter((g) => g.kieu === 'tu_nau' && g.trangThai.thieu.length <= THIEU_TOI_DA_TU_KHO)
      .slice(0, MON_TU_KHO_MOI_BUA)
      .forEach(them)
  }
  for (const bua of buaXet) chonMon({ ...v, bua, cachAn: 'tat_ca' }).slice(0, 12).forEach(them)
  const khoCanDung = v.lo
    .map((l) => ({ ten: tenMon.get(l.monId) ?? '', con_ngay: soNgayGiua(v.ngay, l.hanDung) }))
    .filter((l) => l.ten && l.con_ngay >= 0 && l.con_ngay <= 3)
    .sort((a, b) => a.con_ngay - b.con_ngay)
    .slice(0, 8)
  const khoDangCo = khoDangCoChu(v.lo, v.monAn, v.ngay)
  const h = v.hoSo
  return {
    ngay: v.ngay,
    keHoach: ngayMai ? 'ngay_mai' : 'hom_nay',
    bangMon: v.monAn,
    hoSo: h
      ? { gioiTinh: h.gioiTinh, tuoi: h.tuoi, chieuCaoCm: h.chieuCaoCm, canNangKg: h.canNangKg, mucVanDong: h.mucVanDong, mucTieu: h.mucTieu }
      : null,
    gio: v.gio,
    mucTieu: { kcal: Math.round(v.mucTieuNgay.kcal), protein_g: Math.round(v.mucTieuNgay.proteinG) },
    daAn: { kcal: Math.round(v.daAn.kcal), protein_g: Math.round(v.daAn.proteinG), mon: v.monDaAn },
    conLai: {
      kcal: Math.round(v.mucTieuNgay.kcal - v.daAn.kcal),
      protein_g: Math.round(v.mucTieuNgay.proteinG - v.daAn.proteinG),
    },
    buaConLai: conLai,
    buaDuocHoi: duocHoi,
    caNgay,
    hoiTruoc: false,
    buaChuaGhi: BUA.filter((b) => b !== 'phu' && !daGhi.has(b)),
    khoCanDung,
    khoDangCo,
    cheDoAn: v.cheDoAn,
    ungVien: [...ungVien.values()],
  }
}

/** Bối cảnh dạng JSON gọn, tên cột snake_case như prompt mô tả. */
export function boiCanhGuiAI(b: BoiCanh) {
  return {
    ngay: b.ngay,
    ke_hoach: b.keHoach,
    gio: b.gio,
    ho_so: b.hoSo && {
      gioi_tinh: b.hoSo.gioiTinh,
      tuoi: b.hoSo.tuoi,
      chieu_cao_cm: b.hoSo.chieuCaoCm,
      can_nang_kg: b.hoSo.canNangKg,
      muc_van_dong: b.hoSo.mucVanDong,
      muc_tieu: b.hoSo.mucTieu,
    },
    muc_tieu: b.mucTieu,
    da_an: b.daAn,
    con_lai: b.conLai,
    bua_con_lai: b.buaConLai,
    bua_duoc_hoi: b.buaDuocHoi,
    ca_ngay: b.caNgay,
    hoi_truoc: b.hoiTruoc,
    bua_chua_ghi: b.buaChuaGhi,
    kho_can_dung: b.khoCanDung,
    kho_dang_co: b.khoDangCo,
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
      ...(u.thieuTen?.length && { thieu_ten: u.thieuTen }),
      ...(u.dungTuKho?.length && { dung_tu_kho: u.dungTuKho }),
      ...(u.mam?.length && { mam: u.mam.map((p) => p.ten) }),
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
export function kiemTraTraLoi(raw: unknown, ungVien: readonly UngVien[], bangMon: readonly MonAn[] = []): TraLoiTroLy | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const r = raw as Record<string, unknown>
  const theoId = new Map(ungVien.map((u) => [u.id, u]))
  const thucDon: MonTrongThucDon[] = []
  if (Array.isArray(r.thuc_don)) {
    for (const x of r.thuc_don) {
      if (!x || typeof x !== 'object') continue
      const m = x as Record<string, unknown>
      const u = (typeof m.mon_id === 'string' ? theoId.get(m.mon_id) : undefined) ?? docMam(m.mam, m.bua, bangMon)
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
  const cauHoi: CauHoi[] = []
  if (!tuChoi && Array.isArray(r.cau_hoi)) {
    for (const x of r.cau_hoi) {
      if (!x || typeof x !== 'object') continue
      const c = x as Record<string, unknown>
      const hoi = chuoi(c.hoi, 120)
      const luaChon = [...new Set(dsChuoi(c.lua_chon, 6, 40))]
      if (hoi && luaChon.length >= 2) cauHoi.push({ hoi, luaChon, nhieu: c.nhieu === true })
      if (cauHoi.length === TOI_DA_CAU_HOI) break
    }
  }
  if (!loiNhan && !thucDon.length && !tuChoi && !cauHoi.length) return null
  return {
    loiNhan,
    cauHoi,
    hoiLai: dsChuoi(r.hoi_lai, 4, 60),
    loiKhuyen: dsChuoi(r.loi_khuyen, 4, 200),
    thucDon,
    boLoc,
    tuChoi,
  }
}

const soTrong = (x: unknown, toiDa: number) => (typeof x === 'number' && x >= 0 && x <= toiDa ? x : null)

/**
 * Đọc mâm AI ghép từ Kho: 2–4 món. Món khớp bảng món thì lấy số của bảng; không khớp thì dùng số AI
 * ước tính (đánh dấu ✦), thiếu số thì bỏ món đó. Còn dưới 1 món thì bỏ cả mâm.
 */
export function docMam(raw: unknown, bua: unknown, bangMon: readonly MonAn[]): UngVien | undefined {
  if (!Array.isArray(raw) || !trong(bua, BUA)) return undefined
  const phan: PhanMam[] = []
  for (const x of raw.slice(0, 4)) {
    if (!x || typeof x !== 'object') continue
    const p = x as Record<string, unknown>
    const ten = chuoi(p.ten, 60)
    if (!ten) continue
    const m = khopTen(ten, bangMon)
    const dl = chuoi(p.dinh_luong, 80) || undefined
    if (m) {
      phan.push({ ten: m.ten, monId: m.id, kcal: m.kcal, proteinG: m.proteinG, fatG: m.fatG, uocTinh: m.laUocTinh, dinhLuong: dl })
      continue
    }
    const kcal = soTrong(p.kcal, 1500)
    const proteinG = soTrong(p.protein_g, 150)
    if (kcal === null || proteinG === null) continue
    phan.push({ ten, monId: null, kcal, proteinG, fatG: soTrong(p.fat_g, 150) ?? 0, uocTinh: true, dinhLuong: dl })
  }
  if (!phan.length) return undefined
  return {
    id: `k:${bua}`,
    ten: phan.map((p) => p.ten).join(' + '),
    cach: 'tu_nau',
    dangMon: 'com',
    kcal: phan.reduce((t, p) => t + p.kcal, 0),
    proteinG: phan.reduce((t, p) => t + p.proteinG, 0),
    fatG: phan.reduce((t, p) => t + p.fatG, 0),
    mam: phan,
  }
}

/** Khớp tên món trong mâm với bảng món: trùng tên (không dấu) trước, rồi tên bảng nằm trọn trong tên AI. */
function khopTen(ten: string, bangMon: readonly MonAn[]): MonAn | null {
  const k = boDau(ten)
  const dung = bangMon.find((m) => boDau(m.ten) === k)
  if (dung) return dung
  let tot: MonAn | null = null
  for (const m of bangMon) {
    const tm = boDau(m.ten)
    // Chỉ nhận khi tên bảng dài ít nhất 2 chữ và phủ gần hết tên AI, để "trứng" không khớp "trứng chiên cà chua".
    if (tm.includes(' ') && ` ${k} `.includes(` ${tm} `) && tm.length >= k.length * 0.7 && (!tot || tm.length > boDau(tot.ten).length))
      tot = m
  }
  return tot
}

/** Đồ đang có trong Kho (còn hạn) kèm lượng dễ đo, hạn gần trước, tối đa 20: "Trứng gà: 4 quả (200 g)". */
export function khoDangCoChu(lo: readonly LoKho[], monAn: readonly MonAn[], ngay: Ngay): string[] {
  const theoId = new Map(monAn.map((m) => [m.id, m]))
  return [
    ...new Set(
      [...lo]
        .filter((l) => l.soLuong > 0 && soNgayGiua(ngay, l.hanDung) >= 0)
        .sort((a, b) => a.hanDung.localeCompare(b.hanDung))
        .map((l) => l.monId),
    ),
  ]
    .filter((id) => theoId.has(id))
    .map((id) => `${theoId.get(id)!.ten}: ${dinhLuong(luongDangCo(lo, id, ngay), theoId.get(id))}`)
    .slice(0, 20)
}

/** Câu nói về hôm nay ("trưa nay", "hôm nay"): thôi lên kế hoạch ngày mai. */
export const noiHomNay = (cau: string) => / (nay|hom nay) /.test(` ${boDau(cau)} `)

/** Câu hỏi cho ngày mai ("mai ăn gì", "trưa mai", "ngày mai"). */
export function hoiNgayMai(cau: string): boolean {
  return / (ngay mai|mai an|trua mai|toi mai|sang mai|chieu mai|mai minh|mai toi|mai muon) /.test(` ${boDau(cau)} `)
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
/** Thẻ câu hỏi do app tự đặt (bản giả lập, hoặc khi AI quên hỏi lúc bắt buộc). */
export function traLoiHoiTruoc(b: BoiCanh, cau = ''): TraLoiTroLy {
  return {
    loiNhan: 'Cho mình hỏi nhanh vài câu để lên đúng ý nhé.',
    cauHoi: cauHoiMau(b, cau),
    hoiLai: [],
    loiKhuyen: [],
    thucDon: [],
    boLoc: null,
    tuChoi: null,
  }
}

/** Bắt buộc hỏi trước mà AI không trả cau_hoi (và không từ chối): dùng thẻ câu hỏi của app. */
export function damBaoHoiTruoc(r: TraLoiTroLy, b: BoiCanh): TraLoiTroLy {
  return b.hoiTruoc && !r.cauHoi.length && !r.tuChoi ? traLoiHoiTruoc(b) : r
}

export function troLyGia(b: BoiCanh, chonChoBua: (bua: Bua) => UngVien[]): TraLoiTroLy {
  if (b.hoiTruoc) return traLoiHoiTruoc(b)
  const daChon = new Set<string>()
  const thucDon: MonTrongThucDon[] = []
  const conLaiChinh = b.buaConLai.filter((x) => x !== 'phu')
  const buaLen = b.caNgay
    ? [...new Set([...b.buaDuocHoi, ...conLaiChinh])]
    : b.buaDuocHoi.length
      ? b.buaDuocHoi
      : conLaiChinh
  for (const bua of buaLen) {
    const u = chonChoBua(bua).find((x) => !daChon.has(x.id))
    if (!u) continue
    daChon.add(u.id)
    thucDon.push({
      bua,
      ungVien: u,
      lyDo: u.dungDoSapHet
        ? 'Dùng đồ sắp hết hạn trong Kho'
        : u.cach === 'tu_nau' && u.thieu === 0
          ? 'Nấu được bằng đồ trong Kho'
          : 'Hợp phần dinh dưỡng còn thiếu',
    })
  }
  return {
    loiNhan: thucDon.length
      ? `Còn khoảng ${b.conLai.kcal} kcal cho hôm nay. Thực đơn gợi ý cho các bữa còn lại:`
      : 'Hôm nay các bữa chính đã ghi xong.',
    cauHoi: [],
    hoiLai: ['Trưa muốn ăn ngoài', 'Tối nấu ở nhà', 'Nhiều đạm hơn'],
    loiKhuyen: [],
    thucDon,
    boLoc: null,
    tuChoi: null,
  }
}

/** Gộp lựa chọn thành tin nhắn gửi AI. Câu chưa chọn ghi "chưa chọn". */
export function cauTraLoi(cauHoi: readonly CauHoi[], chon: readonly (readonly string[])[]): string {
  const dong = cauHoi.map((c, i) => `- ${c.hoi} ${chon[i]?.length ? chon[i].join(', ') : 'chưa chọn'}`)
  return [DAU_TRA_LOI, ...dong].join('\n')
}

/**
 * Câu hỏi trắc nghiệm app tự đặt (hiện ngay, không chờ AI): cách ăn, bữa đã qua giờ mà chưa ghi,
 * muốn ăn thế nào, có tập không, món không ăn được. Bỏ câu người dùng đã nói trong câu gốc.
 */
export function cauHoiMau(b: BoiCanh, cau = ''): CauHoi[] {
  const k = ` ${boDau(cau).replace(/[^a-z0-9]+/g, ' ')} `
  const tenBuaHoi: Record<Bua, string> = { sang: 'Bữa sáng', trua: 'Bữa trưa', toi: 'Bữa tối', phu: 'Bữa phụ' }
  const quaGio = b.buaChuaGhi.filter((x) => !b.buaConLai.includes(x) && !b.buaDuocHoi.includes(x))
  const daNoiCachAn = / (an ngoai|tu nau|nau o nha|nau an|o nha) /.test(k)
  const daNoiKieu = / (nhieu dam|protein|nhe|it calo|it kcal|no lau|giam can) /.test(k)
  return [
    ...(daNoiCachAn
      ? []
      : [{ hoi: 'Bạn muốn tự nấu hay ăn ngoài?', luaChon: ['Tự nấu', 'Ăn ngoài', 'Bữa nấu, bữa ăn ngoài'], nhieu: false }]),
    ...(quaGio.length
      ? [{ hoi: 'Hôm nay bạn đã ăn bữa nào mà chưa ghi?', luaChon: [...quaGio.map((x) => tenBuaHoi[x]), 'Chưa ăn bữa nào'], nhieu: true }]
      : []),
    ...(daNoiKieu ? [] : [{ hoi: 'Hôm nay muốn ăn thế nào?', luaChon: ['No lâu', 'Nhẹ bụng', 'Nhiều đạm'], nhieu: true }]),
    { hoi: 'Hôm nay bạn có tập không?', luaChon: ['Có', 'Không'], nhieu: false },
    { hoi: 'Có món gì bạn không ăn được?', luaChon: ['Không có', 'Hải sản', 'Bò', 'Hành'], nhieu: true },
  ].slice(0, 5)
}

/** Ứng viên cho một bữa (dùng cho bản giả lập): món tự nấu đủ đồ trong Kho trước, rồi theo Meal Picker. */
export function ungVienChoBua(v: DauVaoBoiCanh, bua: Bua): UngVien[] {
  const tenMon = new Map(v.monAn.map((m) => [m.id, m.ten]))
  const duDo = chonMon({ ...v, bua, nauTuKho: true }).filter((g) => g.kieu === 'tu_nau' && g.trangThai.thieu.length === 0)
  const ds = [...duDo.slice(0, MON_TU_KHO_MOI_BUA), ...chonMon({ ...v, bua, cachAn: 'tat_ca' }).slice(0, 12)]
  const ids = new Set<string>()
  return ds.map((g) => thanhUngVien(g, tenMon)).filter((u) => !ids.has(u.id) && ids.add(u.id))
}

/** Tổng kcal, protein của thực đơn, lấy từ bảng món. */
export function tongThucDon(ds: readonly MonTrongThucDon[]): { kcal: number; proteinG: number } {
  return ds.reduce((a, m) => ({ kcal: a.kcal + m.ungVien.kcal, proteinG: a.proteinG + m.ungVien.proteinG }), {
    kcal: 0,
    proteinG: 0,
  })
}

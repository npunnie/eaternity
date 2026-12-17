// Meal Picker: chấm điểm và xếp món cho màn Gợi ý món.
// Món ăn ngoài chấm theo bù protein và vừa kcal của bữa; món tự nấu cộng thêm phần dùng đồ sắp hết hạn.
// Chỉ nhận dữ liệu và trả kết quả, không gọi Supabase hay AI.

import type { Bua, CongThuc, DangMon, DinhDuong, LoKho, MonAn, Ngay } from '../types'
import type { CachAn } from './goiYMon'
import { trangThaiCongThuc, type TrangThaiCongThuc } from './kho'

export type { CachAn }

/**
 * Trọng số (bản v2-2 trong demo), chốt 9/12 theo đề xuất ở Việc 8 của C; test ở mealPicker.test.ts.
 * Đổi số ở đây, không đổi trong hàm.
 */
export const trongSo = {
  buProtein: 0.35,
  vuaKcal: 0.25,
  doSapHetHan: 0.4,
  truMoiNguyenLieuThieu: 0.25,
  /** Món nặng hơn phần kcal còn lại của ngày quá 150 kcal. */
  truQuaNang: 0.5,
  quaNangDu: 150,
  /** Đồ uống ở bữa chính (không phải bữa phụ). */
  truDoUongBuaChinh: 0.4,
} as const

/** Phần năng lượng mỗi bữa trong ngày (tổng 1), chốt 9/12 cùng trọng số. */
export const tyLeBua: Record<Bua, number> = { sang: 0.25, trua: 0.35, toi: 0.3, phu: 0.1 }

/** Bữa ít nhất bao nhiêu kcal khi tính "vừa kcal", để bữa cuối ngày không về 0. */
const kcalBuaToiThieu = 120

export type MucTieuBua = { kcal: number; proteinG: number }

/**
 * Mục tiêu cho bữa đang chọn: phần của bữa theo tỷ lệ, không quá phần kcal còn lại trong ngày.
 * Protein: nếu còn thiếu thì nhắm phần thiếu (tối đa 1,3 lần phần của bữa).
 */
export function mucTieuBua(mucTieuNgay: DinhDuong, daAn: DinhDuong, bua: Bua): MucTieuBua {
  const conKcal = Math.max(mucTieuNgay.kcal - daAn.kcal, 0)
  const conP = Math.max(mucTieuNgay.proteinG - daAn.proteinG, 0)
  const pBua = mucTieuNgay.proteinG * tyLeBua[bua]
  return {
    kcal: Math.max(Math.min(Math.round(mucTieuNgay.kcal * tyLeBua[bua]), conKcal), kcalBuaToiThieu),
    proteinG: Math.round(conP > 0 ? Math.min(conP, pBua * 1.3) : pBua),
  }
}

/** Điểm dinh dưỡng chung cho mọi món: bù protein + vừa kcal của bữa. */
export function diemDinhDuong(m: DinhDuong, muc: MucTieuBua): number {
  const buP = Math.min(m.proteinG / Math.max(muc.proteinG, 1), 1)
  const vuaK = Math.max(0, 1 - Math.abs(m.kcal - muc.kcal) / muc.kcal)
  return trongSo.buProtein * buP + trongSo.vuaKcal * vuaK
}

export type LocDinhDuong = 'dam' | 'itkcal' | 'itbeo'
/** Tiêu chí sắp xếp. Danh sách rỗng = Hợp nhất (theo điểm). */
export type TieuChiSapXep = 'dam' | 'kcal' | 'beo'

export type DauVaoChonMon = {
  monAn: readonly MonAn[]
  congThuc: readonly CongThuc[]
  lo: readonly LoKho[]
  coSan: ReadonlySet<string>
  ngay: Ngay
  bua: Bua
  mucTieuNgay: DinhDuong
  daAn: DinhDuong
  cachAn?: CachAn
  /** Bật "Nấu từ Kho": chỉ công thức (có trừ Kho), món đủ đồ xếp trước. */
  nauTuKho?: boolean
  /** Rỗng = tất cả; nhiều dạng = món thuộc một trong các dạng. */
  dangMon?: readonly DangMon[]
  /** Rỗng = tất cả; nhiều tiêu chí = món phải đạt hết. */
  dinhDuong?: readonly LocDinhDuong[]
  /** Theo thứ tự ưu tiên; rỗng = Hợp nhất. */
  sapXep?: readonly TieuChiSapXep[]
}

export type GoiY =
  /** Món trong bảng món: ăn ngoài, hoặc món tự nấu đơn giản chưa có công thức. */
  | { kieu: 'mon'; mon: MonAn; diem: number; dd: DinhDuong }
  | { kieu: 'tu_nau'; congThuc: CongThuc; trangThai: TrangThaiCongThuc; diem: number; dd: DinhDuong }

const laDoUong = (m: MonAn) => m.dangMon === 'uong' || m.nhan.includes('do_uong')

/** Lọc theo dinh dưỡng: nhiều đạm ≥ 20 g, ít kcal ≤ 400, ít béo ≤ 10 g (1 phần). */
function datTieuChi(d: DinhDuong, loc: LocDinhDuong): boolean {
  if (loc === 'dam') return d.proteinG >= 20
  if (loc === 'itkcal') return d.kcal <= 400
  if (loc === 'itbeo') return d.fatG <= 10
  return true
}

/**
 * Xếp món cho Gợi ý món.
 * - Ăn ngoài: món trong bảng món có khu_vuc = an_ngoai.
 * - Tự nấu: món trong bảng món có khu_vuc = tu_nau, và các công thức (có kiểm Kho).
 * - Nấu từ Kho: chỉ công thức.
 */
export function chonMon(v: DauVaoChonMon): GoiY[] {
  const cachAn = v.cachAn ?? 'tat_ca'
  const muc = mucTieuBua(v.mucTieuNgay, v.daAn, v.bua)
  const conKcal = Math.max(v.mucTieuNgay.kcal - v.daAn.kcal, 0)
  const tru = (d: DinhDuong, doUong: boolean) =>
    (d.kcal > conKcal + trongSo.quaNangDu ? trongSo.truQuaNang : 0) +
    (doUong && v.bua !== 'phu' ? trongSo.truDoUongBuaChinh : 0)

  // Món có công thức chỉ hiện một lần, ở dạng công thức (để kiểm Kho).
  const monTheoId = new Map(v.monAn.map((m) => [m.id, m]))
  const coCongThuc = new Set(v.congThuc.map((c) => c.monId).filter((id) => id !== null))
  const dangMonKhop = (d: DangMon | null | undefined) => !v.dangMon?.length || (d != null && v.dangMon.includes(d))

  const ds: GoiY[] = []
  if (!v.nauTuKho) {
    for (const mon of v.monAn) {
      if (mon.loai !== 'mon_an' || coCongThuc.has(mon.id)) continue
      if (cachAn !== 'tat_ca' && mon.khuVuc !== cachAn) continue
      if (!dangMonKhop(mon.dangMon)) continue
      ds.push({ kieu: 'mon', mon, dd: mon, diem: diemDinhDuong(mon, muc) - tru(mon, laDoUong(mon)) })
    }
  }
  if (v.nauTuKho || cachAn !== 'an_ngoai') {
    // Dạng món của công thức lấy từ món nó gắn (recipes.food_id); chưa gắn thì coi là "com".
    for (const ct of v.congThuc) {
      if (!dangMonKhop((ct.monId && monTheoId.get(ct.monId)?.dangMon) || 'com')) continue
      const tt = trangThaiCongThuc(ct, v.lo, v.coSan, v.ngay)
      const diem =
        diemDinhDuong(ct, muc) +
        trongSo.doSapHetHan * tt.cuuDo -
        trongSo.truMoiNguyenLieuThieu * tt.thieu.length -
        tru(ct, false)
      ds.push({ kieu: 'tu_nau', congThuc: ct, trangThai: tt, dd: ct, diem })
    }
  }

  const loc = v.dinhDuong ?? []
  const sapXep = v.sapXep ?? []
  const theo = (a: DinhDuong, b: DinhDuong) => {
    for (const k of sapXep) {
      const c = k === 'dam' ? b.proteinG - a.proteinG : k === 'kcal' ? a.kcal - b.kcal : a.fatG - b.fatG
      if (c) return c
    }
    return 0
  }
  const soThieu = (g: GoiY) => (g.kieu === 'tu_nau' ? g.trangThai.thieu.length : 0)
  // Nấu từ Kho (nút "Nấu gì với đồ này?"): món dùng đồ sắp hết hạn lên đầu.
  const dungDoGap = (g: GoiY) => (g.kieu === 'tu_nau' && g.trangThai.cuuDo > 0 ? 1 : 0)
  return ds
    .filter((g) => loc.every((l) => datTieuChi(g.dd, l)))
    .sort(
      (a, b) =>
        theo(a.dd, b.dd) ||
        (v.nauTuKho ? dungDoGap(b) - dungDoGap(a) || soThieu(a) - soThieu(b) : 0) ||
        b.diem - a.diem,
    )
}

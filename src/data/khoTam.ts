// Bản lớp dữ liệu tạm: lưu trên trình duyệt (localStorage), món lấy từ monMau.ts.
// Dùng cho tới khi B xong Supabase. Xóa dữ liệu trình duyệt là mất, giống đăng nhập ẩn danh.

import { docHoSoTuChuoi, KHOA_HO_SO } from '../lib/hoSo'
import { congNgay } from '../lib/nhatKy'
import type { CongThuc, HoSo, LoKho, MonAn, MucThucDon, NhatKyCoMon, NhatKyMon, NuocUong } from '../types'
import { congThucMau } from './congThucMau'
import type { Kho } from './kho'
import { monMau } from './monMau'
import { boDau, ngayCua } from './ngay'

/** Phần localStorage mà kho cần; test truyền vào bản giả trong bộ nhớ. */
export type NoiLuu = Pick<Storage, 'getItem' | 'setItem'>

const KHOA = {
  hoSo: KHOA_HO_SO, // giữ khóa cũ để hồ sơ đã lưu ở màn hình Hồ sơ không bị mất
  monUocTinh: 'eaternity.monUocTinh',
  nhatKy: 'eaternity.nhatKy',
  nuoc: 'eaternity.nuoc',
  lo: 'eaternity.khoLo',
  thucDon: 'eaternity.thucDon',
} as const

type Tuy = {
  noiLuu: NoiLuu
  mon?: MonAn[]
  congThuc?: CongThuc[]
  /** Lô mẫu cho lần mở đầu tiên (chưa có khóa Kho). Test truyền [] để Kho trống. */
  loMau?: (homNay: string) => Omit<LoKho, 'id'>[]
  taoId?: () => string
  bayGio?: () => Date
}

/** Kho mẫu lần đầu mở app: vài món sắp hết hạn để thấy gợi ý "Nấu từ Kho". Dữ liệu giả. */
export const loMauMacDinh = (h: string): Omit<LoKho, 'id'>[] => [
  { monId: 'nl-trung', soLuong: 4, ngayNhap: congNgay(h, -10), hanDung: congNgay(h, 1), nguonNhap: 'tay' },
  { monId: 'nl-ca-chua', soLuong: 3, ngayNhap: congNgay(h, -4), hanDung: h, nguonNhap: 'tay' },
  { monId: 'nl-mi-goi', soLuong: 2, ngayNhap: congNgay(h, -20), hanDung: congNgay(h, 160), nguonNhap: 'tay' },
  { monId: 'nl-rau-muong', soLuong: 1, ngayNhap: congNgay(h, -1), hanDung: congNgay(h, 1), nguonNhap: 'tay' },
]

export function taoKhoTam({
  noiLuu,
  mon = monMau,
  congThuc = congThucMau,
  loMau = loMauMacDinh,
  taoId = () => crypto.randomUUID(),
  bayGio = () => new Date(),
}: Tuy): Kho {
  function doc<T>(khoa: string): T[] {
    try {
      const raw = noiLuu.getItem(khoa)
      const v: unknown = raw ? JSON.parse(raw) : []
      return Array.isArray(v) ? (v as T[]) : []
    } catch {
      return [] // dữ liệu hỏng thì bắt đầu lại, không làm sập app
    }
  }
  const ghi = (khoa: string, v: unknown) => noiLuu.setItem(khoa, JSON.stringify(v))
  const tatCaMon = () => [...mon, ...doc<MonAn>(KHOA.monUocTinh)]
  const docLo = (): LoKho[] => {
    if (noiLuu.getItem(KHOA.lo) === null) {
      const mau = loMau(ngayCua(bayGio())).map((l) => ({ ...l, id: taoId() }))
      ghi(KHOA.lo, mau)
      return mau
    }
    return doc<LoKho>(KHOA.lo)
  }

  return {
    async docHoSo() {
      return docHoSoTuChuoi(noiLuu.getItem(KHOA.hoSo))
    },
    async luuHoSo(hoSo: HoSo) {
      ghi(KHOA.hoSo, hoSo)
    },

    async danhSachMon() {
      return tatCaMon()
    },
    async timMon(tuKhoa) {
      const k = boDau(tuKhoa)
      if (!k) return tatCaMon()
      return tatCaMon().filter((m) => boDau(m.ten).includes(k))
    },
    async luuMonUocTinh(m) {
      const ds = doc<MonAn>(KHOA.monUocTinh)
      // Cùng tên, cùng kcal đã lưu thì dùng lại (giống khoSupabase).
      const cu = ds.find((x) => x.ten === m.ten && x.loai === m.loai && x.kcal === m.kcal)
      if (cu) return cu
      const moi: MonAn = { ...m, id: taoId(), laUocTinh: true }
      ghi(KHOA.monUocTinh, [...ds, moi])
      return moi
    },

    async nhatKyTheoNgay(ngay) {
      const theoId = new Map(tatCaMon().map((m) => [m.id, m]))
      return doc<NhatKyMon>(KHOA.nhatKy)
        .filter((d) => d.ngay === ngay)
        .flatMap((d): NhatKyCoMon[] => {
          const m = theoId.get(d.monId)
          return m ? [{ ...d, mon: m }] : [] // món đã bị xóa khỏi bảng thì bỏ qua dòng đó
        })
    },
    async themNhatKy(dong) {
      if (!(dong.soKhauPhan > 0)) throw new Error('Số khẩu phần phải lớn hơn 0')
      if (!tatCaMon().some((m) => m.id === dong.monId)) throw new Error('Không tìm thấy món')
      const moi: NhatKyMon = { ...dong, id: taoId(), taoLuc: bayGio().toISOString() }
      ghi(KHOA.nhatKy, [...doc<NhatKyMon>(KHOA.nhatKy), moi])
      return moi
    },
    async xoaNhatKy(id) {
      ghi(KHOA.nhatKy, doc<NhatKyMon>(KHOA.nhatKy).filter((d) => d.id !== id))
    },

    async nuocTheoNgay(ngay) {
      return doc<NuocUong>(KHOA.nuoc).filter((n) => ngayCua(new Date(n.thoiDiem)) === ngay)
    },
    async themNuoc(ml) {
      if (!(ml > 0 && ml <= 2000)) throw new Error('Lượng nước từ 1 đến 2.000 ml mỗi lần')
      const moi: NuocUong = { id: taoId(), thoiDiem: bayGio().toISOString(), ml }
      ghi(KHOA.nuoc, [...doc<NuocUong>(KHOA.nuoc), moi])
      return moi
    },
    async xoaNuoc(id) {
      ghi(KHOA.nuoc, doc<NuocUong>(KHOA.nuoc).filter((n) => n.id !== id))
    },

    async danhSachCongThuc() {
      return congThuc
    },

    async danhSachLo() {
      return docLo()
    },
    async themLo(lo) {
      if (!(lo.soLuong > 0)) throw new Error('Số lượng phải lớn hơn 0')
      if (!tatCaMon().some((m) => m.id === lo.monId && m.loai === 'nguyen_lieu')) throw new Error('Không tìm thấy nguyên liệu')
      const moi: LoKho = { ...lo, id: taoId() }
      ghi(KHOA.lo, [...docLo(), moi])
      return moi
    },
    async suaLo(id, doi) {
      ghi(
        KHOA.lo,
        docLo()
          .map((l) => (l.id === id ? { ...l, ...doi } : l))
          .filter((l) => l.soLuong > 0),
      )
    },
    async xoaLo(id) {
      ghi(KHOA.lo, docLo().filter((l) => l.id !== id))
    },

    async thucDon() {
      return doc<MucThucDon>(KHOA.thucDon)
    },
    async themThucDon(muc) {
      if (!muc.congThucId === !muc.monId) throw new Error('Thực đơn cần đúng một trong hai: công thức hoặc món ăn ngoài')
      const moi: MucThucDon = { ...muc, id: taoId() }
      ghi(KHOA.thucDon, [...doc<MucThucDon>(KHOA.thucDon), moi])
      return moi
    },
    async xoaThucDon(id) {
      ghi(KHOA.thucDon, doc<MucThucDon>(KHOA.thucDon).filter((m) => m.id !== id))
    },
  }
}

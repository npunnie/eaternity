// Lớp dữ liệu dùng Supabase: làm đúng interface `Kho`, đổi tên cột snake_case sang camelCase.
// Mọi bảng đều bật RLS, nên mọi thao tác đều đảm bảo đã có phiên đăng nhập (kể cả ẩn danh).

import type { SupabaseClient } from '@supabase/supabase-js'
import type {
  Bua,
  CachNhap,
  CheDoAn,
  CongThuc,
  DangMon,
  GioiTinh,
  HoSo,
  KhuVuc,
  LoaiMon,
  LoKho,
  MonAn,
  MucThucDon,
  MucTieu,
  MucVanDong,
  NguonNhapKho,
  NhanMon,
  NhatKyCoMon,
  NhatKyMon,
  NhomMon,
  NuocUong,
} from '../types'
import type { Kho } from './kho'
import { boDau } from './ngay'

type HoSoDong = {
  user_id: string
  gioi_tinh: GioiTinh
  tuoi: number
  chieu_cao_cm: number
  can_nang_kg: number
  muc_van_dong: MucVanDong
  muc_tieu: MucTieu
  che_do_an: CheDoAn
  kcal_tu_chon: number | null
}

type MonAnDong = {
  id: string
  ten_mon: string
  loai: LoaiMon
  khau_phan: string
  khau_phan_g: number | null
  kcal: number
  protein_g: number
  carb_g: number
  fat_g: number
  khu_vuc: KhuVuc | null
  nguyen_lieu: string[] | null
  nhan: NhanMon[] | null
  nguon: string | null
  dang_mon: DangMon | null
  nhom: NhomMon | null
  so_ngay_bao_quan: number | null
  la_uoc_tinh?: boolean
}

type NhatKyDong = {
  id: string
  ngay: string
  bua: Bua
  mon_id: string
  so_khau_phan: number
  cach_nhap: CachNhap
  tao_luc: string
}

type NuocDong = {
  id: string
  thoi_diem: string
  ml: number
}

type LoKhoDong = {
  id: string
  mon_id: string
  so_luong: number
  ngay_nhap: string
  han_dung: string
  nguon_nhap: NguonNhapKho
}

type CongThucDong = {
  id: string
  food_id: string | null
  ten: string
  kcal: number
  protein_g: number
  carb_g: number
  fat_g: number
  loai_dam: string
  so_phut: number
  cac_buoc: string[] | null
  nguon: 'nhom' | 'ai'
}

type NguyenLieuCongThucDong = {
  recipe_id: string
  mon_id: string
  luong: number
}

type MucThucDonDong = {
  id: string
  ngay: string
  bua: Bua
  recipe_id: string | null
  food_id: string | null
}

const COT_PROFILES =
  'user_id, gioi_tinh, tuoi, chieu_cao_cm, can_nang_kg, muc_van_dong, muc_tieu, che_do_an, kcal_tu_chon'
const COT_FOODS_CHUNG =
  'id, ten_mon, loai, khau_phan, khau_phan_g, kcal, protein_g, carb_g, fat_g, khu_vuc, nguyen_lieu, nhan, nguon, dang_mon, nhom, so_ngay_bao_quan'
const COT_USER_FOODS = `${COT_FOODS_CHUNG}, la_uoc_tinh`
const COT_MEAL_LOGS = 'id, ngay, bua, mon_id, so_khau_phan, cach_nhap, tao_luc'
const COT_WATER_LOGS = 'id, thoi_diem, ml'
const COT_KHO_LO = 'id, mon_id, so_luong, ngay_nhap, han_dung, nguon_nhap'
const COT_RECIPES = 'id, food_id, ten, kcal, protein_g, carb_g, fat_g, loai_dam, so_phut, cac_buoc, nguon'
const COT_RECIPE_INGREDIENTS = 'recipe_id, mon_id, luong'
const COT_PLAN_ITEMS = 'id, ngay, bua, recipe_id, food_id'

function sangHoSo(d: HoSoDong): HoSo {
  return {
    gioiTinh: d.gioi_tinh,
    tuoi: Number(d.tuoi),
    chieuCaoCm: Number(d.chieu_cao_cm),
    canNangKg: Number(d.can_nang_kg),
    mucVanDong: d.muc_van_dong,
    mucTieu: d.muc_tieu,
    cheDoAn: d.che_do_an,
    kcalTuChon: d.kcal_tu_chon == null ? null : Number(d.kcal_tu_chon),
  }
}

function sangMonAn(d: MonAnDong, macDinhUocTinh: boolean): MonAn {
  return {
    id: d.id,
    ten: d.ten_mon,
    loai: d.loai,
    khauPhan: d.khau_phan,
    khauPhanG: d.khau_phan_g == null ? null : Number(d.khau_phan_g),
    kcal: Number(d.kcal),
    proteinG: Number(d.protein_g),
    carbG: Number(d.carb_g),
    fatG: Number(d.fat_g),
    khuVuc: d.khu_vuc ?? (d.loai === 'nguyen_lieu' ? 'tu_nau' : 'an_ngoai'),
    nguyenLieu: Array.isArray(d.nguyen_lieu) ? d.nguyen_lieu : [],
    nhan: Array.isArray(d.nhan) ? d.nhan : [],
    nguon: d.nguon ?? '',
    laUocTinh: typeof d.la_uoc_tinh === 'boolean' ? d.la_uoc_tinh : macDinhUocTinh,
    dangMon: d.dang_mon ?? null,
    nhom: d.nhom ?? null,
    soNgayBaoQuan: d.so_ngay_bao_quan == null ? null : Number(d.so_ngay_bao_quan),
  }
}

function sangNhatKy(d: NhatKyDong): NhatKyMon {
  return {
    id: d.id,
    ngay: d.ngay,
    bua: d.bua,
    monId: d.mon_id,
    soKhauPhan: Number(d.so_khau_phan),
    cachNhap: d.cach_nhap,
    taoLuc: d.tao_luc,
  }
}

function sangNuoc(d: NuocDong): NuocUong {
  return {
    id: d.id,
    thoiDiem: d.thoi_diem,
    ml: Number(d.ml),
  }
}

function sangLoKho(d: LoKhoDong): LoKho {
  return {
    id: d.id,
    monId: d.mon_id,
    soLuong: Number(d.so_luong),
    ngayNhap: d.ngay_nhap,
    hanDung: d.han_dung,
    nguonNhap: d.nguon_nhap,
  }
}

function sangMucThucDon(d: MucThucDonDong): MucThucDon {
  return {
    id: d.id,
    ngay: d.ngay,
    bua: d.bua,
    congThucId: d.recipe_id ?? null,
    monId: d.food_id ?? null,
  }
}

function sangCongThuc(
  r: CongThucDong,
  nlTheoCongThuc: Map<string, { monId: string; luong: number }[]>,
): CongThuc {
  return {
    id: r.id,
    ten: r.ten,
    monId: r.food_id ?? null,
    kcal: Number(r.kcal),
    proteinG: Number(r.protein_g),
    carbG: Number(r.carb_g),
    fatG: Number(r.fat_g),
    loaiDam: r.loai_dam,
    soPhut: Number(r.so_phut),
    cacBuoc: Array.isArray(r.cac_buoc) ? r.cac_buoc : [],
    nguon: r.nguon,
    nguyenLieu: nlTheoCongThuc.get(r.id) ?? [],
  }
}

/** Tạo lớp dữ liệu `Kho` đọc/ghi trực tiếp trên Supabase cho một `SupabaseClient`. */
export function taoKhoSupabase(client: SupabaseClient): Kho {
  let dangDangNhap: Promise<string> | null = null

  async function damBaoDangNhap(): Promise<string> {
    const {
      data: { session },
      error,
    } = await client.auth.getSession()
    if (error) throw error
    if (session?.user.id) return session.user.id

    if (!dangDangNhap) {
      dangDangNhap = client.auth
        .signInAnonymously()
        .then(({ data, error: signInError }) => {
          if (signInError) throw signInError
          if (!data.user?.id) throw new Error('Không thể tạo phiên đăng nhập ẩn danh')
          return data.user.id
        })
        .finally(() => {
          dangDangNhap = null
        })
    }

    return await dangDangNhap
  }

  async function taiDanhSachMon(): Promise<MonAn[]> {
    const [foodsRes, userFoodsRes] = await Promise.all([
      client.from('foods').select(COT_FOODS_CHUNG).order('ten_mon', { ascending: true }),
      client.from('user_foods').select(COT_USER_FOODS).order('created_at', { ascending: true }),
    ])
    if (foodsRes.error) throw foodsRes.error
    if (userFoodsRes.error) throw userFoodsRes.error

    const dsChung = ((foodsRes.data ?? []) as MonAnDong[]).map((d) => sangMonAn(d, false))
    const dsRieng = ((userFoodsRes.data ?? []) as MonAnDong[]).map((d) => sangMonAn(d, true))
    return [...dsChung, ...dsRieng]
  }

  return {
    async docHoSo() {
      const userId = await damBaoDangNhap()
      const { data, error } = await client
        .from('profiles')
        .select(COT_PROFILES)
        .eq('user_id', userId)
        .maybeSingle()
      if (error) throw error
      return data ? sangHoSo(data as HoSoDong) : null
    },

    async luuHoSo(hoSo) {
      const userId = await damBaoDangNhap()
      const { error } = await client.from('profiles').upsert(
        {
          user_id: userId,
          gioi_tinh: hoSo.gioiTinh,
          tuoi: hoSo.tuoi,
          chieu_cao_cm: hoSo.chieuCaoCm,
          can_nang_kg: hoSo.canNangKg,
          muc_van_dong: hoSo.mucVanDong,
          muc_tieu: hoSo.mucTieu,
          che_do_an: hoSo.cheDoAn,
          kcal_tu_chon: hoSo.kcalTuChon ?? null,
        },
        { onConflict: 'user_id' },
      )
      if (error) throw error
    },

    async danhSachMon() {
      await damBaoDangNhap()
      return taiDanhSachMon()
    },

    async timMon(tuKhoa) {
      await damBaoDangNhap()
      const ds = await taiDanhSachMon()
      const k = boDau(tuKhoa)
      if (!k) return ds
      return ds.filter((m) => boDau(m.ten).includes(k))
    },

    async luuMonUocTinh(mon) {
      const userId = await damBaoDangNhap()
      // Bấm lại sau lỗi hoặc bấm 2 lần: món cùng tên, cùng kcal đã lưu thì dùng lại, không tạo món trùng.
      const { data: cu, error: loiCu } = await client
        .from('user_foods')
        .select(COT_USER_FOODS)
        .eq('user_id', userId)
        .eq('ten_mon', mon.ten)
        .eq('loai', mon.loai)
        .eq('kcal', mon.kcal)
        .limit(1)
        .maybeSingle()
      if (loiCu) throw loiCu
      if (cu) return sangMonAn(cu as MonAnDong, true)
      const { data, error } = await client
        .from('user_foods')
        .insert({
          user_id: userId,
          ten_mon: mon.ten,
          loai: mon.loai,
          khau_phan: mon.khauPhan,
          khau_phan_g: mon.khauPhanG,
          kcal: mon.kcal,
          protein_g: mon.proteinG,
          carb_g: mon.carbG,
          fat_g: mon.fatG,
          khu_vuc: mon.khuVuc,
          nguyen_lieu: mon.nguyenLieu,
          nhan: mon.nhan,
          nguon: mon.nguon,
          dang_mon: mon.dangMon ?? null,
          nhom: mon.nhom ?? null,
          so_ngay_bao_quan: mon.soNgayBaoQuan ?? null,
          la_uoc_tinh: true,
        })
        .select(COT_USER_FOODS)
        .single()
      if (error) throw error
      return sangMonAn(data as MonAnDong, true)
    },

    async nhatKyTheoNgay(ngay) {
      await damBaoDangNhap()
      const [logsRes, dsMon] = await Promise.all([
        client.from('meal_logs').select(COT_MEAL_LOGS).eq('ngay', ngay).order('tao_luc', { ascending: true }),
        taiDanhSachMon(),
      ])
      if (logsRes.error) throw logsRes.error

      const theoId = new Map(dsMon.map((m) => [m.id, m]))
      return ((logsRes.data ?? []) as NhatKyDong[]).flatMap((d): NhatKyCoMon[] => {
        const m = theoId.get(d.mon_id)
        return m ? [{ ...sangNhatKy(d), mon: m }] : []
      })
    },

    async themNhatKy(dong) {
      if (!(dong.soKhauPhan > 0)) throw new Error('Số khẩu phần phải lớn hơn 0')
      const userId = await damBaoDangNhap()
      const { data, error } = await client
        .from('meal_logs')
        .insert({
          user_id: userId,
          ngay: dong.ngay,
          bua: dong.bua,
          mon_id: dong.monId,
          so_khau_phan: dong.soKhauPhan,
          cach_nhap: dong.cachNhap,
        })
        .select(COT_MEAL_LOGS)
        .single()
      if (error) throw error
      return sangNhatKy(data as NhatKyDong)
    },

    async xoaNhatKy(id) {
      await damBaoDangNhap()
      const { error } = await client.from('meal_logs').delete().eq('id', id)
      if (error) throw error
    },

    async nuocTheoNgay(ngay) {
      await damBaoDangNhap()
      const [nam, thang, ng] = ngay.split('-').map(Number)
      const batDau = new Date(nam, thang - 1, ng, 0, 0, 0, 0).toISOString()
      const ketThuc = new Date(nam, thang - 1, ng + 1, 0, 0, 0, 0).toISOString()

      const { data, error } = await client
        .from('water_logs')
        .select(COT_WATER_LOGS)
        .gte('thoi_diem', batDau)
        .lt('thoi_diem', ketThuc)
        .order('thoi_diem', { ascending: true })
      if (error) throw error
      return ((data ?? []) as NuocDong[]).map(sangNuoc)
    },

    async themNuoc(ml) {
      if (!(ml > 0 && ml <= 2000)) throw new Error('Lượng nước từ 1 đến 2.000 ml mỗi lần')
      const userId = await damBaoDangNhap()
      const { data, error } = await client
        .from('water_logs')
        .insert({
          user_id: userId,
          ml,
        })
        .select(COT_WATER_LOGS)
        .single()
      if (error) throw error
      return sangNuoc(data as NuocDong)
    },

    async xoaNuoc(id) {
      await damBaoDangNhap()
      const { error } = await client.from('water_logs').delete().eq('id', id)
      if (error) throw error
    },

    async danhSachCongThuc() {
      await damBaoDangNhap()
      const [recipesRes, ingRes] = await Promise.all([
        client.from('recipes').select(COT_RECIPES).order('ten', { ascending: true }),
        client.from('recipe_ingredients').select(COT_RECIPE_INGREDIENTS),
      ])
      if (recipesRes.error) throw recipesRes.error
      if (ingRes.error) throw ingRes.error

      const nlTheoCongThuc = new Map<string, { monId: string; luong: number }[]>()
      for (const nl of (ingRes.data ?? []) as NguyenLieuCongThucDong[]) {
        const ds = nlTheoCongThuc.get(nl.recipe_id) ?? []
        ds.push({ monId: nl.mon_id, luong: Number(nl.luong) })
        nlTheoCongThuc.set(nl.recipe_id, ds)
      }

      return ((recipesRes.data ?? []) as CongThucDong[]).map((r) => sangCongThuc(r, nlTheoCongThuc))
    },

    async danhSachLo() {
      await damBaoDangNhap()
      const { data, error } = await client.from('kho_lo').select(COT_KHO_LO).order('han_dung', { ascending: true })
      if (error) throw error
      return ((data ?? []) as LoKhoDong[]).map(sangLoKho)
    },

    async themLo(lo) {
      if (!(lo.soLuong > 0)) throw new Error('Số lượng phải lớn hơn 0')
      const userId = await damBaoDangNhap()
      const { data, error } = await client
        .from('kho_lo')
        .insert({
          user_id: userId,
          mon_id: lo.monId,
          so_luong: lo.soLuong,
          ngay_nhap: lo.ngayNhap,
          han_dung: lo.hanDung,
          nguon_nhap: lo.nguonNhap,
        })
        .select(COT_KHO_LO)
        .single()
      if (error) throw error
      return sangLoKho(data as LoKhoDong)
    },

    async suaLo(id, doi) {
      await damBaoDangNhap()
      if (doi.soLuong !== undefined && doi.soLuong <= 0) {
        const { error } = await client.from('kho_lo').delete().eq('id', id)
        if (error) throw error
        return
      }

      const capNhat: Partial<Pick<LoKhoDong, 'so_luong' | 'han_dung'>> = {}
      if (doi.soLuong !== undefined) capNhat.so_luong = doi.soLuong
      if (doi.hanDung !== undefined) capNhat.han_dung = doi.hanDung
      if (Object.keys(capNhat).length === 0) return

      const { error } = await client.from('kho_lo').update(capNhat).eq('id', id)
      if (error) throw error
    },

    async xoaLo(id) {
      await damBaoDangNhap()
      const { error } = await client.from('kho_lo').delete().eq('id', id)
      if (error) throw error
    },

    async thucDon() {
      await damBaoDangNhap()
      const { data, error } = await client.from('plan_items').select(COT_PLAN_ITEMS).order('ngay', { ascending: true })
      if (error) throw error
      return ((data ?? []) as MucThucDonDong[]).map(sangMucThucDon)
    },

    async themThucDon(muc) {
      if (!muc.congThucId === !muc.monId) {
        throw new Error('Thực đơn cần đúng một trong hai: công thức hoặc món ăn ngoài')
      }
      const userId = await damBaoDangNhap()
      const { data, error } = await client
        .from('plan_items')
        .insert({
          user_id: userId,
          ngay: muc.ngay,
          bua: muc.bua,
          recipe_id: muc.congThucId,
          food_id: muc.monId,
        })
        .select(COT_PLAN_ITEMS)
        .single()
      if (error) throw error
      return sangMucThucDon(data as MucThucDonDong)
    },

    async xoaThucDon(id) {
      await damBaoDangNhap()
      const { error } = await client.from('plan_items').delete().eq('id', id)
      if (error) throw error
    },
  }
}

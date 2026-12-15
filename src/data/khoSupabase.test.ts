import type { SupabaseClient } from '@supabase/supabase-js'
import { describe, expect, it, vi } from 'vitest'
import type { HoSo } from '../types'
import { taoKhoSupabase } from './khoSupabase'

type Hang = Record<string, unknown>
type BangGia = Record<string, Hang[]>

function taoClientGia(duLieuBanDau: Partial<BangGia> = {}, userId = 'user-1') {
  const bang: BangGia = {
    profiles: [],
    foods: [],
    user_foods: [],
    meal_logs: [],
    water_logs: [],
    kho_lo: [],
    recipes: [],
    recipe_ingredients: [],
    plan_items: [],
    ...duLieuBanDau,
  }
  let seq = 0
  let daDangNhap = false

  const getSession = vi.fn(async () => ({
    data: { session: daDangNhap ? { user: { id: userId } } : null },
    error: null,
  }))
  const signInAnonymously = vi.fn(async () => {
    daDangNhap = true
    return { data: { user: { id: userId } }, error: null }
  })

  function taoQuery(tenBang: string) {
    let op: 'select' | 'insert' | 'upsert' | 'update' | 'delete' = 'select'
    let payload: Hang | null = null
    let upsertOnConflict = ''
    const filters: ((r: Hang) => boolean)[] = []
    let orderCol: string | null = null
    let orderAsc = true
    let expectSingle: 'single' | 'maybeSingle' | null = null

    const run = async () => {
      const ds = bang[tenBang] ?? []
      if (op === 'select') {
        let kq = ds.filter((r) => filters.every((f) => f(r)))
        if (orderCol) {
          const col = orderCol
          kq = [...kq].sort((a, b) => {
            const av = String(a[col] ?? '')
            const bv = String(b[col] ?? '')
            return orderAsc ? av.localeCompare(bv) : bv.localeCompare(av)
          })
        }
        if (expectSingle === 'maybeSingle') return { data: kq[0] ?? null, error: null }
        if (expectSingle === 'single') {
          return kq[0] ? { data: kq[0], error: null } : { data: null, error: new Error('Not found') }
        }
        return { data: kq, error: null }
      }

      if (op === 'insert') {
        const moi: Hang = {
          id: `uuid-${++seq}`,
          tao_luc: '2026-12-09T05:00:00.000Z',
          thoi_diem: '2026-12-09T05:00:00.000Z',
          created_at: '2026-12-09T05:00:00.000Z',
          ...payload,
        }
        ds.push(moi)
        bang[tenBang] = ds
        return { data: expectSingle ? moi : [moi], error: null }
      }

      if (op === 'upsert') {
        const khoa = upsertOnConflict || 'id'
        const idx = ds.findIndex((r) => r[khoa] === payload?.[khoa])
        const moi = { ...payload }
        if (idx >= 0) ds[idx] = { ...ds[idx], ...moi }
        else ds.push(moi)
        bang[tenBang] = ds
        return { data: expectSingle ? moi : [moi], error: null }
      }

      if (op === 'update') {
        const updated: Hang[] = []
        bang[tenBang] = ds.map((r) => {
          if (!filters.every((f) => f(r))) return r
          const m = { ...r, ...payload }
          updated.push(m)
          return m
        })
        return { data: expectSingle ? updated[0] : updated, error: null }
      }

      bang[tenBang] = ds.filter((r) => !filters.every((f) => f(r)))
      return { data: null, error: null }
    }

    const builder: Record<string, unknown> = {
      select: () => builder,
      insert: (row: Hang) => {
        op = 'insert'
        payload = row
        return builder
      },
      upsert: (row: Hang, opts?: { onConflict?: string }) => {
        op = 'upsert'
        payload = row
        upsertOnConflict = opts?.onConflict ?? ''
        return builder
      },
      update: (row: Hang) => {
        op = 'update'
        payload = row
        return builder
      },
      delete: () => {
        op = 'delete'
        return builder
      },
      eq: (col: string, val: unknown) => {
        filters.push((r) => r[col] === val)
        return builder
      },
      gte: (col: string, val: string) => {
        filters.push((r) => String(r[col] ?? '') >= val)
        return builder
      },
      lt: (col: string, val: string) => {
        filters.push((r) => String(r[col] ?? '') < val)
        return builder
      },
      order: (col: string, opts?: { ascending?: boolean }) => {
        orderCol = col
        orderAsc = opts?.ascending ?? true
        return builder
      },
      limit: () => builder, // chỉ dùng trước maybeSingle, maybeSingle đã lấy dòng đầu
      single: () => {
        expectSingle = 'single'
        return builder
      },
      maybeSingle: () => {
        expectSingle = 'maybeSingle'
        return builder
      },
      then: (resolve: (v: unknown) => void, reject?: (e: unknown) => void) => run().then(resolve, reject),
    }

    return builder
  }

  const client = {
    auth: { getSession, signInAnonymously },
    from: (tenBang: string) => taoQuery(tenBang),
  } as unknown as SupabaseClient

  return { client, bang, getSession, signInAnonymously }
}

describe('taoKhoSupabase', () => {
  it('tự động đăng nhập ẩn danh một lần khi nhiều hàm gọi song song', async () => {
    const { client, signInAnonymously } = taoClientGia()
    const kho = taoKhoSupabase(client)

    await Promise.all([kho.docHoSo(), kho.danhSachMon(), kho.danhSachLo(), kho.thucDon()])

    expect(signInAnonymously).toHaveBeenCalledTimes(1)
  })

  it('đọc và lưu hồ sơ đúng ánh xạ snake_case <-> camelCase', async () => {
    const { client, bang } = taoClientGia()
    const kho = taoKhoSupabase(client)
    expect(await kho.docHoSo()).toBeNull()

    const hoSo: HoSo = {
      gioiTinh: 'nam',
      tuoi: 21,
      chieuCaoCm: 172,
      canNangKg: 65.5,
      mucVanDong: 'vua',
      mucTieu: 'tang_co',
      cheDoAn: 'binh_thuong',
      kcalTuChon: 2400,
    }
    await kho.luuHoSo(hoSo)

    expect(bang.profiles[0]).toMatchObject({
      user_id: 'user-1',
      gioi_tinh: 'nam',
      chieu_cao_cm: 172,
      can_nang_kg: 65.5,
      muc_van_dong: 'vua',
      muc_tieu: 'tang_co',
      che_do_an: 'binh_thuong',
      kcal_tu_chon: 2400,
    })
    expect(await kho.docHoSo()).toEqual(hoSo)
  })

  it('gộp foods và user_foods, tìm không dấu, và lưu món AI ước tính', async () => {
    const { client } = taoClientGia({
      foods: [
        {
          id: 'food-1',
          ten_mon: 'Cơm gà xé',
          loai: 'mon_an',
          khau_phan: '1 dĩa',
          khau_phan_g: 350,
          kcal: 480,
          protein_g: 28,
          carb_g: 60,
          fat_g: 12,
          khu_vuc: 'an_ngoai',
          nguyen_lieu: [],
          nhan: ['nhieu_dam'],
          nguon: 'Bảng D',
          dang_mon: 'com',
          nhom: null,
          so_ngay_bao_quan: null,
        },
        {
          id: 'nl-1',
          ten_mon: 'Trứng gà',
          loai: 'nguyen_lieu',
          khau_phan: '1 quả',
          khau_phan_g: 50,
          kcal: 72,
          protein_g: 6,
          carb_g: 0,
          fat_g: 5,
          khu_vuc: null,
          nguyen_lieu: [],
          nhan: [],
          nguon: 'Bảng D',
          dang_mon: null,
          nhom: null,
          so_ngay_bao_quan: 14,
        },
      ],
    })
    const kho = taoKhoSupabase(client)

    const ds = await kho.danhSachMon()
    expect(ds).toHaveLength(2)
    expect(ds[0]).toMatchObject({ id: 'food-1', ten: 'Cơm gà xé', laUocTinh: false, dangMon: 'com' })
    expect(ds[1]).toMatchObject({ id: 'nl-1', khuVuc: 'tu_nau', soNgayBaoQuan: 14, laUocTinh: false })

    const moi = await kho.luuMonUocTinh({
      ten: 'Bánh tráng trộn',
      loai: 'mon_an',
      khauPhan: '1 bịch',
      khauPhanG: 200,
      kcal: 320,
      proteinG: 8,
      carbG: 45,
      fatG: 12,
      khuVuc: 'an_ngoai',
      nguyenLieu: [],
      nhan: ['nhieu_duong'],
      nguon: 'AI ước tính',
      dangMon: 'nhe',
      nhom: null,
      soNgayBaoQuan: null,
    })
    expect(moi.laUocTinh).toBe(true)

    const tim = await kho.timMon('banh trang')
    expect(tim.map((m) => m.ten)).toEqual(['Bánh tráng trộn'])
  })

  it('lưu lại món ước tính cùng tên, cùng kcal thì dùng lại món cũ; khác kcal thì tạo món mới', async () => {
    const { client, bang } = taoClientGia()
    const kho = taoKhoSupabase(client)
    const mon = {
      ten: 'Bánh tráng trộn',
      loai: 'mon_an' as const,
      khauPhan: '1 bịch',
      khauPhanG: null,
      kcal: 320,
      proteinG: 8,
      carbG: 45,
      fatG: 12,
      khuVuc: 'an_ngoai' as const,
      nguyenLieu: [],
      nhan: [],
      nguon: 'AI ước tính',
    }
    const a = await kho.luuMonUocTinh(mon)
    const b = await kho.luuMonUocTinh(mon)
    expect(b.id).toBe(a.id)
    expect(bang.user_foods).toHaveLength(1)
    const c = await kho.luuMonUocTinh({ ...mon, kcal: 400 })
    expect(c.id).not.toBe(a.id)
    expect(bang.user_foods).toHaveLength(2)
  })

  it('đọc ghi nhật ký ăn kèm thông tin món và nhật ký nước theo ngày giờ máy', async () => {
    const { client, bang } = taoClientGia({
      foods: [
        {
          id: 'food-1',
          ten_mon: 'Phở bò',
          loai: 'mon_an',
          khau_phan: '1 tô',
          khau_phan_g: 500,
          kcal: 450,
          protein_g: 25,
          carb_g: 60,
          fat_g: 10,
          khu_vuc: 'an_ngoai',
          nguyen_lieu: [],
          nhan: ['nhieu_dam'],
          nguon: 'Bảng D',
          dang_mon: 'nuoc',
          nhom: null,
          so_ngay_bao_quan: null,
        },
      ],
    })
    const kho = taoKhoSupabase(client)

    const dong = await kho.themNhatKy({
      ngay: '2026-12-09',
      bua: 'trua',
      monId: 'food-1',
      soKhauPhan: 1.5,
      cachNhap: 'tay',
    })
    expect(dong.monId).toBe('food-1')
    expect(dong.soKhauPhan).toBe(1.5)

    const nhatKy = await kho.nhatKyTheoNgay('2026-12-09')
    expect(nhatKy).toHaveLength(1)
    expect(nhatKy[0].mon.ten).toBe('Phở bò')

    await kho.xoaNhatKy(dong.id)
    expect(await kho.nhatKyTheoNgay('2026-12-09')).toEqual([])
    await expect(
      kho.themNhatKy({ ngay: '2026-12-09', bua: 'toi', monId: 'food-1', soKhauPhan: 0, cachNhap: 'tay' }),
    ).rejects.toThrow()

    bang.water_logs.push({
      id: 'w-trong-ngay',
      user_id: 'user-1',
      thoi_diem: new Date(2026, 11, 9, 8, 30).toISOString(),
      ml: 250,
    })
    bang.water_logs.push({
      id: 'w-hom-sau',
      user_id: 'user-1',
      thoi_diem: new Date(2026, 11, 10, 0, 5).toISOString(),
      ml: 300,
    })

    const nuoc = await kho.nuocTheoNgay('2026-12-09')
    expect(nuoc.map((n) => n.id)).toEqual(['w-trong-ngay'])
    const themW = await kho.themNuoc(350)
    expect(themW.ml).toBe(350)
    await kho.xoaNuoc(themW.id)
    await expect(kho.themNuoc(0)).rejects.toThrow()
  })

  it('đọc công thức kèm nguyên liệu, thao tác Kho (xóa khi về 0) và Thực đơn', async () => {
    const { client } = taoClientGia({
      recipes: [
        {
          id: 'ct-1',
          food_id: 'food-tu-nau',
          ten: 'Trứng chiên cà chua',
          kcal: 300,
          protein_g: 14,
          carb_g: 10,
          fat_g: 22,
          loai_dam: 'trung',
          so_phut: 15,
          cac_buoc: ['Đánh trứng', 'Chiên với cà chua'],
          nguon: 'nhom',
        },
      ],
      recipe_ingredients: [
        { recipe_id: 'ct-1', mon_id: 'nl-trung', luong: 2 },
        { recipe_id: 'ct-1', mon_id: 'nl-muoi', luong: 0 },
      ],
    })
    const kho = taoKhoSupabase(client)

    const ct = await kho.danhSachCongThuc()
    expect(ct).toEqual([
      {
        id: 'ct-1',
        ten: 'Trứng chiên cà chua',
        monId: 'food-tu-nau',
        kcal: 300,
        proteinG: 14,
        carbG: 10,
        fatG: 22,
        loaiDam: 'trung',
        soPhut: 15,
        cacBuoc: ['Đánh trứng', 'Chiên với cà chua'],
        nguon: 'nhom',
        nguyenLieu: [
          { monId: 'nl-trung', luong: 2 },
          { monId: 'nl-muoi', luong: 0 },
        ],
      },
    ])

    const lo = await kho.themLo({
      monId: 'nl-trung',
      soLuong: 4,
      ngayNhap: '2026-12-09',
      hanDung: '2026-12-23',
      nguonNhap: 'tay',
    })
    expect((await kho.danhSachLo()).map((x) => x.soLuong)).toEqual([4])

    await kho.suaLo(lo.id, { soLuong: 2, hanDung: '2026-12-20' })
    expect(await kho.danhSachLo()).toEqual([
      {
        id: lo.id,
        monId: 'nl-trung',
        soLuong: 2,
        ngayNhap: '2026-12-09',
        hanDung: '2026-12-20',
        nguonNhap: 'tay',
      },
    ])

    await kho.suaLo(lo.id, { soLuong: 0 })
    expect(await kho.danhSachLo()).toEqual([])

    const muc = await kho.themThucDon({
      ngay: '2026-12-10',
      bua: 'toi',
      congThucId: 'ct-1',
      monId: null,
    })
    expect(await kho.thucDon()).toEqual([muc])
    await expect(
      kho.themThucDon({ ngay: '2026-12-10', bua: 'toi', congThucId: 'ct-1', monId: 'food-1' }),
    ).rejects.toThrow()
    await kho.xoaThucDon(muc.id)
    expect(await kho.thucDon()).toEqual([])
  })
})

import type { SupabaseClient } from '@supabase/supabase-js'
import { describe, expect, it, vi } from 'vitest'
import viDuGoiYLoc from '../../supabase/functions/goi-y-loc/vi-du.json'
import viDuUocTinh from '../../supabase/functions/uoc-tinh/vi-du.json'
import { taoAISupabase } from './aiSupabase'

type MockTuy = {
  session?: boolean
  signInError?: boolean
  invokeResult?: { data: unknown; error: unknown }
  invokeReject?: boolean
  foodsData?: { id: string; ten_mon: string }[]
  foodsError?: boolean
}

function taoMockClient(tuy: MockTuy = {}) {
  const signInAnonymously = vi.fn(async () => ({
    data: { session: null },
    error: tuy.signInError ? new Error('anon fail') : null,
  }))
  const getSession = vi.fn(async () => ({
    data: { session: tuy.session === false ? null : { access_token: 'tok', user: { id: 'u1' } } },
    error: null,
  }))
  const invoke = vi.fn(async () => {
    if (tuy.invokeReject) throw new Error('network down')
    return tuy.invokeResult ?? { data: null, error: null }
  })
  const eq = vi.fn(async () => ({
    data: tuy.foodsData ?? [
      { id: 'f1', ten_mon: 'Cơm tấm sườn' },
      { id: 'f2', ten_mon: 'Phở bò tái' },
    ],
    error: tuy.foodsError ? new Error('db fail') : null,
  }))
  const select = vi.fn(() => ({ eq }))
  const from = vi.fn(() => ({ select }))

  const client = {
    auth: { getSession, signInAnonymously },
    functions: { invoke },
    from,
  } as unknown as SupabaseClient

  return { client, signInAnonymously, invoke, from }
}

describe('taoAISupabase - nhanDienMon', () => {
  it('có laGia = false', () => {
    const { client } = taoMockClient()
    expect(taoAISupabase(client).laGia).toBe(false)
  })

  it('nhận diện món trong bảng và món lạ, gán đúng monId và uocTinh', async () => {
    const { client, invoke } = taoMockClient({
      invokeResult: {
        data: {
          ok: true,
          du_lieu: {
            la_do_an: true,
            mon: [
              {
                ten_mon: 'Cơm tấm sườn',
                trong_danh_sach: true,
                do_tu_tin: 0.88,
                uoc_tinh: null,
              },
              {
                ten_mon: 'Bánh xèo',
                trong_danh_sach: false,
                do_tu_tin: 0.55,
                uoc_tinh: { khau_phan: '1 cái', kcal: 400, protein_g: 12, carb_g: 40, fat_g: 21 },
              },
            ],
          },
        },
        error: null,
      },
    })

    const kq = await taoAISupabase(client).nhanDienMon(new Blob(['abc'], { type: 'image/jpeg' }))
    expect(invoke).toHaveBeenCalledWith('scan-food', {
      body: { anh_base64: 'YWJj', mime_type: 'image/jpeg' },
    })
    expect(kq).toEqual({
      ok: true,
      duLieu: [
        { ten: 'Cơm tấm sườn', monId: 'f1', doTuTin: 0.88, uocTinh: null },
        {
          ten: 'Bánh xèo',
          monId: null,
          doTuTin: 0.55,
          uocTinh: { kcal: 400, proteinG: 12, carbG: 40, fatG: 21 },
        },
      ],
    })
  })

  it('tự đăng nhập ẩn danh khi chưa có phiên', async () => {
    const { client, signInAnonymously } = taoMockClient({
      session: false,
      invokeResult: {
        data: {
          ok: true,
          du_lieu: {
            la_do_an: true,
            mon: [{ ten_mon: 'Phở bò tái', trong_danh_sach: true, do_tu_tin: 0.9, uoc_tinh: null }],
          },
        },
        error: null,
      },
    })

    const kq = await taoAISupabase(client).nhanDienMon(new Blob(['xyz'], { type: 'image/jpeg' }))
    expect(signInAnonymously).toHaveBeenCalledTimes(1)
    expect(kq.ok).toBe(true)
  })

  it('JSON sai định dạng thì trả lỗi tiếng Việt rõ ràng', async () => {
    const { client } = taoMockClient({
      invokeResult: {
        data: { ok: true, du_lieu: { sai: true } },
        error: null,
      },
    })

    const kq = await taoAISupabase(client).nhanDienMon(new Blob(['abc']))
    expect(kq).toEqual({ ok: false, thongBao: 'Chưa nhận ra, hãy chọn món từ danh sách.' })
  })

  it('ảnh không phải đồ ăn trả thông báo chưa nhận ra', async () => {
    const { client } = taoMockClient({
      invokeResult: {
        data: { ok: true, du_lieu: { la_do_an: false, mon: [] } },
        error: null,
      },
    })

    const kq = await taoAISupabase(client).nhanDienMon(new Blob(['abc']))
    expect(kq).toEqual({
      ok: false,
      thongBao: 'Chưa nhận ra món ăn trong ảnh, hãy chọn món từ danh sách.',
    })
  })

  it('đọc thong_bao từ lỗi Edge Function (503/429) và không ném lỗi', async () => {
    const { client } = taoMockClient({
      invokeResult: {
        data: null,
        error: {
          context: new Response(JSON.stringify({ ok: false, thong_bao: 'AI đang bận, hãy chọn món từ danh sách.' }), {
            status: 503,
            headers: { 'Content-Type': 'application/json' },
          }),
        },
      },
    })

    const kq = await taoAISupabase(client).nhanDienMon(new Blob(['abc']))
    expect(kq).toEqual({ ok: false, thongBao: 'AI đang bận, hãy chọn món từ danh sách.' })
  })

  it('lỗi mạng không ném exception', async () => {
    const { client } = taoMockClient({ invokeReject: true })
    const kq = await taoAISupabase(client).nhanDienMon(new Blob(['abc']))
    expect(kq.ok).toBe(false)
    if (!kq.ok) expect(kq.thongBao.length).toBeGreaterThan(0)
  })
})

describe('taoAISupabase - uocTinh', () => {
  it('gọi uoc-tinh chế độ phan và ánh xạ đúng dữ liệu', async () => {
    const { client, invoke } = taoMockClient({
      invokeResult: {
        data: {
          ok: true,
          du_lieu: {
            ket_qua: [viDuUocTinh.phan.ket_qua[0]],
          },
        },
        error: null,
      },
    })

    const kq = await taoAISupabase(client).uocTinh([{ ten: 'bánh căn', donVi: 'cái' }])
    expect(invoke).toHaveBeenCalledWith('uoc-tinh', {
      body: { che_do: 'phan', cac_phan: [{ ten: 'bánh căn', don_vi: 'cái' }] },
    })
    expect(kq).toEqual({
      ok: true,
      duLieu: [
        {
          ten: 'Bánh căn',
          khauPhan: '1 cái',
          dinhDuong: { kcal: 60, proteinG: 2.5, carbG: 8.5, fatG: 1.8 },
        },
      ],
    })
  })

  it('trả lỗi tiếng Việt khi AI trả khong_hieu cho một phần', async () => {
    const { client } = taoMockClient({
      invokeResult: {
        data: { ok: true, du_lieu: viDuUocTinh.phan },
        error: null,
      },
    })

    const kq = await taoAISupabase(client).uocTinh([
      { ten: 'bánh căn', donVi: 'cái' },
      { ten: 'asdfgh', donVi: null },
    ])
    expect(kq).toEqual({
      ok: false,
      thongBao: 'Không nhận ra món ăn nào trong "asdfgh". Hãy chọn món bằng tay.',
    })
  })

  it('sai số lượng phần tử hoặc sai định dạng thì báo chưa hiểu', async () => {
    const { client } = taoMockClient({
      invokeResult: {
        data: { ok: true, du_lieu: { ket_qua: [] } },
        error: null,
      },
    })

    const kq = await taoAISupabase(client).uocTinh([{ ten: 'bánh căn', donVi: null }])
    expect(kq).toEqual({ ok: false, thongBao: 'Chưa hiểu, hãy chọn món bằng tay.' })
  })

  it('lỗi hàm và lỗi mạng đều trả { ok: false, thongBao } không ném exception', async () => {
    const errClient = taoMockClient({
      invokeResult: {
        data: null,
        error: {
          context: new Response(JSON.stringify({ ok: false, thong_bao: 'AI đang bận, hãy chọn món từ danh sách.' }), {
            status: 503,
            headers: { 'Content-Type': 'application/json' },
          }),
        },
      },
    }).client
    expect(await taoAISupabase(errClient).uocTinh([{ ten: 'bánh căn', donVi: null }])).toEqual({
      ok: false,
      thongBao: 'AI đang bận, hãy chọn món từ danh sách.',
    })

    const netClient = taoMockClient({ invokeReject: true }).client
    const netKq = await taoAISupabase(netClient).uocTinh([{ ten: 'bánh căn', donVi: null }])
    expect(netKq.ok).toBe(false)
  })
})

describe('taoAISupabase - uocTinhWhatIf', () => {
  it('gọi uoc-tinh chế độ what_if với ví dụ đầy đủ', async () => {
    const { client, invoke } = taoMockClient({
      invokeResult: {
        data: { ok: true, du_lieu: viDuUocTinh.what_if },
        error: null,
      },
    })

    const kq = await taoAISupabase(client).uocTinhWhatIf('đổi trà sữa thành trà không đường 5 lần/tuần')
    expect(invoke).toHaveBeenCalledWith('uoc-tinh', {
      body: { che_do: 'what_if', cau: 'đổi trà sữa thành trà không đường 5 lần/tuần' },
    })
    expect(kq).toEqual({
      ok: true,
      duLieu: {
        monCu: 'trà sữa',
        monMoi: 'trà không đường',
        soLanMoiTuan: 5,
        uocTinhMonCu: {
          ten: 'Trà sữa trân châu',
          khauPhan: '1 ly (500 ml)',
          dinhDuong: { kcal: 350, proteinG: 3, carbG: 60, fatG: 10.5 },
        },
        uocTinhMonMoi: {
          ten: 'Trà không đường',
          khauPhan: '1 ly (500 ml)',
          dinhDuong: { kcal: 5, proteinG: 0, carbG: 1, fatG: 0 },
        },
      },
    })
  })

  it('hỗ trợ bỏ hẳn món (mon_moi = null)', async () => {
    const { client } = taoMockClient({
      invokeResult: {
        data: {
          ok: true,
          du_lieu: {
            mon_cu: 'trà sữa',
            mon_moi: null,
            so_lan_moi_tuan: null,
            uoc_tinh: {
              mon_cu: viDuUocTinh.what_if.uoc_tinh.mon_cu,
              mon_moi: null,
            },
          },
        },
        error: null,
      },
    })

    const kq = await taoAISupabase(client).uocTinhWhatIf('bỏ trà sữa')
    expect(kq.ok).toBe(true)
    if (kq.ok) {
      expect(kq.duLieu.monMoi).toBeNull()
      expect(kq.duLieu.soLanMoiTuan).toBeNull()
      expect(kq.duLieu.uocTinhMonMoi).toBeNull()
    }
  })

  it('trả lỗi khi AI trả what_if_khong_hieu hoặc sai định dạng hoặc lỗi mạng', async () => {
    const khongHieuClient = taoMockClient({
      invokeResult: { data: { ok: true, du_lieu: viDuUocTinh.what_if_khong_hieu }, error: null },
    }).client
    expect(await taoAISupabase(khongHieuClient).uocTinhWhatIf('làm sao giảm cân')).toEqual({
      ok: false,
      thongBao: 'Câu này không phải đổi món này sang món khác.',
    })

    const saiClient = taoMockClient({
      invokeResult: { data: { ok: true, du_lieu: { mon_cu: 'x', so_lan_moi_tuan: 99 } }, error: null },
    }).client
    expect(await taoAISupabase(saiClient).uocTinhWhatIf('đổi món')).toEqual({
      ok: false,
      thongBao: 'Chưa hiểu, hãy chọn món bằng tay.',
    })

    const netClient = taoMockClient({ invokeReject: true }).client
    expect((await taoAISupabase(netClient).uocTinhWhatIf('đổi món')).ok).toBe(false)
  })
})

describe('taoAISupabase - goiYLoc', () => {
  it('gọi goi-y-loc và kiểm tra lại bằng kiemTraBoLocAI', async () => {
    const { client, invoke } = taoMockClient({
      invokeResult: {
        data: { ok: true, du_lieu: viDuGoiYLoc.binh_thuong },
        error: null,
      },
    })

    const kq = await taoAISupabase(client).goiYLoc('món nước nhiều đạm ít béo', 'trua')
    expect(invoke).toHaveBeenCalledWith('goi-y-loc', {
      body: { cau: 'món nước nhiều đạm ít béo', bua: 'trua' },
    })
    expect(kq).toEqual({
      ok: true,
      duLieu: {
        dangMon: ['nuoc'],
        phongCach: null,
        dinhDuong: ['dam', 'itbeo'],
        sapXep: [],
        tuKho: false,
        tim: null,
        hieuLa: 'Món nước, nhiều đạm, ít béo.',
        tuChoi: null,
      },
    })
  })

  it('trả về tuChoi khi AI từ chối câu y tế', async () => {
    const { client } = taoMockClient({
      invokeResult: { data: { ok: true, du_lieu: viDuGoiYLoc.tu_choi }, error: null },
    })

    const kq = await taoAISupabase(client).goiYLoc('tôi bị tiểu đường nên ăn gì', 'toi')
    expect(kq.ok).toBe(true)
    if (kq.ok) expect(kq.duLieu.tuChoi).toContain('bác sĩ')
  })

  it('JSON sai định dạng (kiemTraBoLocAI = null), lỗi hàm, lỗi mạng đều trả { ok: false, thongBao }', async () => {
    const saiClient = taoMockClient({
      invokeResult: { data: { ok: true, du_lieu: { dang_mon: ['com'] } }, error: null },
    }).client
    expect(await taoAISupabase(saiClient).goiYLoc('ăn gì', 'sang')).toEqual({
      ok: false,
      thongBao: 'Chưa hiểu, hãy chọn bộ lọc bằng tay.',
    })

    const errClient = taoMockClient({
      invokeResult: {
        data: null,
        error: {
          context: new Response(JSON.stringify({ ok: false, thong_bao: 'AI đang bận, hãy chọn món từ danh sách.' }), {
            status: 503,
            headers: { 'Content-Type': 'application/json' },
          }),
        },
      },
    }).client
    expect(await taoAISupabase(errClient).goiYLoc('ăn gì', 'sang')).toEqual({
      ok: false,
      thongBao: 'AI đang bận, hãy chọn món từ danh sách.',
    })

    const netClient = taoMockClient({ invokeReject: true }).client
    expect((await taoAISupabase(netClient).goiYLoc('ăn gì', 'sang')).ok).toBe(false)
  })
})

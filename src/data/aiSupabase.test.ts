import type { SupabaseClient } from '@supabase/supabase-js'
import { describe, expect, it, vi } from 'vitest'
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

describe('taoAISupabase', () => {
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

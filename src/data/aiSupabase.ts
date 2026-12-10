// Lớp gọi AI thật qua Supabase Edge Functions (làm đúng giao diện `AI` trong src/data/ai.ts).
// Mọi lỗi (hết lượt, mất mạng, JSON sai) đều trả { ok: false, thongBao } bằng tiếng Việt, không ném lỗi.

import type { SupabaseClient } from '@supabase/supabase-js'
import { kiemTraKetQuaScan } from '../lib/scanFood'
import type { KetQuaAI, MonAIDoan } from '../types'
import type { AI } from './ai'
import { taoAIGia } from './aiGia'

async function blobSangBase64(anh: Blob): Promise<string> {
  const bytes = new Uint8Array(await anh.arrayBuffer())
  let binary = ''
  const buoc = 0x8000
  for (let i = 0; i < bytes.length; i += buoc) {
    binary += String.fromCharCode(...bytes.subarray(i, i + buoc))
  }
  return btoa(binary)
}

async function docThongBaoLoi(error: unknown, macDinh: string): Promise<string> {
  try {
    const ctx = (error as { context?: Response }).context
    if (ctx && typeof ctx.json === 'function') {
      const loi = (await ctx.json()) as { thong_bao?: unknown } | null
      if (loi && typeof loi.thong_bao === 'string' && loi.thong_bao.trim()) {
        return loi.thong_bao
      }
    }
  } catch {
    // Bỏ qua khi response lỗi không phải JSON
  }
  return macDinh
}

/** Tạo bản `AI` gọi Supabase Edge Function `scan-food` (`laGia = false`). */
export function taoAISupabase(client: SupabaseClient): AI {
  // Việc 8 sẽ thay phần uocTinh bằng Edge Function `uoc-tinh`.
  const aiTamUocTinh = taoAIGia({ choMs: 0 })

  async function damBaoDangNhap(): Promise<boolean> {
    const { data, error } = await client.auth.getSession()
    if (error) return false
    if (data.session) return true
    const { error: errAnon } = await client.auth.signInAnonymously()
    return !errAnon
  }

  return {
    laGia: false,

    async nhanDienMon(anh: Blob): Promise<KetQuaAI<MonAIDoan[]>> {
      try {
        const daDangNhap = await damBaoDangNhap()
        if (!daDangNhap) {
          return { ok: false, thongBao: 'Chưa đăng nhập được, thử tải lại trang.' }
        }

        const anhBase64 = await blobSangBase64(anh)
        const { data, error } = await client.functions.invoke('scan-food', {
          body: {
            anh_base64: anhBase64,
            mime_type: anh.type || 'image/jpeg',
          },
        })

        if (error) {
          const thongBao = await docThongBaoLoi(
            error,
            'Không nhận diện được ảnh lúc này, hãy chọn món từ danh sách.',
          )
          return { ok: false, thongBao }
        }

        const kqRaw = data as { ok?: unknown; du_lieu?: unknown; thong_bao?: unknown } | null
        if (!kqRaw || kqRaw.ok !== true) {
          const thongBao =
            kqRaw && typeof kqRaw.thong_bao === 'string' && kqRaw.thong_bao.trim()
              ? kqRaw.thong_bao
              : 'Không nhận diện được ảnh lúc này, hãy chọn món từ danh sách.'
          return { ok: false, thongBao }
        }

        const { data: foodsData, error: foodsErr } = await client
          .from('foods')
          .select('id, ten_mon')
          .eq('loai', 'mon_an')

        if (foodsErr) {
          return { ok: false, thongBao: 'Không đọc được danh sách món để đối chiếu, thử lại sau.' }
        }

        const monTheoTen = new Map<string, string>()
        for (const f of (foodsData ?? []) as { id: string; ten_mon: string }[]) {
          if (f.ten_mon && f.id) monTheoTen.set(f.ten_mon, f.id)
        }

        const ketQua = kiemTraKetQuaScan(kqRaw.du_lieu, monTheoTen)
        if (ketQua === null) {
          return { ok: false, thongBao: 'Chưa nhận ra, hãy chọn món từ danh sách.' }
        }
        if (ketQua.length === 0) {
          return { ok: false, thongBao: 'Chưa nhận ra món ăn trong ảnh, hãy chọn món từ danh sách.' }
        }

        return { ok: true, duLieu: ketQua }
      } catch {
        return { ok: false, thongBao: 'Mất kết nối, thử lại sau hoặc chọn món từ danh sách.' }
      }
    },

    async uocTinh(cacPhan) {
      try {
        return await aiTamUocTinh.uocTinh(cacPhan)
      } catch {
        return { ok: false, thongBao: 'Không ước tính được món lúc này, thử lại sau.' }
      }
    },
  }
}

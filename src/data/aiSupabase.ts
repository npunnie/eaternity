// Lớp gọi AI thật qua Supabase Edge Functions (làm đúng giao diện `AI` trong src/data/ai.ts).
// Mọi lỗi (hết lượt, mất mạng, JSON sai) đều trả { ok: false, thongBao } bằng tiếng Việt, không ném lỗi.

import type { SupabaseClient } from '@supabase/supabase-js'
import { kiemTraBoLocAI, type BoLocAI } from '../lib/goiYLoc'
import { kiemTraCongThucAI } from '../lib/timCongThuc'
import { kiemTraKetQuaScan } from '../lib/scanFood'
import { kiemTraKetQuaKho, type KetQuaKhoAI } from '../lib/scanKho'
import { kiemTraKetQuaMenu } from '../lib/scanMenu'
import type { Bua, KetQuaAI, MonAIDoan, MonMenuAI, MonUocTinhAI } from '../types'
import type { AI, CheDoQuetKho, KetQuaWhatIfAI } from './ai'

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

const laObject = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x)
const laChuoiCoNoiDung = (x: unknown): x is string => typeof x === 'string' && x.trim().length > 0
const laSoKhongAm = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x) && x >= 0

function docMonUocTinh(raw: unknown): MonUocTinhAI | null {
  if (!laObject(raw)) return null
  if (!laChuoiCoNoiDung(raw.ten_mon) || !laChuoiCoNoiDung(raw.khau_phan)) return null
  if (
    !laSoKhongAm(raw.kcal) ||
    !laSoKhongAm(raw.protein_g) ||
    !laSoKhongAm(raw.carb_g) ||
    !laSoKhongAm(raw.fat_g)
  ) {
    return null
  }
  return {
    ten: raw.ten_mon.trim(),
    khauPhan: raw.khau_phan.trim(),
    dinhDuong: {
      kcal: Math.round(raw.kcal),
      proteinG: raw.protein_g,
      carbG: raw.carb_g,
      fatG: raw.fat_g,
    },
  }
}

/** Tạo bản `AI` gọi Supabase Edge Functions `scan-food`, `scan-menu`, `scan-kho`, `uoc-tinh`, `goi-y-loc` (`laGia = false`). */
export function taoAISupabase(client: SupabaseClient): AI {
  async function damBaoDangNhap(): Promise<boolean> {
    const { data, error } = await client.auth.getSession()
    if (error) return false
    if (data.session) return true
    const { error: errAnon } = await client.auth.signInAnonymously()
    return !errAnon
  }

  async function goiHam(
    tenHam: string,
    body: Record<string, unknown>,
    loiMacDinh: string,
  ): Promise<KetQuaAI<unknown>> {
    const daDangNhap = await damBaoDangNhap()
    if (!daDangNhap) {
      return { ok: false, thongBao: 'Chưa đăng nhập được, thử tải lại trang.' }
    }
    const { data, error } = await client.functions.invoke(tenHam, { body })
    if (error) {
      const thongBao = await docThongBaoLoi(error, loiMacDinh)
      return { ok: false, thongBao }
    }
    const kqRaw = data as { ok?: unknown; du_lieu?: unknown; thong_bao?: unknown } | null
    if (!kqRaw || kqRaw.ok !== true) {
      const thongBao =
        kqRaw && typeof kqRaw.thong_bao === 'string' && kqRaw.thong_bao.trim() ? kqRaw.thong_bao : loiMacDinh
      return { ok: false, thongBao }
    }
    return { ok: true, duLieu: kqRaw.du_lieu }
  }

  /** Tên (đúng chữ) → id trong bảng foods, theo loại. */
  async function tenTheoLoai(loai: 'mon_an' | 'nguyen_lieu'): Promise<Map<string, string> | null> {
    const { data, error } = await client.from('foods').select('id, ten_mon').eq('loai', loai)
    if (error) return null
    return new Map(((data ?? []) as { id: string; ten_mon: string }[]).map((f) => [f.ten_mon, f.id]))
  }

  return {
    laGia: false,

    async docMenu(anh: Blob): Promise<KetQuaAI<MonMenuAI[]>> {
      try {
        const res = await goiHam(
          'scan-menu',
          { anh_base64: await blobSangBase64(anh), mime_type: anh.type || 'image/jpeg' },
          'Không đọc được menu lúc này, thử lại sau.',
        )
        if (!res.ok) return res
        const monTheoTen = await tenTheoLoai('mon_an')
        if (!monTheoTen) return { ok: false, thongBao: 'Không đọc được danh sách món để đối chiếu, thử lại sau.' }
        const kq = kiemTraKetQuaMenu(res.duLieu, monTheoTen)
        if (kq === null) return { ok: false, thongBao: 'Chưa đọc được menu, thử chụp rõ hơn.' }
        if (kq.length === 0) return { ok: false, thongBao: 'Không thấy menu trong ảnh, thử chụp thẳng và đủ sáng.' }
        return { ok: true, duLieu: kq }
      } catch {
        return { ok: false, thongBao: 'Mất kết nối, thử lại sau.' }
      }
    },

    async quetKho(anh: Blob, cheDo: CheDoQuetKho): Promise<KetQuaAI<KetQuaKhoAI>> {
      try {
        const res = await goiHam(
          'scan-kho',
          { anh_base64: await blobSangBase64(anh), mime_type: anh.type || 'image/jpeg', che_do: cheDo },
          'Không đọc được ảnh lúc này, thử lại sau hoặc nhập tay.',
        )
        if (!res.ok) return res
        const nlTheoTen = await tenTheoLoai('nguyen_lieu')
        if (!nlTheoTen) return { ok: false, thongBao: 'Không đọc được danh sách nguyên liệu để đối chiếu, thử lại sau.' }
        const kq = kiemTraKetQuaKho(res.duLieu, nlTheoTen)
        if (kq === null) return { ok: false, thongBao: 'Chưa đọc được ảnh, thử chụp rõ hơn hoặc nhập tay.' }
        if (kq.dong.length === 0 && kq.khongKhop.length === 0)
          return { ok: false, thongBao: 'Không thấy thực phẩm trong ảnh, thử chụp rõ hơn hoặc nhập tay.' }
        return { ok: true, duLieu: kq }
      } catch {
        return { ok: false, thongBao: 'Mất kết nối, thử lại sau hoặc nhập tay.' }
      }
    },

    async nhanDienMon(anh: Blob): Promise<KetQuaAI<MonAIDoan[]>> {
      try {
        const anhBase64 = await blobSangBase64(anh)
        const res = await goiHam(
          'scan-food',
          { anh_base64: anhBase64, mime_type: anh.type || 'image/jpeg' },
          'Không nhận diện được ảnh lúc này, hãy chọn món từ danh sách.',
        )
        if (!res.ok) return res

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

        const ketQua = kiemTraKetQuaScan(res.duLieu, monTheoTen)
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

    async uocTinh(cacPhan): Promise<KetQuaAI<MonUocTinhAI[]>> {
      if (cacPhan.length === 0) return { ok: true, duLieu: [] }
      try {
        const res = await goiHam(
          'uoc-tinh',
          {
            che_do: 'phan',
            cac_phan: cacPhan.map(({ ten, donVi }) => ({ ten, don_vi: donVi })),
          },
          'Không ước tính được món lúc này, thử lại sau hoặc chọn món bằng tay.',
        )
        if (!res.ok) return res

        if (!laObject(res.duLieu) || !Array.isArray(res.duLieu.ket_qua)) {
          return { ok: false, thongBao: 'Chưa hiểu, hãy chọn món bằng tay.' }
        }
        const ketQua = res.duLieu.ket_qua
        if (ketQua.length !== cacPhan.length) {
          return { ok: false, thongBao: 'Chưa hiểu, hãy chọn món bằng tay.' }
        }

        const ds: MonUocTinhAI[] = []
        for (const item of ketQua) {
          if (laObject(item) && item.loi === 'khong_hieu') {
            const lyDo = laChuoiCoNoiDung(item.ly_do) ? item.ly_do.trim() : ''
            return {
              ok: false,
              thongBao: lyDo ? `${lyDo} Hãy chọn món bằng tay.` : 'Chưa hiểu, hãy chọn món bằng tay.',
            }
          }
          const mon = docMonUocTinh(item)
          if (!mon) {
            return { ok: false, thongBao: 'Chưa hiểu, hãy chọn món bằng tay.' }
          }
          ds.push(mon)
        }

        return { ok: true, duLieu: ds }
      } catch {
        return { ok: false, thongBao: 'Mất kết nối, thử lại sau hoặc chọn món bằng tay.' }
      }
    },

    async uocTinhWhatIf(cau: string): Promise<KetQuaAI<KetQuaWhatIfAI>> {
      try {
        const res = await goiHam(
          'uoc-tinh',
          { che_do: 'what_if', cau },
          'Không tính được câu What-if lúc này, thử lại sau.',
        )
        if (!res.ok) return res

        const r = res.duLieu
        if (!laObject(r)) {
          return { ok: false, thongBao: 'Chưa hiểu, hãy chọn món bằng tay.' }
        }
        if (r.loi === 'khong_hieu') {
          return {
            ok: false,
            thongBao: laChuoiCoNoiDung(r.ly_do) ? r.ly_do.trim() : 'Chưa hiểu, hãy chọn món bằng tay.',
          }
        }
        if (!laChuoiCoNoiDung(r.mon_cu)) {
          return { ok: false, thongBao: 'Chưa hiểu, hãy chọn món bằng tay.' }
        }
        if (r.mon_moi !== null && !laChuoiCoNoiDung(r.mon_moi)) {
          return { ok: false, thongBao: 'Chưa hiểu, hãy chọn món bằng tay.' }
        }
        if (
          r.so_lan_moi_tuan !== null &&
          (typeof r.so_lan_moi_tuan !== 'number' ||
            !Number.isInteger(r.so_lan_moi_tuan) ||
            r.so_lan_moi_tuan < 0 ||
            r.so_lan_moi_tuan > 21)
        ) {
          return { ok: false, thongBao: 'Chưa hiểu, hãy chọn món bằng tay.' }
        }
        if (!laObject(r.uoc_tinh)) {
          return { ok: false, thongBao: 'Chưa hiểu, hãy chọn món bằng tay.' }
        }
        const uocTinhMonCu = docMonUocTinh(r.uoc_tinh.mon_cu)
        if (!uocTinhMonCu) {
          return { ok: false, thongBao: 'Chưa hiểu, hãy chọn món bằng tay.' }
        }
        let uocTinhMonMoi: MonUocTinhAI | null = null
        if (r.mon_moi === null) {
          if (r.uoc_tinh.mon_moi !== null) {
            return { ok: false, thongBao: 'Chưa hiểu, hãy chọn món bằng tay.' }
          }
        } else {
          uocTinhMonMoi = docMonUocTinh(r.uoc_tinh.mon_moi)
          if (!uocTinhMonMoi) {
            return { ok: false, thongBao: 'Chưa hiểu, hãy chọn món bằng tay.' }
          }
        }

        return {
          ok: true,
          duLieu: {
            monCu: r.mon_cu.trim(),
            monMoi: r.mon_moi === null ? null : r.mon_moi.trim(),
            soLanMoiTuan: r.so_lan_moi_tuan,
            uocTinhMonCu,
            uocTinhMonMoi,
          },
        }
      } catch {
        return { ok: false, thongBao: 'Mất kết nối, thử lại sau hoặc chọn món bằng tay.' }
      }
    },

    async timCongThuc(v) {
      try {
        const res = await goiHam(
          'tim-cong-thuc',
          {
            cau: v.cau,
            kho_dang_co: v.khoDangCo,
            nguyen_lieu_bang: v.bangMon.filter((m) => m.loai === 'nguyen_lieu').map((m) => m.ten),
            che_do_an: v.cheDoAn,
          },
          'Chưa tìm được công thức, thử lại sau.',
        )
        if (!res.ok) return res
        const kq = kiemTraCongThucAI(res.duLieu, v.bangMon)
        return kq ? { ok: true, duLieu: kq } : { ok: false, thongBao: 'AI trả lời chưa đúng, thử gõ khác đi.' }
      } catch {
        return { ok: false, thongBao: 'Mất kết nối, thử lại sau.' }
      }
    },

    async goiYLoc(cau: string, bua: Bua): Promise<KetQuaAI<BoLocAI>> {
      try {
        const res = await goiHam(
          'goi-y-loc',
          { cau, bua },
          'Không gợi ý được bộ lọc lúc này, hãy chọn bộ lọc bằng tay.',
        )
        if (!res.ok) return res

        const boLoc = kiemTraBoLocAI(res.duLieu)
        if (!boLoc) {
          return { ok: false, thongBao: 'Chưa hiểu, hãy chọn bộ lọc bằng tay.' }
        }
        return { ok: true, duLieu: boLoc }
      } catch {
        return { ok: false, thongBao: 'Mất kết nối, hãy chọn bộ lọc bằng tay.' }
      }
    },
  }
}

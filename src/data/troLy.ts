// Gọi ✦ Trợ lý. Có Supabase: đăng nhập ẩn danh nếu chưa có phiên, rồi gọi hàm tro-ly.
// Không có Supabase (chạy trên máy chưa có .env.local): dùng bản giả lập trong src/lib/troLy.ts.

import { isSupabaseConfigured, supabase } from '../lib/supabase'
import { boiCanhGuiAI, kiemTraTraLoi, type BoiCanh, type TinNhan, type TraLoiTroLy } from '../lib/troLy'
import type { KetQuaAI } from '../types'

export const troLyLaGia = !isSupabaseConfigured

/** Tin nhắn cũ của trợ lý gửi lại cho AI: lời nhắn kèm thực đơn đã chọn (có id), để AI giữ các bữa không đổi. */
export const tomTatTraLoi = (r: TraLoiTroLy) =>
  [
    r.loiNhan,
    ...r.cauHoi.map((c) => `Hỏi: ${c.hoi} (${c.luaChon.join(' / ')})`),
    ...r.thucDon.map((m) => `${m.bua}: ${m.ungVien.ten} (${m.ungVien.id})`),
  ]
    .filter(Boolean)
    .join('\n')

export async function goiTroLy(tinNhan: TinNhan[], boiCanh: BoiCanh): Promise<KetQuaAI<TraLoiTroLy>> {
  if (!supabase) return { ok: false, thongBao: 'Chưa nối Supabase.' }
  try {
    const { data: phien } = await supabase.auth.getSession()
    if (!phien.session) {
      const { error } = await supabase.auth.signInAnonymously()
      if (error) return { ok: false, thongBao: 'Chưa đăng nhập được, thử tải lại trang.' }
    }
    const { data, error } = await supabase.functions.invoke('tro-ly', {
      body: { tin_nhan: tinNhan.map((t) => ({ vai: t.vai, noi_dung: t.noiDung })), boi_canh: boiCanhGuiAI(boiCanh) },
    })
    if (error) {
      // Hàm trả lỗi có thong_bao (hết lượt, sai định dạng...): đọc ra để hiện cho người dùng.
      const ctx = (error as { context?: Response }).context
      const loi = ctx && typeof ctx.json === 'function' ? await ctx.json().catch(() => null) : null
      return { ok: false, thongBao: loi?.thong_bao ?? 'Trợ lý chưa trả lời được, thử lại sau.' }
    }
    if (!data?.ok) return { ok: false, thongBao: data?.thong_bao ?? 'Trợ lý chưa trả lời được, thử lại sau.' }
    const traLoi = kiemTraTraLoi(data.du_lieu, boiCanh.ungVien, boiCanh.bangMon)
    return traLoi ? { ok: true, duLieu: traLoi } : { ok: false, thongBao: 'Trợ lý trả lời sai định dạng, thử hỏi lại.' }
  } catch {
    return { ok: false, thongBao: 'Mất kết nối, thử lại sau.' }
  }
}

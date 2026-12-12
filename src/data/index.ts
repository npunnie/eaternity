// Điểm vào duy nhất của lớp dữ liệu. Màn hình dùng: import { kho, ai } from '../data'
// Dùng Supabase khi đã cấu hình, ngược lại dùng bản lưu tạm trên trình duyệt.
// Khi B xong hàm scan-food: viết aiSupabase.ts (làm đúng giao diện AI), rồi đổi dòng `ai`.

import { isSupabaseConfigured, supabase } from '../lib/supabase'
import type { AI } from './ai'
import { taoAIGia } from './aiGia'
import { taoAISupabase } from './aiSupabase'
import type { Kho } from './kho'
import { taoKhoSupabase } from './khoSupabase'
import { taoKhoTam } from './khoTam'

export type { AI, CheDoQuetKho } from './ai'
export type { Kho } from './kho'
export { homNay } from './ngay'

export const kho: Kho =
  isSupabaseConfigured && supabase ? taoKhoSupabase(supabase) : taoKhoTam({ noiLuu: localStorage })
/** true khi chưa cấu hình Supabase: dữ liệu lưu trên trình duyệt, danh sách món là dữ liệu mẫu. */
export const luuTrenTrinhDuyet = !(isSupabaseConfigured && supabase)
export const ai: AI = isSupabaseConfigured && supabase ? taoAISupabase(supabase) : taoAIGia()

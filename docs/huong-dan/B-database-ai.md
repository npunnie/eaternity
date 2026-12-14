# Hướng dẫn cho B – Database và hàm AI

Viết lại ngày 9/12. Lịch chung: [docs/plan.md](../plan.md). B giữ các "chìa khóa" của dự án: đọc mục "Tra cứu: key và Supabase" cuối file.

## Đã xong (đến 9/12)

- Việc 1–3: 2 project Supabase (dev, prod), đăng nhập ẩn danh, Gemini key trong Secrets.
- Việc 4: 10 bảng, bật RLS.
- Việc 5: nạp bảng món (`foods.sql`).
- Việc 6 (phần code): `src/data/khoSupabase.ts` (PR #42). Link web chưa đọc được database: làm tiếp Việc 6 bên dưới.

## Lịch

- **Đến 10h30 ngày 12/12:** ôn thi; rảnh thì làm Việc 6 trước.
- **Chiều 12/12 – 13/12:** Việc 6 (làm đầu tiên), rồi Việc 7, Việc 8. Dán `recipes.sql` khi A gửi (A gửi 14/12: `supabase/seed/recipes.sql`, dev rồi prod, sau `foods.sql`).
- **14–16/12:** Việc 9 (`scan-menu`, rồi `scan-kho`). Tăng giới hạn đăng nhập trước 15/12.
- **17–18/12:** Việc 10.

## Việc 6 (làm trước, chiều 12/12): Cho link web đọc được database

Hiện tại link web báo "Không đọc được nhật ký. Thử tải lại trang." Code đã có (PR #42); thiếu phần cài đặt trên Supabase prod hoặc Vercel. Làm lần lượt, xong bước nào thử lại link web:

- **Xem lỗi thật:** mở link web → F12 → tab Console và Network, tải lại trang. Chụp dòng lỗi màu đỏ (không chụp key), gửi A hoặc dán cho Claude Code.
- **Vercel:** Settings → Environment Variables có `VITE_SUPABASE_URL` và `VITE_SUPABASE_PUBLISHABLE_KEY` của project **prod**, tick Production (Preview trỏ dev). Sửa xong phải Redeploy.
- **Supabase prod → Authentication → Sign In / Providers:** bật **Allow anonymous sign-ins**.
- **Supabase prod → SQL Editor:** đã chạy `supabase/migrations/20261209000000_init_schema.sql` (Table Editor thấy 10 bảng), rồi `supabase/seed/foods.sql` (bảng `foods` có 168 dòng).
- **Supabase prod → Authentication → URL Configuration:** Site URL là link web.
- Làm giống hệt trên project dev cho link preview.

Đúng khi: trên link web nhập hồ sơ, ghi 1 bữa, tải lại trang vẫn còn; ô tìm món có hơn 100 món.

## Việc 7: Hàm scan-food

- **Nhánh `feat/scan-food`.** Nhờ Claude Code đọc `supabase/functions/scan-food/prompt.md`, `vi-du.json` và `supabase/functions/tro-ly/index.ts` (hàm mẫu đã chạy: kiểm đăng nhập, CORS, gọi Gemini).
- **Chuỗi model dùng chung `supabase/functions/_shared/llm.ts`:**
  - thử lần lượt các model trong secret `LLM_CHAIN`, mỗi model chờ tối đa `LLM_TIMEOUT` giây;
  - gặp 429, 503, 404 hoặc hết giờ thì chuyển sang model kế; gặp 400, 401, 403 thì dừng ngay;
  - hết cả chuỗi: trả "AI đang bận, hãy chọn món từ danh sách".
- **Hàm `scan-food`:**
  - Nhận ảnh. Gửi Gemini ảnh kèm đoạn `DANH_SACH_MON:` (mỗi dòng một `ten_mon` của món `loai = mon_an`), dùng system prompt trong `prompt.md`.
  - Chỉ người đã đăng nhập (kể cả ẩn danh) được gọi. CORS chỉ cho localhost và link Vercel.
  - JSON sai định dạng thì coi là lỗi, không ghi vào database.
  - Ghi kết quả vào bảng `scans`. Cùng một ảnh gửi lại (cùng hash) thì trả kết quả đã lưu.
  - Giới hạn lượt gọi theo tài khoản, ví dụ 20 lần/giờ.
- **`src/data/aiSupabase.ts`:**
  - Gọi `scan-food`, đổi kết quả sang `MonAIDoan[]` bằng `kiemTraKetQuaScan` (`src/lib/scanFood.ts`); hàm đó trả null thì báo "chưa nhận ra, hãy chọn món từ danh sách".
  - Mọi lỗi trả `{ ok: false, thongBao }` bằng tiếng Việt; `laGia` là false.
  - Đổi dòng `ai` trong `src/data/index.ts`.
- **Deploy:** từ 14/12 tự deploy bằng GitHub Action (xem `00-chung.md` mục 4). Lệnh tay nếu cần: `supabase functions deploy scan-food` (dev, rồi prod sau khi PR merge).
- **Kiểm tra:** màn Chụp ảnh không còn nhãn giả lập, chụp 1 món thật ra đúng tên.
- **Nếu kịp:** đổi hàm `goiGemini` trong `tro-ly/index.ts` sang dùng `_shared/llm.ts`.

## Việc 8: Hàm uoc-tinh và goi-y-loc

Làm giống Việc 7: dùng `_shared/llm.ts`, kiểm JSON, giới hạn lượt gọi, CORS, chỉ người đã đăng nhập.

- **`uoc-tinh`:**
  - prompt và ví dụ ở `supabase/functions/uoc-tinh/`;
  - nhận `{ che_do: "phan", cac_phan }` hoặc `{ che_do: "what_if", cau }`;
  - một phần AI không hiểu trả `{ loi: "khong_hieu", ly_do }`.
- **`goi-y-loc`:**
  - prompt và ví dụ ở `supabase/functions/goi-y-loc/`;
  - nhận `{ cau, bua }`, trả bộ lọc;
  - trang web kiểm lại bằng `kiemTraBoLocAI`.
- **Thêm vào `aiSupabase.ts`:** hàm gọi 2 hàm này (A nối vào màn hình).
- **Deploy:** `supabase functions deploy uoc-tinh` và `supabase functions deploy goi-y-loc`.

## Việc 9 (14–16/12): Hàm scan-menu và scan-kho

Prompt đã có (12/12): `supabase/functions/scan-menu/` và `scan-kho/`, mỗi thư mục có `prompt.md` (đọc trước: đầu vào gửi Gemini ghi ở đầu file), `prompt.ts` (dùng trong `index.ts`), `vi-du.json`. Làm giống Việc 7 (copy `scan-food/index.ts` rồi sửa). Nguyên tắc: AI chỉ nhận diện hoặc chọn tên có sẵn; số dinh dưỡng và hạn dùng lấy từ bảng.

- **Phía trang web đã xong** (A, 12/12): `aiSupabase.ts` có `docMenu` và `quetKho`, kiểm JSON bằng `kiemTraKetQuaMenu`, `kiemTraKetQuaKho`. B chỉ cần viết `index.ts` cho 2 hàm.
- **Hàm nhận:** `scan-menu`: `{ anh_base64, mime_type }`; `scan-kho`: `{ anh_base64, mime_type, che_do }` (`hoa_don` | `anh_do_moi` | `kiem_ke`).
- **Hàm trả:** giống `scan-food`: `{ ok: true, du_lieu: <JSON của Gemini> }` hoặc `{ ok: false, thong_bao }`.
- **`scan-menu`:**
  - nhận ảnh menu, trả danh sách món kèm giá in trên menu (chỉ để hiện);
  - món khớp bảng món dùng số của bảng; món lạ kèm số ước tính (`la_uoc_tinh = true`).
- **`scan-kho`:**
  - một hàm, 3 chế độ: hóa đơn, ảnh đồ mới mua, kiểm kê tủ lạnh;
  - gửi kèm `CHE_DO` và danh sách nguyên liệu (`loai = nguyen_lieu`, `nhom` khác `co_san`) dạng `Tên | 1 phần = khau_phan (khau_phan_g g)`;
  - AI trả số phần theo khẩu phần, cùng đơn vị với `kho_lo.so_luong`;
  - chỉ ghi vào `kho_lo` sau khi người dùng xác nhận.
- **18h ngày 16/12:** hàm nào chưa chạy trên link web thì bỏ (`scan-kho` bỏ trước).

## Việc 10 (14–18/12): Giữ dữ liệu an toàn

- **Trước 15/12 (buổi người dùng thử):** Authentication → Rate Limits, tăng giới hạn tạo tài khoản ẩn danh (mặc định 30/giờ trên một IP; nhiều người dùng chung wifi sẽ bị chặn). Làm lại trước buổi pitch.
- **17/12:** xuất dữ liệu prod ra CSV (Table Editor → từng bảng → Export). Lưu vào Google Drive của nhóm, không commit.
- **15–18/12:** Supabase Free tạm dừng project nếu ít hoạt động khoảng 1 tuần. Trước buổi pitch, vào dashboard kiểm tra project đang chạy.

## Tra cứu: key và Supabase

- **2 project:**
  - `eaternity-dev`: để thử, dữ liệu rác thoải mái;
  - `eaternity-prod`: link demo; chỉ cập nhật sau khi PR được duyệt.
- **Gửi cho A:** `VITE_SUPABASE_URL` và publishable key (`sb_publishable_...`).
- **Không bao giờ dùng hay gửi:** secret key (`sb_secret_...`).
- **Gemini key chỉ nằm trong Supabase → Edge Functions → Secrets (`GEMINI_API_KEY`), cả dev và prod.**
  - Không đặt vào repo, nhóm chat, Google Docs, ảnh chụp màn hình.
  - Không đặt vào biến `VITE_` trên Vercel.
- **Chuỗi model (`LLM_CHAIN`, `LLM_TIMEOUT` trong Secrets):**
  - chỉ model miễn phí, chỉ một key, một project;
  - không xoay nhiều key để cộng dồn lượt gọi.
- **Key bị lộ:** AI Studio → xóa key → tạo key mới → cập nhật Secrets cả 2 project. Chỉ xóa file khỏi repo là không đủ.
- **Dữ liệu gửi qua Gemini gói miễn phí có thể được Google dùng:** nhắc người dùng không chụp ảnh có mặt người hoặc giấy tờ.

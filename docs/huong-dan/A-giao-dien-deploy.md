# Hướng dẫn cho A + C – Giao diện, deploy, prompt AI, công thức

Viết lại ngày 9/12. Từ 9/12 phần của C gộp vào đây: A làm cùng 1 bạn. Lịch chung: [docs/plan.md](../plan.md).

## Đã xong (đến 9/12)

- **Giao diện:** đủ màn hình phần chính, chạy bằng dữ liệu thật trên Supabase sau PR #42 (B).
- **Logic:** `src/lib/kho.ts`, `mealPicker.ts` (trọng số đã chốt), `diCho.ts`, `dinhDuongCongThuc.ts`.
- **Công thức:** `src/lib/nutrition.ts` có nguồn, kèm What-if (`tinhWhatIf`, `kcalSauSoNgay`).
- **Bảng món:** `supabase/seed/foods.csv` đạt kiểm tra, đã nạp vào database. Sửa bảng món: xem mục "Tra cứu" cuối file.
- **Prompt bản đầu:**
  - `supabase/functions/uoc-tinh/` (kèm 50 câu thử)
  - `goi-y-loc/` (kèm 20 câu thử)
  - `scan-food/`
  - Cả 3 chưa đo bằng AI thật.
- **Hàm kiểm JSON AI trả về:** `kiemTraBoLocAI` (`src/lib/goiYLoc.ts`), `kiemTraKetQuaScan` (`src/lib/scanFood.ts`).
- **Trợ lý chat:** trang `/tro-ly` và hàm `supabase/functions/tro-ly/` (PR #37, chờ duyệt).

## Quy tắc giao diện

- Chữ tiếng Việt gom vào `src/i18n/vi.ts`.
- Chỗ nào có số dinh dưỡng thì có dòng "Số liệu là ước tính, không thay thế tư vấn y tế."
- Làm cho máy tính trước (menu bên trái), rồi kiểm tra trên điện thoại (thanh điều hướng dưới).
- Ít chữ. Hướng dẫn để sau nút 💡. Phần dùng AI có dấu ✦.

## Việc 1 (chiều 12/12): Trợ lý chat chạy AI thật

**Xong 12/12:** Trợ lý đã chạy AI thật trên link web. Prompt bản v2 (giữ đúng bữa và loại món người dùng hỏi): sau khi merge, B deploy lại `tro-ly` (dev rồi prod).

**Sửa 14/12 (prompt v3):** Trợ lý nhận hồ sơ (cân nặng, mức vận động, mục tiêu) và trả lời theo đúng người dùng, không nói chung chung, không hỏi lại cân nặng. Sau khi merge, B deploy lại `tro-ly` (dev rồi prod). Thử: lưu Hồ sơ, gõ "1 ngày ăn 100g protein được ko". Đúng khi câu trả lời nhắc cân nặng hoặc mục tiêu protein của bạn. Lên thực đơn: Trợ lý xét món tự nấu từ Kho trước (đủ đồ, dùng đồ sắp hết hạn), thiếu đồ hoặc không hợp mới chọn ăn ngoài; lý do ghi rõ "dùng … trong Kho" hay "ăn ngoài". Cần bảng công thức (gói 7) mới có món tự nấu từ Kho. Thử: thêm Trứng gà, Cà chua vào Kho, gõ "Lên thực đơn hôm nay". Cân cả ngày: câu như "trưa ăn gà rán, gia giảm các bữa còn lại cho không lố calo" giữ món đã chọn và lên thêm các bữa còn lại (nhẹ hơn, nhiều đạm); bữa đã qua giờ mà chưa ghi thì hỏi "Bạn ăn sáng chưa?", Hỏi trước: nhờ lên thực đơn nhiều bữa hoặc cân cả ngày thì Trợ lý hỏi 3–5 câu trắc nghiệm trước (tự nấu hay ăn ngoài, đã ăn bữa đã qua giờ chưa, có tập không, món không ăn được…), mỗi câu có ô "Khác…" để tự gõ; bấm Gửi trả lời thì mới lên thực đơn theo đáp án. App quyết định khi nào phải hỏi (câu nhờ lên thực đơn hoặc cân cả ngày, chưa hỏi lần nào) và gửi `hoi_truoc` cho AI; AI vẫn không hỏi thì app tự hiện câu hỏi (sửa 14/12, sau khi thử trên prod thấy AI bỏ qua). Từ PR tốc độ (14/12): câu hỏi do app tự đặt, hiện ngay không gọi AI; chỉ gọi AI một lần sau khi gửi trả lời. Hàm AI tắt chế độ suy nghĩ của Gemini, mỗi model chờ tối đa 20 giây; AI quá tải thì Trợ lý hiện nút Thử lại.

**Sửa 15/12 (prompt v4, PR này):**
- Mâm từ Kho: bữa tự nấu không cần đúng một công thức. Trợ lý ghép 2–4 món đơn giản từ đồ đang có (ví dụ cơm trắng + bắp cải xào + trứng chiên), mỗi món có định lượng dễ đo kèm gam ("2 quả trứng (100 g)"). Món trùng bảng món lấy số của bảng; món chưa có thì AI ước tính, có dấu ✦.
- Ngày mai: câu có "mai" ("ngày mai", "trưa mai") thì tính đủ mục tiêu cả ngày và đủ các bữa, không nói "hôm nay còn 0 kcal". Hỏi tiếp ("món khác") vẫn tính cho ngày mai. Thẻ món ngày mai không có nút Ăn; Lên món thì thêm vào thực đơn ngày mai.
- Định lượng: món tự nấu (Gợi ý món, Trợ lý, Lên món, Đi chợ) ghi nguyên liệu dễ đo kèm gam ("4 muỗng canh (40 g)", "1 chén (150 g)") và so với Kho ("Kho có 4 quả", "thiếu 1 quả", "chưa có · đi chợ"). Lên món thì phần thiếu vào Đi chợ, Trợ lý báo "Cần mua …: đã vào Đi chợ".
- Hoàn tác: ghi món ở bất kỳ đâu (Nhật ký, Chụp ảnh, Menu quán, Gợi ý món, Trợ lý, Lên món) thì hiện thông báo có nút Hoàn tác trong 6 giây.
- Kho theo demo: Kho nhà mình, ô Nhập kho 3 kiểu, Luôn có, Chống lãng phí, lọc Sắp hết hạn. Trợ lý có nút Bắt đầu lại; Gợi ý món có link "Ngại lọc? Nhắn cho ✦ Trợ lý".
- Merge xong, GitHub Action tự deploy lại `tro-ly` lên prod.

**Sửa 15/12 (AI nhanh hơn, đọc log `tro-ly`):** log cho thấy `gemini-flash-latest` hay hết lượt (429) hoặc quá 20 giây; `gemini-flash-lite-latest` luôn trả 400 với cách tắt suy nghĩ cũ nên phải gọi lại 2 lần và chạy có suy nghĩ (6–7 giây); 23 giờ 15/12 cả hai model báo 503 (Google đông người dùng). Sửa trong `_shared/llm.ts`: thử thêm cách giảm suy nghĩ của Gemini 3 (`thinkingLevel: low`) và nhớ cách model nhận; 503 thì chờ 1,5 giây gọi lại 1 lần; mỗi lần gọi chờ tối đa 12 giây, cả lượt tối đa 25 giây; log ghi thời gian, số token. Merge xong Action deploy lại mọi hàm; xem Logs để lấy số giây trung bình cho pitch.

**Sửa 17/12 (feedback người test, dòng 1–5):** ✦ AI gợi ý món hiểu "ăn chay", "dưới N kcal" (lọc ít kcal, xếp ít kcal trước), "món khô" (cơm, bánh), câu kể đồ trong tủ (bật Nấu từ Kho); prompt `goi-y-loc` lên v3, và nếu AI trả bộ lọc trống mà câu có từ khóa rõ thì app tự lọc theo từ khóa. Nút "Nấu gì với đồ này?" ở Kho: món dùng đồ sắp hết hạn lên đầu. Merge xong Action tự deploy `goi-y-loc`.

**PR 83 (feedback dòng 8, 9, 11, đã merge):** ✦ Trợ lý prompt v5 trả lời câu "nếu… thì sao" (thay cơm bằng khoai lang, ăn thêm 300 kcal trong 90 ngày, bỏ bữa sáng, 16:8) và "món X bao nhiêu calo" bằng số ước tính (7.700 kcal ≈ 1 kg), không báo chưa hiểu. Nhật ký → "+ Thêm": gõ món không có trong danh sách (bánh xèo, bún mắm) thì hiện ô ✦ Tính kcal điền sẵn tên món và bữa, AI ước tính rồi ghi.

**Đổi màu 27/12 (theo tab 2 doc giao diện, chỉ đổi màu, không đổi bố cục):** bảng màu nằm ở `src/index.css` (`@theme`): chàm `brand` #293379 (menu trái, chữ nhấn), đỏ `cta` #B81817 (nút chính, + Ghi món), vàng `accent` #E5A300 (mục đang chọn, chip đã chọn, chữ đen), cam `orange` #EE7302, xanh `nutri` #A6AF32 (thanh tiến độ), xanh lá `leaf` #607829, chữ đen. Nền kem #FAF5E8 có sọc dọc rất nhạt cách 16 px. Icon đổi sang các màu trên; cành lá trang trí thay bằng rau củ quả phẳng ở 4 góc vùng nội dung (trên trái: cà chua, đậu, cành lá; trên phải: lá cải, ớt chuông, dưa leo; dưới trái: hành, củ cải, cà rốt; dưới phải: lá cải, cam, cà tím, chanh) trong `Decor.tsx`, chỉ hiện trên máy tính. Thêm nút mới: nút chính dùng `bg-cta hover:bg-cta-strong text-white`, nút đang chọn dùng `bg-accent text-ink`.

**Sửa 15/12 (khung và các màn theo demo, PR `feat/khung-demo`):**
- Khung: menu trái 210 px có nút "+ Ghi món"; điện thoại có thanh trên (ngày, Trợ lý, Hồ sơ) và thanh dưới có nút "+" ở giữa. Nút "+" mở bảng "Mình đã ăn gì?" (Chụp ảnh món, + 250 ml nước, gõ món, link Menu quán, Nhập Kho bằng ảnh, Thử "nếu…").
- Vị trí và cỡ nút theo demo ở Tổng quan, Nhật ký (4 bữa 2 cột, "+ Thêm", "Xóa"), Gợi ý món (tab Bữa này / Lên món, ô Bữa và Nấu từ Kho, lưới 3 cột), Chụp ảnh, Trợ lý, What-if (kết quả bên phải), Hồ sơ (nút Lưu bên phải). Hướng dẫn mỗi màn nằm sau nút 💡.
- Lên món: bấm món mở bảng "Nhà đã có gì? Bấm ô để đánh dấu"; ô đánh dấu "Có ở nhà" được thêm vào Kho, phần còn thiếu vào Đi chợ. Chọn hôm nay / ngày mai, bữa, rồi "Thêm vào thực đơn" hoặc "Nấu luôn".
- ✦ Tìm công thức: hàm mới `tim-cong-thuc` (prompt ở `supabase/functions/tim-cong-thuc/prompt.ts`). Gõ nguyên liệu ("khoai tây, phô mai"), AI trả 1–3 công thức có định lượng kèm gam. Công thức AI lưu trên máy (bảng recipes chỉ server ghi được). Nguyên liệu không có trong bảng món thì app báo "Nhớ tự mua", không vào Đi chợ.
- Nhắc đồ sắp hết hạn (Hồ sơ): Bật/Tắt, giờ 7:00 / 17:00 / 20:00, báo trước 1 hoặc 2 ngày, "Gửi thử thông báo". Chỉ nhắc khi app đang mở hoặc mở lại sau giờ nhắc, mỗi ngày 1 lần; chưa có Web Push từ server (bản sau).
- PR mở thì Action deploy `tim-cong-thuc` lên dev; merge thì lên prod.

1. Nhờ B hoặc người trong nhóm duyệt PR #37 (main đang khóa, cần 1 người duyệt), rồi merge.
2. Deploy hàm lên dev, sau đó lên prod. Thay `<ref>` bằng mã project:
   - `npx supabase login`
   - `npx supabase functions deploy tro-ly --project-ref <ref> --use-api` (từ 14/12 có GitHub Action tự deploy, xem `00-chung.md` mục 4)
3. Mở ✦ Trợ lý trên link web, gõ "trưa muốn ăn bún". Đúng khi: không còn dòng "AI giả lập", bữa trưa đổi sang món bún.
4. Báo người phụ giúp làm gói 8 (thử Trợ lý).

## Việc 2 (12–13/12): Nối AI thật vào màn hình

**Xong 12/12:** ô "Mình đã ăn gì?" ở Nhật ký đã gọi `uoc-tinh`; nút ✦ AI gợi ý ở Gợi ý món gọi `goi-y-loc` (lỗi thì lọc bằng từ khóa: `locTuKhoa` trong `src/lib/goiYLoc.ts`). Còn lại: B deploy `uoc-tinh`, `goi-y-loc` thì link web mới dùng AI thật.

Làm từng phần khi B xong hàm tương ứng.

- **Chụp ảnh (sau Việc 7 của B):** B viết `aiSupabase.ts` và đổi dòng `ai` trong `src/data/index.ts`. A kiểm tra màn Chụp ảnh:
  - không còn nhãn giả lập;
  - món lạ có nhãn ✦ AI ước tính, được sửa số trước khi lưu.
- **Ô chat ở nút + (sau Việc 8 của B):** phần không có trong bảng món gọi hàm `uoc-tinh`.
- **Nút ✦ AI gợi ý (sau Việc 8 của B):**
  - gọi hàm `goi-y-loc`, kiểm kết quả bằng `kiemTraBoLocAI`, đặt bộ lọc cho Gợi ý món;
  - lỗi thì tự lọc bằng từ khóa.

## Việc 3 (12–13/12): Màn What-if

**Xong 12/12:** trang `/what-if` (menu bên trái; điện thoại vào từ thẻ What-if ở Tổng quan). Biểu đồ vẽ bằng SVG, không thêm Recharts. Số cho biểu đồ: `src/lib/whatIfBieuDo.ts`.

- Người dùng chọn hoặc gõ một thay đổi, ví dụ "đổi trà sữa thành trà không đường, 5 lần/tuần".
- Câu gõ tay gọi `uoc-tinh` (chế độ `what_if`) để tách món cũ, món mới, số lần.
- Số tính bằng `tinhWhatIf` trong `nutrition.ts`.
- Biểu đồ trước–sau 30 ngày (Recharts) dùng `kcalSauSoNgay`.
- Ghi rõ: mô phỏng, không phải dự đoán y khoa.
- Kiểm tra số: −140 kcal/ngày × 30 ngày = −4.200 kcal.

## Việc 4 (13/12): Công thức nấu vào database

**Xong 14/12:** A viết luôn 37 công thức (`supabase/seed/recipes.csv`, đã tạo `recipes.sql`). Còn lại: B dán `recipes.sql` (bước 4). Sửa công thức sau này: sửa CSV rồi chạy lại bước 2.

Các bước gốc:
1. Sheet → tab Gói 7 → Tệp → Tải xuống → CSV. Lưu thành `supabase/seed/recipes.csv`.
2. Chạy `npm run recipes-sql`. Có lỗi thì script in theo số dòng trên Sheet: sửa trên Sheet, tải lại, chạy lại.
3. Hết lỗi thì có `supabase/seed/recipes.sql`. Mở PR gồm cả `recipes.csv` và `recipes.sql`.
4. B dán `recipes.sql` vào SQL Editor (dev rồi prod, sau `foods.sql`). Chạy lại nhiều lần được: công thức trùng tên được cập nhật, thực đơn đã lên không mất.
5. Đúng khi: Gợi ý món → Tự nấu có công thức; Nấu từ Kho báo "… món đủ đồ".

Yêu cầu ban đầu giữ dưới đây để đối chiếu.

- Bảng `recipes` đang trống, nên Tự nấu, Nấu từ Kho và Đi chợ chưa có công thức.
- Người phụ giúp viết công thức cho 37 món tự nấu (gói 7, Sheet chung).
- A nhờ Claude Code viết script giống `npm run foods-sql`: đọc CSV của gói 7, tạo `supabase/seed/recipes.sql` (recipes + recipe_ingredients, tìm `food_id` và `mon_id` theo tên).
- Script phải báo tên nguyên liệu không khớp bảng món.
- B dán file SQL vào SQL Editor (dev rồi prod).

## Việc 5 (phần C, 12–13/12): Prompt scan-menu và scan-kho

**Xong 12/12:** prompt bản v1, ví dụ và hàm kiểm JSON đã có (`supabase/functions/scan-menu/`, `scan-kho/`, `src/lib/scanMenu.ts`, `scanKho.ts`). Còn lại: đo bằng ảnh thật (Việc 6). Yêu cầu ban đầu giữ dưới đây để đối chiếu.

**Sửa 14/12 (scan-kho v2):** thử ảnh tủ lạnh thật thì AI chỉ ra 3 món và đổi củ cải trắng thành Khoai lang. Prompt v2: không bao giờ đổi sang thứ khác loại (không có thì null), kiểm kê quét từng ngăn và ghi cả đồ đóng gói, trái cây, đồ uống (không có trong danh sách thì hiện ở dòng "không nhập"), ước lượng cỡ thường (1 bắp cải khoảng 800 g). Sau khi merge, B deploy lại `scan-kho`.

Mỗi prompt lưu vào `supabase/functions/<tên hàm>/prompt.md` kèm `vi-du.json`, cùng dạng với `scan-food`. Nguyên tắc: AI chỉ nhận diện hoặc chọn tên có sẵn, không tự đưa số dinh dưỡng hay hạn dùng.

- **scan-menu:**
  - AI đọc chữ trên ảnh menu, trả danh sách món. Mỗi món có `ten_mon`, `gia` (nếu đọc được, chỉ để hiện), `ten_trong_danh_sach` (tên khớp bảng món, không khớp thì null).
  - Món không khớp kèm `uoc_tinh` như `scan-food`.
  - App xếp Nên chọn / Được / chưa hợp bằng Meal Picker. Món chưa hợp hiện lý do thay vì chê món (sửa 14/12): "Dư 170 kcal hôm nay", "Hơn bữa này 120 kcal", "Hơi ít, dễ đói", "Ít đạm"; không rõ lý do thì "Chưa hợp bữa này". Nhãn màu xám, không đỏ.
- **scan-kho**, 3 chế độ:
  - **Hóa đơn:** từng dòng hàng quy về tên nguyên liệu + số lượng + đơn vị (ví dụ 1 kg cà chua ≈ 8 quả); bỏ đồ không phải thực phẩm.
  - **Ảnh đồ mới mua:** đếm và ước lượng; thịt, cá luôn kèm độ tự tin thấp.
  - **Kiểm kê tủ lạnh:** số lượng nhìn thấy để app so với Kho.
  - Chỉ dùng tên nguyên liệu có trong bảng món (`loai = nguyen_lieu`). Mỗi dòng có độ tự tin 0–1. AI không đọc hạn in trên bao bì.
- Viết thêm hàm kiểm JSON trong `src/lib/` kèm test, giống `kiemTraKetQuaScan`.

## Việc 6 (phần C, 12–16/12): Đo AI, sửa prompt, số liệu cho pitch

- **Sửa 14/12 (uoc-tinh v2):** đo 20 món lạ với v1 thì trung vị lệch 13%, món nhỏ tính theo cái bị thấp, món tô, dĩa bị cao. v2 bắt AI ước gam 1 cái trước và lấy suất 1 người ở quán bình dân. Merge xong thì Action tự deploy; đo lại 20 món lạ trong `uoc-tinh/bo-thu.json` (gói 4, phần Món lạ) để có số cho pitch.
- Người phụ giúp thử prompt (gói 4, 5, 8; gói 6 đã gộp vào gói 4) và ghi vào Sheet kết quả.
- Mỗi tối, đọc bảng tổng hợp (gói 12). Sai lặp lại thì sửa `prompt.md`: tăng số phiên bản ở dòng đầu, mở PR.
- Chạy lại đúng bộ thử cũ để so sánh công bằng.
- Ghi kết quả vào bảng "Đo" trong từng `prompt.md`.
- **Số cho pitch:**
  - tỉ lệ `scan-food` đúng trên ảnh giữ riêng của gói 1 (món ưu tiên 1: đúng tên món, top 1 và top 3; món ưu tiên 2: đúng nhóm đạm);
  - % lệch kcal của món lạ;
  - tỉ lệ `goi-y-loc` hiểu đúng.
- Kiểm nguồn cột `so_ngay_bao_quan` trong bảng món; sai thì sửa theo mục "Tra cứu".

## Việc 7 (14–16/12): Màn Menu quán và Nhập Kho bằng ảnh

**Xong giao diện 12/12:** trang `/menu-quan` (nút 📷 ở Gợi ý món) và `/nhap-kho-anh` (nút 📷 ở Kho), chạy được với AI giả lập. Xếp nhãn: `src/lib/menuQuan.ts`. Còn lại: B viết 2 hàm Supabase (Việc 9 của B), rồi thử trên link web.

**Sửa 14/12 (sửa tay khi nhập Kho bằng ảnh):** bảng Kiểm lại cho đổi nguyên liệu bằng danh sách chọn (AI nhầm thì sửa, hạn dùng tính lại), nút **+ Thêm món** để tự thêm thứ AI sót, đồ AI thấy mà không có trong danh sách hiện thành nút "+ tên" để thêm rồi chọn nguyên liệu. Chế độ Tủ lạnh ghi "thử nghiệm". **18h ngày 16/12:** đo bằng ảnh tủ lạnh thật (gói 3); đúng dưới khoảng một nửa số món thì ẩn chế độ Tủ lạnh, giữ Hóa đơn và Đồ mới mua.

- **Menu quán:**
  - nút trong Gợi ý món: chụp menu, ra danh sách món kèm nhãn Nên chọn / Được / lý do chưa hợp (dư kcal, ít đạm…);
  - bấm một món thì ghi vào Nhật ký hoặc lên món.
- **Nhập Kho bằng ảnh:**
  - nút trong Kho, chọn 1 trong 3 chế độ;
  - bảng xác nhận: bỏ dòng sai, sửa số lượng và hạn dùng; dòng AI không chắc có cảnh báo;
  - chỉ ghi vào Kho sau khi người dùng bấm xác nhận.
- 18h ngày 16/12 chưa chạy trên link web thì bỏ (bỏ Nhập Kho bằng ảnh trước).

## Việc 8 (mỗi PR): Deploy và duyệt

- **Mỗi PR:**
  - Vercel để lại link xem thử. Ghi bước kiểm tra (thao tác | đúng khi thấy) trong mô tả PR.
  - Chờ Vercel báo thành công.
- **Duyệt PR của B:** Files changed → Review changes → Approve.
- **Deploy lỗi:** Vercel → Deployments → bản lỗi → Build Logs, dán đoạn lỗi cho Claude Code.
- **Đổi biến môi trường trên Vercel:** phải deploy lại mới có hiệu lực.

## Tra cứu

- **Sửa bảng món:**
  1. Sửa trong tab Mẫu của Sheet món.
  2. Tải tab đó về dạng CSV, chép đè `supabase/seed/foods.csv`.
  3. Chạy `npm run check-foods`, rồi `npm run foods-sql`.
  4. Mở PR; B dán `supabase/seed/foods.sql` vào SQL Editor.
- **Chạy code trên máy:**
  - `git clone https://github.com/npunnie/eaternity`, `cd eaternity`, `npm install`, `npm test`
  - cần Node 22.18 trở lên.
- **Bạn cùng làm phần C không có Claude Code:** dùng trợ lý AI trong VS Code (Copilot Free hoặc Gemini Code Assist).
  - Đính kèm `docs/huong-dan/00-chung.md` và file này.
  - Nói "Tôi làm phần C, đang ở Việc ___, hướng dẫn từng bước".
- **Thử prompt không cần code:** AI Studio, cách làm ở [phu-giup.md](phu-giup.md), mục "Cách thử prompt trên AI Studio".

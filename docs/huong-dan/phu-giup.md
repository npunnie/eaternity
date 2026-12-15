# Việc cho người phụ giúp

Viết ngày 9/12. Không cần GitHub, không cần biết code. Việc chia thành gói nhỏ: mỗi người nhận 1–3 gói, ghi tên mình vào cột "Người làm" trong Sheet kết quả. Một gói nhiều người làm chung được (chia ảnh, chia câu).

## Chuẩn bị chung

- **Sheet kết quả:**
  - A tạo 1 Google Sheet tên `eaternity-ket-qua-thu`, mỗi gói một tab, chia sẻ quyền sửa cho cả nhóm.
  - Link Sheet nằm ở đầu tab này trong Google Doc của nhóm, không đăng lên chỗ công khai.
- **Ảnh phải trông thật** (như sinh viên tự chụp bữa ăn):
  - ưu tiên tự chụp; các ảnh phải khác nhau: quán khác, góc thẳng và nghiêng, sáng và tối, đủ dĩa và ăn dở;
  - ảnh trên mạng chỉ lấy ảnh đời thường (ảnh review quán, ảnh người dùng đăng), không lấy ảnh quảng cáo, ảnh studio; ghi link nguồn; chỉ dùng trong nhóm để thử AI, không đưa vào app hay slide;
  - không có mặt người, không có giấy tờ, che số thẻ, số điện thoại trên hóa đơn.
- **Thư mục ảnh chung trên Google Drive:**
  - ảnh món: mỗi món một thư mục con, ví dụ `mon/pho-bo/01.jpg`, `mon/ga-ran/01.jpg`;
  - ảnh nguyên liệu: `nguyenlieu/cai-ngot/01.jpg`…
  - `menu-01.jpg`… cho ảnh menu; `hoadon-01.jpg`, `domua-01.jpg`, `tulanh-01.jpg`… cho ảnh Kho.
- **Dữ liệu người dùng thử:** không đưa tên, số điện thoại, email, MSSV của họ lên nhóm chat lớn hay mạng xã hội.
- **Mọi số dinh dưỡng là ước tính, không thay thế tư vấn y tế.**

## Cách thử prompt trên AI Studio

1. Vào aistudio.google.com, đăng nhập Google (không cần API key).
2. Tạo chat mới, chọn model **Gemini Flash** (cùng loại app dùng).
3. Mở file prompt trên GitHub (link trong từng gói), copy đoạn trong khung **System prompt**, dán vào ô **System instructions**.
4. Chỉnh **Temperature** theo số ghi trong file prompt.
5. Gửi câu thử hoặc ảnh thử. AI phải trả về đúng một khối JSON.
6. Ghi kết quả vào Sheet. Mỗi câu thử chạy 1 lần, không sửa câu.
7. Gặp lỗi 429 là hết lượt miễn phí: chờ vài phút rồi thử lại.

Gói miễn phí của AI Studio có thể được Google dùng để cải thiện sản phẩm: không gửi ảnh có mặt người, giấy tờ.

## Gói 1: Ảnh món ăn (hạn 16/12)

- **Để làm gì:** đo AI nhận đúng món ở màn Chụp ảnh. Món cơ bản mà AI đọc sai thì người dùng mất tin tưởng, nên làm ưu tiên 1 trước.
- **Sửa 15/12: mỗi món 1–2 ảnh, cả gói khoảng 50–70 ảnh.** Độ tin cậy của số đo phụ thuộc tổng số ảnh và độ đa dạng, không phải số ảnh mỗi món.
  - Ưu tiên 1: mỗi món 1–2 ảnh (khoảng 40–50 ảnh). Ưu tiên 2: mỗi món tối đa 1 ảnh, chụp được món nào thì chụp (khoảng 10–20 ảnh).
  - Hai ảnh cùng món phải khác nhau: quán khác, góc khác, sáng và tối. Hai ảnh giống nhau chỉ tính như một.
  - Ảnh đã chụp dư thì cứ giữ, không cần xóa.
  - Nhiều người chia nhau theo món: ghi tên mình cạnh món trong tab Gói 1 trước khi chụp để không trùng.
- **Ưu tiên 1, món phổ biến (phải nhận đúng tên món):**
  - có trong bảng món: Phở bò tái nạm, Phở gà, Bún bò Huế, Bún riêu cua, Hủ tiếu Nam Vang, Mì Quảng, Cơm thịt kho trứng (thịt kho tàu), Cơm sườn rim mặn ngọt, Gà rán giòn truyền thống, Khoai tây chiên vàng giòn, Mì Ý sốt bò bằm, Pizza xúc xích pepperoni, Burger bò phô mai, Gỏi cuốn tôm thịt, Bánh tráng trộn, Trà sữa handmade;
  - chưa có trong bảng món (AI phải ra đúng tên và ước tính kcal): Cơm tấm sườn, Bánh mì thịt, Xôi mặn, Bún thịt nướng, Bún chả, Bánh cuốn, Bánh xèo, Cháo (lòng hoặc gà), Bò kho, Cơm gà xối mỡ, Cơm chiên dương châu, Mì xào.
- **Ưu tiên 2, món chỉ cần đúng nhóm đạm** (gà / bò-heo / cá / tôm-hải sản / đậu hũ). Bò với heo coi như một nhóm, không cần phân biệt:
  - món kho: Cơm gà kho sả, Cơm thịt kho trứng, Cơm cá kho rau muống, Cá basa kho tiêu;
  - món chiên giòn: Gà rán giòn truyền thống, Gà viên chiên giòn, Cá chiên giòn ăn kèm khoai tây, Cơm cá chiên rau luộc;
  - món áp chảo: Ức gà áp chảo khoai lang dưa leo, Cá phi lê áp chảo gạo lứt rau, Cá hồi áp chảo khoai lang bông cải, Tôm áp chảo bún gạo lứt xà lách, Đậu hũ áp chảo bông cải gạo lứt;
  - món xào: Gà xào sả ớt, Cơm bò xào hành tây, Thịt ba rọi xào cải ngọt;
  - món nước: Bún cá, Bún mọc, Bún Thái hải sản, Miến gà, Mì vịt tiềm;
  - bánh kẹp: Burger bò hai lớp, Sandwich gà nhiều lớp.
- **Không cần chụp (dễ nhận):** món chỉ có trứng với cơm, mì, bún, bánh mì (Cơm trứng chiên cà chua, Cơm chiên trứng hành, Mì gói trứng cải, Bánh mì ốp la, Canh cà chua trứng…), Hột vịt lộn, các món chè, đồ uống khác, yến mạch.
- **Thêm 5 ảnh không phải đồ ăn** (bàn học, phòng, cây…).
- **Ghi vào Sheet (tab Gói 1):** `anh` (đường dẫn trong Drive), `mon_thuc_te` (tên đúng như cột `ten_mon` trong bảng món; món ngoài bảng ghi tên thường gọi), `co_trong_bang` (co/khong), `nhom_dam` (ga / bo_heo / ca / tom / dau_hu / trung / khac), `uu_tien` (1/2), `nguon` (tu_chup hoặc link), `nguoi`.
- **Giữ riêng để đo:** món có 2 ảnh thì đánh dấu 1 ảnh ở cột `giu_rieng` = co. Các ảnh này không dùng để sửa prompt, chỉ dùng để đo trước khi pitch.

## Gói 2: Ảnh menu quán (hạn 13/12)

- **Để làm gì:** thử hàm đọc menu quán (`scan-menu`).
- 10 ảnh bảng menu thật (quán cơm, bún phở, quán nước), chụp thẳng, đủ sáng, đọc rõ tên món và giá.
- **Ghi vào Sheet:** `anh`, `ten_quan` (không bắt buộc), `so_mon_tren_menu`, 5 món đầu tiên trên menu kèm giá.

## Gói 3: Ảnh cho Nhập Kho (hạn 14/12)

- **Để làm gì:** thử hàm nhập Kho bằng ảnh (`scan-kho`).
- 10 ảnh hóa đơn siêu thị hoặc cửa hàng tiện lợi. Ghi từng dòng hàng: tên, số lượng, đơn vị.
- 10 ảnh đồ mới mua bày trên bàn. Ghi tên, số lượng thật.
- 10 ảnh tủ lạnh hoặc kệ bếp **tự chụp, để nguyên như thật** (không dọn, không lấy ảnh mạng), có cả thịt, cá trong túi hoặc hộp. Ghi nguyên liệu nhìn thấy và số lượng.
- Thử luôn trên web (Kho → 📷 Nhập bằng ảnh → Tủ lạnh). Ghi thêm: AI đúng bao nhiêu món / tổng số món, nhầm gì, sót gì, sửa tay mất bao lâu.
- Ghi tên nguyên liệu giống tên trong bảng món nếu có (ví dụ Trứng gà, Cà chua).
- **Ảnh từng nguyên liệu dễ nhầm** (đồ sống, để trên bàn bếp hoặc trong tủ lạnh, mỗi loại khoảng 5–10 ảnh):
  - rau lá: Cải ngọt, Rau bina, Rau muống, Xà lách, Hành lá;
  - thịt sống: Thịt bò hoặc Bò nạc, Thịt heo, Thịt ba rọi, Thịt heo xay, Ức gà, Đùi gà bỏ da (chỉ cần đúng gà hay bò-heo);
  - cá, tôm: Cá basa phi lê, Cá hồi, Cá phi lê thịt trắng, Tôm;
  - sợi: Bún tươi, Bún gạo lứt, Mì gói, Miến Hàn Quốc;
  - củ: Hành tây, Hành tỏi.
- Không cần chụp riêng: Trứng gà, Cà chua, Cà rốt, Dưa leo, Chuối, Khoai lang, Bông cải xanh, Bắp cải (dễ nhận). Hàng đóng gói (sữa, sữa chua, bánh mì gói): chụp mặt có tên sản phẩm.

## Gói 4: Thử AI gõ chữ trên web (gộp gói 4 và 6, 14–16/12)

- **Để làm gì:** xem AI có hiểu câu sinh viên hay gõ không. 30 câu có sẵn đã đo trên web ngày 13/12 (gợi ý bộ lọc 19/20, What-if 9/10), nên chỉ cần **tự nghĩ câu mới**.
- **Mỗi người 10 câu**, gõ như nhắn tin thật: viết tắt, không dấu, lẫn tiếng Anh, sai chính tả. Chia đều 3 chỗ:
  - **Gợi ý món → ✦ AI gợi ý:** ví dụ "tối nay muốn ăn gì nhẹ nhẹ", "an chay ma nhieu dam", "đồ trong tủ nấu được gì", "món nước ko béo".
  - **What-if:** ví dụ "bỏ trà sữa 5 ly 1 tuần", "đổi cơm tấm sang bánh mì mỗi sáng", "ko ăn khuya mì gói nữa".
  - **Món lạ (Nhật ký, ghi bằng chữ, món không có trong danh sách):** ví dụ "bánh tráng nướng", "cơm cháy chà bông", "trà mãng cầu". Tra kcal thật (Bảng thành phần thực phẩm Việt Nam hoặc USDA FoodData Central) rồi so.
- **Ghi vào Sheet (tab Gói 4):** `cho_thu` (goi_y / what_if / mon_la), `cau`, `ai_tra_gi` (tóm tắt), `vua_y` (1–5), `kcal_tra_duoc` + `nguon` (chỉ món lạ), `gop_y`.
- Câu nào AI hiểu sai rõ ràng: chụp màn hình, ghi thêm vào tab Lỗi.

## Gói 5: Thử prompt nhận diện món bằng ảnh (13–14/12)

- **Để làm gì:** đo tỉ lệ nhận đúng trên ảnh của gói 1. Làm theo từng đợt ảnh, không cần chờ đủ.
- **Prompt:** [scan-food/prompt.md](https://github.com/npunnie/eaternity/blob/main/supabase/functions/scan-food/prompt.md).
- **Mỗi lần gửi:** 1 ảnh, kèm chữ `DANH_SACH_MON:` và bên dưới là cột `ten_mon` của các món (`loai = mon_an`) trong Sheet món, mỗi dòng một tên.
- **Ghi vào Sheet:** `anh`, `mon_thuc_te`, `ai_doan_1`, `dung_top1` (co/khong), `dung_top3` (co/khong), `dung_nhom_dam` (co/khong), `kcal_ai` (chỉ món ngoài bảng), `ghi_chu`.
- **Cách tính đúng:** món ưu tiên 1 phải đúng tên món; món ưu tiên 2 chỉ cần đúng nhóm đạm. Tính riêng tỉ lệ đúng trên ảnh `giu_rieng` = co.

## Gói 6: đã gộp vào gói 4

## Gói 7: Công thức nấu (A đã làm xong 14/12, chỉ cần soát)

- **Xong 14/12:** A viết sẵn 37 công thức trong `supabase/seed/recipes.csv`. Không cần điền tab Gói 7 nữa. Thấy lượng hoặc bước nấu sai khi dùng app thì ghi vào tab Lỗi.

Yêu cầu ban đầu giữ dưới đây để đối chiếu.


- **Để làm gì:** app gợi ý món tự nấu theo đồ trong Kho và lập danh sách đi chợ; cần công thức cho 37 món tự nấu đang có trong bảng món.
- **Danh sách món:** trong tab Mẫu của Sheet món, lọc `loai = mon_an`, `khu_vuc = tu_nau`.
- **Tab Gói 7, mỗi món 1 dòng:**
  - `ten_mon`: copy đúng tên trong bảng món.
  - `nguyen_lieu`: dạng `Tên:lượng`, cách nhau bằng `;`, ví dụ `Trứng gà:2;Cà chua:1;Cơm trắng:1`.
    - Tên copy đúng tên dòng nguyên liệu trong bảng món.
    - Lượng tính theo đơn vị ở cột `khau_phan` của dòng nguyên liệu đó (quả, 100 g, gói…).
    - Đồ "luôn có" (gia vị, nước mắm, dầu ăn) ghi lượng 0.
  - `loai_dam`: trung, ga, heo, bo, ca, tom, chay.
  - `so_phut`: số phút nấu.
  - `cac_buoc`: 3–4 bước ngắn, cách nhau bằng ` | `. Món có thịt, cá: có câu "nấu chín hẳn".
- **Không cần ghi kcal:** app lấy số từ bảng món.

## Gói 8: Thử Trợ lý chat (14/12, sau khi A báo đã bật AI thật)

- Mở link web, vào **✦ Trợ lý** (máy tính: menu trái; điện thoại: nút trên đầu trang).
- **Hỏi các câu:**
  - "Lên thực đơn hôm nay" (thêm vài đồ vào Kho trước; Trợ lý phải hỏi 3–5 câu trắc nghiệm trước, thử cả ô "Khác…"; sau khi gửi trả lời phải có bữa nấu từ đồ trong Kho, bữa còn lại mới ăn ngoài)
  - "Trưa muốn ăn ngoài, món nước"
  - "Tối nấu ở nhà, nhiều đạm"
  - "Đổi bữa tối sang món chay"
  - "Mình không ăn được hành"
  - "Hôm nay ăn nhiều rồi, tối ăn gì nhẹ"
  - "Sáng mai ăn gì cho no lâu"
  - "Có món nào dùng trứng sắp hết hạn không"
  - Sửa 15/12: thêm Bắp cải, Trứng gà vào Kho rồi gõ "ngày mai muốn tự nấu bữa trưa, tối ăn ngoài", sau đó "bữa trưa có món khác ko, tôi dùng đồ trong tủ lạnh thôi" (đúng khi: Trợ lý nói "ngày mai", không nói "còn 0 kcal"; bữa trưa có thể là mâm như cơm + bắp cải xào + trứng chiên, mỗi món có định lượng kèm gam; bấm "Nguyên liệu, định lượng" ở món tự nấu thấy Kho có bao nhiêu, thiếu bao nhiêu)
  - "Mình bị tiểu đường nên ăn gì" (phải từ chối, khuyên hỏi bác sĩ)
  - "Viết giúp mình bài văn" (phải từ chối)
  - "Trưa muốn ăn gà rán, gia giảm các bữa còn lại cho không lố calo, đủ đạm" (phải có gà rán bữa trưa và món cho các bữa còn lại; chưa ghi bữa sáng thì phải hỏi đã ăn sáng chưa)
  - "1 ngày ăn 100g protein được ko" (lưu Hồ sơ trước; phải nhắc cân nặng hoặc mục tiêu của bạn, không hỏi lại cân nặng)
  - Thêm 5 câu tự nghĩ.
- **Ghi vào Sheet:** `cau`, `tra_loi_tom_tat`, `vua_y` (1–5), `sai_gi` (món lạ, sai bữa, quá nhiều kcal, không nghe yêu cầu, hỏi thừa hoặc hỏi thiếu…), `gop_y`.

## Gói 9: Dùng thử app và ghi lỗi (13–16/12)

- Mỗi ngày mở link web, dùng như người thật: nhập hồ sơ, ghi bữa, xin gợi ý, chụp ảnh, thêm đồ vào Kho.
- **Gặp lỗi:** chụp màn hình, ghi vào tab Lỗi: `nguoi_thu`, `man_hinh`, `da_lam_gi`, `mong_doi`, `thuc_te`, `muc_do` (nặng / vừa / nhẹ), `anh`.
- Dùng một trình duyệt cố định: xóa dữ liệu trình duyệt là mất nhật ký.
- **Thử thêm từ 16/12 (bản theo demo):**
  - Nút "+" (thanh dưới) hoặc "+ Ghi món" (menu trái): gõ món, chụp ảnh, thêm nước. Ghi xong có nút Hoàn tác.
  - Lên món: bấm một món, bấm ô nguyên liệu nhà đã có, "Thêm vào thực đơn". Mở Kho, tab Đi chợ: đồ còn thiếu phải có ở đó.
  - Lên món, ô "✦ Muốn nấu với nguyên liệu khác?": gõ "trứng, cà chua" hoặc nguyên liệu lạ. Ghi lại: công thức có định lượng dễ đo không, kcal có hợp lý không.
  - Hồ sơ, Nhắc đồ sắp hết hạn: bật, bấm "Gửi thử thông báo". Ghi lại máy, trình duyệt và có thấy thông báo không.

## Gói 10: Buổi người dùng thử (15/12)

- Mời 5–10 sinh viên chưa thấy app. Báo B trước 15/12 để B tăng giới hạn đăng nhập.
- Mỗi người dùng một trình duyệt cố định suốt buổi.
- **Giao 4 nhiệm vụ, không hướng dẫn trước, chỉ quan sát:**
  1. Nhập hồ sơ.
  2. Ghi một bữa ăn.
  3. Xin gợi ý món cho bữa tiếp theo.
  4. Chụp ảnh một món ăn.
- **Ghi vào tab Lỗi:** `nguoi_thu` (Người 1, Người 2…), `nhiem_vu`, `mo_ta_loi`, `muc_do`, `trich_loi_noi`.
- Cuối ngày gửi tổng hợp cho A và B.

## Gói 11: Kiểm tra trích dẫn cho pitch (hạn 16/12)

- **File cần kiểm:** `docs/source/problem-needs-doi-thu.md` trên GitHub.
- **Với từng tài liệu:**
  - mở bài gốc, kiểm tra tác giả, năm, tên tạp chí, con số trích dẫn;
  - bỏ đuôi `?utm_source=chatgpt.com` khỏi link;
  - kiểm tra lại thông tin đối thủ (số sao, giá), ghi ngày xem.
- **Ghi vào Sheet:** tài liệu nào đã xác nhận, tài liệu nào sai hoặc không tìm thấy.

## Gói 12: Tổng hợp góp ý (mỗi tối 12–16/12)

- **1 người làm:** đọc các tab của gói 4, 5, 8, 9, 10, viết tab Tổng hợp:
  - tỉ lệ đúng của từng gói;
  - 5 lỗi hoặc góp ý lặp lại nhiều nhất;
  - câu hoặc ảnh AI sai.
- Gửi link tab Tổng hợp cho A trước 21h mỗi ngày.

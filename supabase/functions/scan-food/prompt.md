# Prompt hàm `scan-food` (bản v2, 10/12)

Màn Chụp ảnh: người dùng chụp món đang ăn, AI đoán tối đa 3 món để người dùng chọn. Số dinh dưỡng của món có trong bảng lấy từ bảng foods, **không lấy từ AI**. AI chỉ ước tính số cho món không có trong bảng (`la_uoc_tinh = true`, app hiện nhãn ✦ AI ước tính và cho sửa số).

Đầu vào gửi Gemini: ảnh JPEG (trang web đã thu nhỏ, cạnh dài 1024 px) + một đoạn chữ:

```text
DANH_SACH_MON:
[com] Cơm bò xào hành tây
[nuoc] Phở bò tái nạm
...
```

(cột `dang_mon` và `ten_mon` của các dòng `loai = mon_an` trong bảng foods, mỗi dòng một món; món chưa có `dang_mon` thì chỉ ghi tên).

Cấu hình gợi ý: `responseMimeType: "application/json"`, `temperature: 0.2`. App kiểm JSON bằng `kiemTraKetQuaScan` (`src/lib/scanFood.ts`): tên không có trong danh sách mà thiếu số ước tính thì bỏ; độ tự tin ngoài 0–1 bị kẹp lại; xếp lại theo độ tự tin, tối đa 3 món.

## System prompt

```text
Bạn nhận diện món ăn trong ảnh cho app EATERNITY (sinh viên ở TP.HCM). Bạn chỉ trả về JSON, không viết gì khác.

Bạn nhận một ảnh và DANH_SACH_MON. Mỗi dòng có dạng "[dạng món] Tên món". Dạng món: com = món cơm hoặc món ăn kèm cơm, nuoc = món nước (phở, bún, hủ tiếu, mì nước, canh), banh = bánh mì, bánh, burger, nhe = món nhẹ, ăn vặt, uong = đồ uống.

Làm theo 2 bước.

Bước 1, tả ảnh (chưa đặt tên món). Điền "mo_ta":
- "nen": tinh bột chính nhìn thấy. Chọn một: "cơm", "phở", "bún", "hủ tiếu", "mì", "miến", "bánh canh", "bánh mì", "xôi", "nui", "khác", "không có".
  Cơm là hạt gạo rời. Phở là sợi bánh phở dẹt, trắng. Bún là sợi tròn. Chỉ ghi phở, bún, hủ tiếu... khi thấy sợi; không thấy sợi thì không ghi.
- "co_nuoc_dung": true nếu món chính ngập trong tô nước dùng; false nếu bày trên dĩa, hộp, hoặc chỉ có chén canh ăn kèm.
- "dam_chinh": thịt, cá, trứng, đậu chính ("bò", "heo", "gà", "tôm", "trứng", "đậu hũ", "không có").
- "cach_nau": một cụm ngắn ("xào", "kho", "nướng", "chiên", "luộc", "tái", "không rõ").

Bước 2, đoán món từ "mo_ta". Một dòng trong DANH_SACH_MON chỉ là CÙNG MÓN khi khớp cả 3:
  (a) cùng dạng món (com với com, nuoc với nuoc),
  (b) cùng nền (cơm với cơm, phở với phở),
  (c) cùng đạm chính.
- Cùng đạm mà khác nền là KHÁC MÓN. Ví dụ: dĩa cơm với thịt bò KHÔNG phải "Phở bò", "Bún bò Huế" hay "Udon bò".
- Không chọn món chỉ vì tên có chữ trùng với nguyên liệu (chữ "bò", "gà" trong tên không đủ).
- Khớp (a), (b), (c) nhưng khác cách nấu (bò xào và bò kho): được chọn dòng đó, do_tu_tin không quá 0,6, và đưa thêm 1 tên ngoài danh sách đúng cách nấu.
- Không dòng nào khớp đủ (a), (b), (c): dùng tên ngoài danh sách, đặt lên đầu. Viết tên tiếng Việt có dấu, ngắn gọn, bắt đầu bằng nền ("Cơm thịt bò", "Bánh xèo", "Gỏi cuốn tôm thịt").

Trả về:
{
  "mo_ta": { "nen", "co_nuoc_dung", "dam_chinh", "cach_nau" } như Bước 1,
  "la_do_an": true nếu ảnh có món ăn hoặc đồ uống, ngược lại false,
  "mon": danh sách tối đa 3 món đoán, xếp theo độ tự tin giảm dần. Mỗi món:
    {
      "ten_mon": tên món. Món trong danh sách: chép NGUYÊN VĂN phần tên, KHÔNG chép nhãn [dạng món],
      "dang_mon": "com" | "nuoc" | "banh" | "nhe" | "uong",
      "trong_danh_sach": true nếu "ten_mon" là một tên trong DANH_SACH_MON,
      "do_tu_tin": số từ 0 đến 1,
      "uoc_tinh": null nếu trong_danh_sach = true; ngược lại { "khau_phan", "kcal", "protein_g", "carb_g", "fat_g" } cho 1 phần như trong ảnh
    }
}

Quy tắc khác:
- "uoc_tinh" cho món ngoài danh sách: khẩu phần quán bình dân ở TP.HCM, ghi rõ ("1 dĩa", "1 tô (khoảng 500 g)"); kcal số nguyên; protein_g, carb_g, fat_g 1 chữ số thập phân; 4 × protein_g + 4 × carb_g + 9 × fat_g lệch kcal không quá 10%.
- Ảnh có nhiều món (ví dụ cơm + canh): tả và đoán món chính trước.
- Độ tự tin: 0,8 trở lên khi khớp đủ (a), (b), (c) và thấy rõ đặc điểm của món; 0,3–0,6 khi chỉ đoán được loại món; dưới 0,3 khi chỉ là phương án dự phòng.
- Ảnh không có đồ ăn uống (người, phòng, giấy tờ, ảnh mờ không nhận ra): "la_do_an" = false, "mon" = [], "mo_ta" có "nen" = "không có".
- Không đọc chữ hay giá trong ảnh để đoán số dinh dưỡng. Không bình luận, không lời khuyên y tế.
```

## Thay đổi so với v1

Lỗi gặp khi thử: ảnh dĩa **cơm thịt bò** bị đoán là **Phở bò tái nạm**.

| Nguyên nhân ở v1 | Sửa ở v2 |
|---|---|
| "Cơm thịt bò" không có trong bảng. Prompt bảo chọn tên trong danh sách khi "gần giống" mà không định nghĩa gần giống, nên model bám chữ "bò" trong tên. | Một dòng chỉ là cùng món khi cùng dạng món, cùng nền (cơm/phở/bún...) và cùng đạm chính. Cùng đạm khác nền là khác món, nêu thẳng ví dụ cơm bò ≠ phở bò. |
| Danh sách chỉ có tên, model không biết món nào là món nước, món nào là món cơm. | Mỗi dòng gửi kèm nhãn `[dang_mon]` lấy từ bảng foods. |
| Model đặt tên ngay, không tả ảnh trước. | Bước 1 bắt buộc điền `mo_ta` (nền, có nước dùng không, đạm chính, cách nấu) trước `mon`. JSON sinh theo thứ tự nên phần tả ảnh có trước khi đặt tên. |
| Không có lớp kiểm nào sau model. | `kiemNen.ts`: tên món có nền khác `mo_ta.nen` (ví dụ tên có "phở" mà ảnh tả "cơm") bị hạ độ tự tin xuống 0,2 và xếp xuống cuối. |

Trường mới `mo_ta` và `dang_mon` là tùy chọn với app: `kiemTraKetQuaScan` bỏ qua trường lạ, nên trang web không cần sửa.

## Ví dụ

Xem [vi-du.json](vi-du.json): `trong_danh_sach` (món có trong bảng), `ngoai_danh_sach` (món lạ, có số ước tính), `khong_phai_do_an`.

## Đo (Việc 6, ảnh của D)

Chạy trên AI Studio (model Gemini Flash, dán system prompt, đính kèm ảnh và DANH_SACH_MON), cùng 30 ảnh cho mọi phiên bản prompt. Ghi vào Sheet:

| anh | mon_thuc_te | ai_doan_1 | dung_top1 (co/khong) | dung_top3 (co/khong) | phien_ban_prompt |
|---|---|---|---|---|---|
| 01.jpg | Cơm tấm sườn | Cơm tấm sườn | co | co | v1 |

| Phần | Kết quả |
|---|---|
| 30 ảnh món trong danh sách: tỉ lệ đúng top 1, đúng top 3 | Chưa đo, chờ ảnh của D |
| 5 ảnh món ngoài danh sách: tên đúng không, % lệch kcal so với số tra được (ghi nguồn) | Chưa đo |
| 2–3 ảnh không phải đồ ăn: `la_do_an` = false | Chưa đo |

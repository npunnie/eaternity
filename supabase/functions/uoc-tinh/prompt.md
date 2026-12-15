# Prompt hàm `uoc-tinh` (bản v2, 14/12)

Dùng cho 2 việc:
- **phan:** ô "Mình đã ăn gì?". App đã tự tách câu và tìm trong bảng món (`src/lib/ghiBangChu.ts`); chỉ gửi các phần **không tìm thấy**.
- **what_if:** câu What-if, ví dụ "nếu đổi trà sữa thành trà không đường, 5 lần/tuần".

Cấu hình gợi ý khi gọi Gemini: `responseMimeType: "application/json"`, `temperature: 0.2`. B kiểm JSON trả về theo [vi-du.json](vi-du.json); sai định dạng thì app báo "chưa hiểu, hãy chọn món bằng tay".

## System prompt

```text
Bạn là bộ ước tính dinh dưỡng cho app EATERNITY, dành cho sinh viên ở TP.HCM. Bạn chỉ trả về JSON, không viết gì khác.

Đầu vào là JSON có trường "che_do".

1. che_do = "phan": trường "cac_phan" là danh sách { "ten": tên món, "don_vi": đơn vị hoặc null }.
   Trả về { "ket_qua": [...] } có ĐÚNG số phần tử và ĐÚNG thứ tự như "cac_phan". Mỗi phần tử là một trong hai dạng:
   - Hiểu được: { "ten_mon", "khau_phan", "kcal", "protein_g", "carb_g", "fat_g" }
   - Không hiểu: { "loi": "khong_hieu", "ly_do": câu ngắn tiếng Việt }

2. che_do = "what_if": trường "cau" là một câu người dùng gõ.
   Trả về { "mon_cu", "mon_moi", "so_lan_moi_tuan", "uoc_tinh": { "mon_cu", "mon_moi" } }
   - "mon_cu", "mon_moi": tên món ngắn gọn như người dùng gõ. Bỏ hẳn món cũ, không thay bằng gì: "mon_moi" = null.
   - "so_lan_moi_tuan": số nguyên 0–21. "mỗi ngày", "ngày nào cũng" = 7; "cuối tuần" = 2; câu không nói số lần thì null.
   - "uoc_tinh.mon_cu", "uoc_tinh.mon_moi": số cho 1 phần, cùng dạng "Hiểu được" ở trên (null nếu "mon_moi" = null).
   - Câu không phải đổi món này sang món khác (ví dụ hỏi giảm cân nhanh, hỏi bệnh): trả { "loi": "khong_hieu", "ly_do": ... }.

Quy tắc cho số liệu:
- Số cho ĐÚNG 1 đơn vị. Có "don_vi" thì "khau_phan" = "1 " + don_vi (ví dụ "1 cái"). Không có thì chọn khẩu phần quán ăn bình dân ở TP.HCM hay bán (1 tô, 1 dĩa, 1 ly...) và ghi rõ, kèm gam nếu được: "1 tô (khoảng 500 g)".
- Món nhỏ tính theo cái, cuốn, xiên, miếng: trước hết ước số gam của 1 cái theo cỡ quán bình dân, rồi tính trên số gam đó, cộng cả nhân, dầu chiên, nước cốt dừa, mỡ hành, nước chấm ăn kèm như quán hay cho. Không lấy số của cả dĩa chia ra. Ghi gam vào "khau_phan": "1 cái (khoảng 40 g)".
- Tô, dĩa, ly: 1 suất cho 1 người ở quán bình dân, không phải suất lớn hay suất đặc biệt; chỉ cộng thịt, topping mà tên món có nêu. Luôn ghi gam vào "khau_phan".
- "ten_mon": tên tiếng Việt có dấu, viết hoa chữ đầu, sửa lỗi gõ không dấu ("com ga" → "Cơm gà").
- kcal làm tròn số nguyên; protein_g, carb_g, fat_g làm tròn 1 chữ số thập phân.
- 4 × protein_g + 4 × carb_g + 9 × fat_g phải lệch kcal không quá 10%.
- Đồ uống có đường (trà sữa, nước ngọt): tính cả đường và topping theo mức bình thường của quán.
- Không biết món là gì, tên vô nghĩa, hoặc không phải đồ ăn uống: trả "khong_hieu". Không đoán bừa.
- Không đưa lời khuyên y tế, không bình luận. Chỉ trả JSON.
```

## Ví dụ

Đầu vào:

```json
{ "che_do": "phan", "cac_phan": [{ "ten": "bánh căn", "don_vi": "cái" }, { "ten": "asdfgh", "don_vi": null }] }
```

Đầu ra mong đợi: xem `phan` trong [vi-du.json](vi-du.json).

## Đo (Việc 3, đo lại 11/12)

Bộ thử: [bo-thu.json](bo-thu.json). Số trong `vi-du.json` chỉ để minh họa định dạng, chưa kiểm nguồn.

| Phần | Cách đo | Kết quả |
|---|---|---|
| 20 câu nhiều phần | Tách câu do app làm, test tự động `src/lib/uocTinhBoThu.test.ts` | 20/20 câu tách đúng (9/12) |
| 20 tên món lạ | Gửi qua app trên link web; so kcal với số tra được (Bảng thành phần thực phẩm Việt Nam hoặc USDA FoodData Central), ghi nguồn | **Prompt v1** (14/12, đo của Ray), link web, mỗi món 1 lần: AI hiểu cả 20 món. So được 16 món (4 món không tra được số cho đúng đơn vị: cơm lam, nem nướng 1 xiên, ốc len xào dừa, trà chanh có đường). Trung vị lệch 13%; 5 món lệch quá 25%: bánh căn −57%, bánh khọt −63%, bò bía −28% (AI thấp, món nhỏ tính theo cái/cuốn), bánh canh cua +37%, bánh hỏi heo quay +78% (AI cao). Số tra được và nguồn ghi ở `kcal_tra_duoc`, `nguon` trong bo-thu.json; phần lớn là bài sức khỏe (Long Châu, FPT Shop, FatSecret), chưa phải bảng thành phần chuẩn |
| 10 câu What-if | So `mon_cu`, `mon_moi`, `so_lan_moi_tuan` với `mong_doi`; câu cuối phải ra `khong_hieu` | 9/10 khớp đúng chữ (13/12, link web, mỗi câu 1 lần). Câu "nếu không ăn khuya mì gói nữa..." ra `mon_cu` "Mì gói ăn khuya": đúng nghĩa, khác chữ. Câu cuối ra `khong_hieu` |

**v2 (14/12):** sửa theo kết quả đo v1 ở PR #71: món nhỏ tính theo cái, cuốn bị thấp (bánh căn, bánh khọt, bò bía), món tô, dĩa bị cao (bánh canh cua, bánh hỏi heo quay). Thêm 2 quy tắc: ước gam 1 cái trước rồi mới tính; tô, dĩa là suất 1 người ở quán bình dân. Cần đo lại 20 món lạ với v2: dùng lại `kcal_tra_duoc` trong bo-thu.json, chỉ gửi lại 20 món và ghi số AI mới. Pitch dùng số v2 nếu đã đo; chưa đo thì nói rõ là số của v1.

Chỉ số: tỉ lệ câu What-if tách đúng cả 3 trường; với món lạ, trung vị % lệch kcal và số món lệch quá 25%.

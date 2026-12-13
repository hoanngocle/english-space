# 31 công thức đan đột phá

[Checklist game](idle-tu-tien-checklist.md) · [Dữ liệu công thức](../database/content/progression/idle-pills.v1.json) · [Cơ chế gia công](../src/idle_crafting.rs) · [Nguồn nguyên liệu](../src/idle_inventory/farming.rs)

Phàm Nhân là cảnh giới khởi đầu. Mỗi lần lên một trong 31 cảnh giới tiếp theo cần đúng **1 viên đan** tương ứng và đủ EXP tích lũy. Các tầng, kỳ trong cùng cảnh giới vẫn tăng tự động. Đột phá giữ EXP và không trừ Linh Thạch. Đan đang khóa hoặc sai loại không thể dùng.

## Cách chơi

1. Từ **Tu luyện**, bấm vào tên đan còn thiếu để mở đúng công thức ở **Chế tạo → Đan đột phá**. Công thức mở ngay khi vào cảnh giới trước đó.
2. Săn ở bãi ghi trong bảng. Cứ 4 trận thắng thường hoặc tinh anh tại bãi đó, nhận 1 nguyên liệu thô. Đếm riêng từng bãi, giữ tiến độ khi dừng, đổi bãi và treo offline. Thua không cộng vào số trận thắng. Túi đầy vẫn dừng và giữ đồ tràn như các phần thưởng khác.
3. Dùng bình Tinh Hoạt Lực nếu thiếu điểm. Có thể gia công sẵn hoặc để hệ thống tự làm phần thiếu khi chế. Mỗi lần chế thành công 100%. Nếu đang treo và túi vừa thay đổi, tải lại để xem chi phí mới.
4. Trở lại **Tu luyện** và bấm **Đột phá** khi đủ EXP. Không cần đánh boss. Bãi cuối không có đan kế tiếp.

## Bảng nguyên liệu cho một viên

**Điểm** là tổng Tinh Hoạt Lực để chế từ nguyên liệu thô, đã gồm phí gia công và mức giảm phí hiện hành. **Trận** là số trận thắng để thu trọn một vòng nguyên liệu khi bắt đầu từ túi trống, chưa tính EXP và thời gian dọn túi. Các bãi lặp lại vòng nguyên liệu theo đúng định lượng công thức. Đơn giá, tên đan, định lượng và nhịp rơi là thông số bản thử.

| STT | Cảnh giới đích | Đan cần dùng | Bãi săn | Nguyên liệu thô | Điểm | Trận |
|---:|---|---|---|---|---:|---:|
| 1 | Luyện Khí | Dẫn Khí Đan | Ngọa Hổ Lĩnh | Tàng hồng hoa ×3 · Khương huỳnh ×2 | 30 | 20 |
| 2 | Trúc Cơ | Trúc Cơ Đan | Dẫn Linh Khê | Tàng hồng hoa ×4 · Khương huỳnh ×3 · Vũ hoa nguyên thạch ×1 | 54 | 32 |
| 3 | Kim Đan | Ngưng Kim Đan | Linh Mạch Cốc | Kết cánh ×4 · Kim ngân hoa ×3 | 120 | 28 |
| 4 | Nguyên Anh | Dưỡng Anh Đan | Tiềm Long Đàm | Kết cánh ×5 · Khương huỳnh ×3 · Hổ tinh nguyên thạch ×1 | 126 | 36 |
| 5 | Hóa Thần | Hóa Thần Đan | Tử Hà Phong | Kim ngân hoa ×5 · Tàng hồng hoa ×4 · Vũ hoa nguyên thạch ×2 | 138 | 44 |
| 6 | Luyện Hư | Luyện Hư Đan | Trấn Hồn Tháp | Bạch thược ×5 · Sài hồ ×4 · Hổ tinh nguyên thạch ×2 | 190 | 44 |
| 7 | Hợp Thể | Hợp Nguyên Đan | Hàn Hư Động | Sài hồ ×5 · Kết cánh ×4 · Đống nguyên thạch ×2 | 240 | 44 |
| 8 | Đại Thừa | Đại Thừa Đan | Lưỡng Nghi Trúc Hải | Bối mẫu ×5 · Tử thảo ×4 · Đống nguyên thạch ×2 | 430 | 44 |
| 9 | Độ Kiếp | Tị Kiếp Đan | Vạn Tượng Hoa Trận | Tử thảo ×6 · Bạch thược ×4 · Kê huyết nguyên thạch ×2 | 490 | 48 |
| 10 | Tán Tiên | Thoát Phàm Đan | Cửu Trọng Lôi Hải | Bối mẫu ×6 · Sài hồ ×4 · Kê huyết nguyên thạch ×2 · Kết cánh ×2 | 520 | 56 |
| 11 | Địa Tiên | Địa Linh Đan | Tiếp Dẫn Đài | Điền thất ×6 · Hoắc hương ×4 · Kê huyết nguyên thạch ×2 | 590 | 48 |
| 12 | Thiên Tiên | Thiên Linh Đan | Địa Mạch Tiên Nham | Hoắc hương ×6 · Bối mẫu ×5 · Kim hồng nguyên thạch ×2 | 678 | 52 |
| 13 | Chân Tiên | Chân Tiên Đan | Thanh Vân Động Thiên | Chu quả ×6 · Hạ cô thảo ×5 · Kim hồng nguyên thạch ×2 | 1348 | 52 |
| 14 | Huyền Tiên | Huyền Tiên Đan | Tẩy Kiếm Trì | Hạ cô thảo ×6 · Điền thất ×5 · Khổng tước nguyên thạch ×2 | 1072 | 52 |
| 15 | Kim Tiên | Kim Tiên Đan | Huyền Sương Sơn | Chu quả ×7 · Hoắc hương ×5 · Khổng tước nguyên thạch ×3 · Bối mẫu ×2 | 1343 | 68 |
| 16 | Thái Ất Kim Tiên | Thái Ất Đan | Thiên Hà Cổ Độ | Thủ ô ×7 · Đương quy ×5 · Mảng tuyết ×2 | 1100 | 56 |
| 17 | Đại La Kim Tiên | Đại La Đan | Thông Thiên Kiếm Lộ | Đương quy ×7 · Hạ cô thảo ×5 · Bồ đào nguyên thạch ×3 · Nguyệt ảnh nguyên thạch ×1 | 1590 | 64 |
| 18 | Tiên Tôn | Tiên Tôn Đan | Vạn Pháp Thạch Quật | Thủ ô ×7 · Chu quả ×6 · Nhụy Hoa Tình ×2 · Mảng tuyết ×2 | 1570 | 68 |
| 19 | Tiên Vương | Tiên Vương Đan | Trích Tinh Lâu | Trùng thảo ×7 · Đại hoàng ×5 · Bồ đào nguyên thạch ×3 · Nhụy Hoa Tình ×2 | 2214 | 68 |
| 20 | Tiên Đế | Tiên Đế Đan | Trấn Giới Quan | Đại hoàng ×7 · Đương quy ×6 · Huỳnh nguyên thạch ×3 · Nguyệt ảnh nguyên thạch ×2 | 2129 | 72 |
| 21 | Hạ Vị Thần | Ngưng Thần Đan | Lăng Tiêu Đế Cung | Linh chi ×7 · Nhân sâm ×6 · Tiên Linh Quả ×3 · Tử Tinh Nguyên Thạch ×2 | 2190 | 72 |
| 22 | Trung Vị Thần | Tụ Thần Đan | Thần Vẫn Sơn | Nhân sâm ×7 · Trùng thảo ×6 · Hoàng Mai Quả ×3 · Trấn Phách Nguyên Thạch ×2 | 2312 | 72 |
| 23 | Thượng Vị Thần | Thăng Thần Đan | Tinh Hạch Bí Cảnh | Linh chi ×8 · Đại hoàng ×6 · Tiên Linh Quả ×3 · Cúc hoa nguyên thạch ×2 | 2552 | 76 |
| 24 | Chân Thần | Chân Thần Đan | U Đô Quỷ Vực | Tuyết liên ×8 · Bạch long tu ×6 · Trấn Phách Nguyên Thạch ×3 · Tử Tinh Nguyên Thạch ×2 | 3344 | 76 |
| 25 | Thần Vương | Thần Vương Đan | Xích Sa Thần Quốc | Bạch long tu ×8 · Linh chi ×6 · Tiên Linh Quả ×4 · Kim cang nguyên thạch ×2 | 3338 | 80 |
| 26 | Thần Đế | Thần Đế Đan | Vạn Thần Lăng | Tuyết liên ×8 · Nhân sâm ×7 · Hoàng Mai Quả ×4 · Nguyệt ảnh nguyên thạch ×2 | 3208 | 84 |
| 27 | Đạo Tổ | Đạo Nguyên Đan | Thái Cổ Ma Uyên | Bạch long tu ×9 · Tuyết liên ×7 · Tiên Linh Quả ×4 · Trấn Phách Nguyên Thạch ×3 | 4016 | 92 |
| 28 | Hư Không Chân Thần | Hư Không Đan | Vạn Đạo Tinh Hải | Tuyết liên ×9 · Đại hoàng ×7 · Nguyệt ảnh nguyên thạch ×4 · Tử Tinh Nguyên Thạch ×3 | 3708 | 92 |
| 29 | Vĩnh Hằng Chân Thần | Vĩnh Hằng Đan | Hư Không Tuyền Nhãn | Bạch long tu ×9 · Linh chi ×8 · Hoàng Mai Quả ×5 · Tiên Linh Quả ×3 | 3809 | 100 |
| 30 | Hỗn Độn Chúa Tể | Hỗn Độn Đan | Tàn Tích Kỷ Nguyên | Tuyết liên ×10 · Bạch long tu ×8 · Tử Tinh Nguyên Thạch ×5 · Nguyệt ảnh nguyên thạch ×3 | 4618 | 104 |
| 31 | Hồng Mông Chưởng Khống Giả | Hồng Mông Đan | Khai Thiên Thần Phong | Tiên Linh Quả ×10 · Hoàng Mai Quả ×8 · Trấn Phách Nguyên Thạch ×5 · Nguyệt ảnh nguyên thạch ×4 | 4060 | 108 |

## Ví dụ đầu game

- **Dẫn Khí Đan** dùng 3 Bột tàng hồng hoa và 2 Bột khương huỳnh. Gia công 5 phần tốn 10 điểm, chế đan tốn 20 điểm. Tại Ngọa Hổ Lĩnh, 20 trận thắng đủ nguyên liệu và 32 trận thắng thường đủ 32 EXP nếu bắt đầu từ 0.
- **Trúc Cơ Đan** dùng thêm Vũ hoa thạch. Có thể chuẩn bị ngay từ Luyện Khí Tầng 1 ở Dẫn Linh Khê, sau đó chờ đủ 5.324 EXP.
- **Ngưng Kim Đan** thay cặp dược liệu bằng Kết cánh và Kim ngân hoa. Ba viên đầu từ nguyên liệu thô tốn tổng cộng 204 điểm, còn 296 điểm nếu dùng một bình 500 và không chế gì khác.

## Ghi chú triển khai

- Mỗi dòng cấu hình chứa ID cảnh giới đích, mã đan, tên đan, phí chế gốc và mã nguyên liệu đã gia công. Mã công thức bằng 10.000 cộng ID cảnh giới đích. Công thức cũ vẫn được nhập riêng. Bảng rơi nguyên liệu đan lấy từ báo giá khi chưa có nguyên liệu, không duy trì thêm một bảng định lượng thứ hai.
- Dẫn Khí Đan giữ mã cũ `idle:breakthrough-pill` để túi và lịch sử lần đột phá đầu tương thích. Các viên sau có mã riêng. Icon dùng biểu tượng cảnh giới đích. Không cấp thẳng đan, không bán trong cửa hàng.
- Các công thức dùng 2–4 loại nguyên liệu có sẵn. Chi phí có thể giảm giữa hai mốc do phí gia công của từng nguyên liệu khác nhau. [Đã thử chế đủ 31 viên](idle-can-bang.md) từ tài khoản mới. Ngoài nguyên liệu đan tự nhận, có thể chọn săn thêm một nguyên liệu ở bãi thích hợp, mỗi 5 trận thắng trong phiên nhận 1 đơn vị.

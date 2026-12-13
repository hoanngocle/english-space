# Checklist game idle tu tiên

**Bản đầu chạy tại `/tu-tien`.** [31 công thức đan đột phá](idle-dan-dot-pha.md) · [Số liệu 32 bãi và kiểm thử đến cấp 127](idle-can-bang.md) · [Rà soát trước tích hợp](idle-tu-tien-ra-soat-2026-12-13.md). Đã chạy 3 migration idle trên PostgreSQL cục bộ. Các tham số mới là lựa chọn cho bản thử.

Cập nhật 13/12/2026 · Dự án English Space · [Tài liệu thiết kế và kiểm kê Nova](../../nova/outputs/idle-tu-tien.md) · [Bảng 127 cấp](../../nova/outputs/canh-gioi-127-cap.md) · [Tra cứu map, quái và bảng rơi](../../nova/outputs/kiem-the-ban-do.html)

**Bước 02 · Đánh theo lượt** — Đã chọn [nhịp B](#nhịp-chiến-đấu) cho [32 bãi](#danh-sách-map). Mỗi lượt 1 giây, thắng thì tìm quái trong 2 giây, thua thì hồi sinh sau 10 giây. [Bảng rơi](#bảng-rơi-đã-chốt) và [thưởng boss đầu ngày](#thưởng-boss-đầu-ngày) tính riêng.

**Cách điều phối** — Codex chủ động xử lý từng bước, đề xuất phương án kèm lý do, kiểm thử rồi cập nhật tệp này. Chỉ hỏi người dùng khi cần chốt lựa chọn ảnh hưởng lối chơi hoặc khi thiếu thông tin bắt buộc. Mỗi lần tập trung vào một quyết định. Dấu [x] xác nhận đúng phần việc đã làm ở dòng đó. Các thông số đề xuất chưa phải quyết định của người dùng.

**Vòng chơi** — Phàm Nhân chọn bãi → treo săn → nhận EXP, Linh Thạch, trang bị và nguyên liệu → mặc đồ, chế tạo, cường hóa → đột phá → tự mở thêm map. Đã thử đến Hồng Mông Chưởng Khống Giả. Tiến trình idle tách khỏi tiến trình học 100 cấp.

## Quyết định đã chốt

- Phương án A · Boss chỉ xuất hiện khi chủ động khiêu chiến. Treo máy dành cho quái thường và tinh anh. Không cần hạ boss để mở map.
- Khi bật tinh anh, mỗi lượt có 95% gặp quái thường và 5% gặp tinh anh. Khi tắt, chỉ gặp quái thường. Boss không xuất hiện khi treo.
- Đánh theo lượt tự động, phương án B. Mỗi lượt 1 giây gồm đòn của nhân vật và đòn phản công nếu quái còn sống. Sau khi thắng, mất 2 giây tìm quái tiếp theo khi treo.
- Boss được khiêu chiến lại không giới hạn, không chờ hồi. Chỉ lần thắng đầu tiên trong ngày của từng boss có thưởng đặc biệt. Thua không mất quyền này.
- Thưởng đầu ngày gồm cả trang bị ngẫu nhiên và Huyền Tinh. Số lượng hai loại tăng theo cấp boss.
- Giữ nguyên bảng rơi phương án A. Mỗi trận thắng xét độc lập 1 món trang bị và 1 viên Huyền Tinh. Tinh anh nhân tỷ lệ tương ứng ×3 và ×2. Boss nhân ×4 và ×3, kể cả khi đánh lại. Thua không rơi đồ.

- Dùng tên Vọng Tinh Thôn và 32 tên bãi trong [danh sách map](#danh-sách-map). Giữ ID map Kiếm Thế để đối chiếu nguồn.
- Dùng 32 cảnh giới, 127 cấp và 5 nhóm lớn. Đã loại Hồn Nguyên Cảnh, Thánh Cảnh, Vũ Trụ Cảnh, Siêu Thoát và Tiên Quân.
- Bỏ Khám phá. Map tự mở khi nhân vật đạt cảnh giới yêu cầu, giữ các bãi cũ. Không cần đi theo tuyến, vượt bãi trước, thắng boss hoặc mở chương. Chỉ EXP tích lũy chưa đủ để mở map nếu còn chờ đột phá.
- Mỗi cảnh giới từ Luyện Khí đến Hồng Mông Chưởng Khống Giả cần đủ EXP và đúng 1 viên đan riêng để đột phá. Giữ EXP và không trừ Linh Thạch. Đan chỉ đến từ chế tạo.
- Trang bị, bộ đồ và cường hóa dựa trên Kiếm Thế. Bỏ 6 ô Thần Khí Nova, Ngũ Hành, tương khắc và phân biệt nội công, ngoại công. Chỉ số chính là Sinh lực, Tấn công và Phòng thủ. Lực chiến dùng để tham khảo.
- Linh Thạch là tiền tệ duy nhất. Huyền Tinh là nguyên liệu cường hóa. Tiền và giá gốc trong Wiki chỉ phục vụ tra cứu.
- Bỏ nấu ăn, thu thập và trồng trọt. Không tách luyện đan, rèn, ô nghề, EXP hay cấp nghề. Dùng một thanh **Tinh Hoạt Lực** cho cả gia công và chế thành phẩm.
- Kỳ Trân Các giữ trang bị Wiki cấp 91. Người dùng chốt bổ sung đồ cơ bản theo cấp và thuốc hồi Tinh Hoạt Lực từ túi đồ. **Thành tựu đang được làm riêng**, tránh sửa trùng.

## 01 · Bản đồ theo cấp và cảnh giới

- [x] Có [master cảnh giới](../database/content/progression/idle-realms.v1.json), [logic cấp](../src/idle_realms.rs), assets và [kiểm thử](../tests/idle_realms.rs).
- [x] [Master map](../database/content/progression/idle-maps.v1.json) gồm Vọng Tinh Thôn #4 và 32 bãi. [Logic map](../src/idle_maps.rs) xét cảnh giới đã đạt, chặn làng và bãi khóa khi săn.
- [x] Đối chiếu bản nháp 32 bãi và 32 quái đại diện với dữ liệu tra cứu. Có 894 ID map, 117 map chiến đấu và 98 bãi có đủ cấp, quái và tham chiếu rơi đồ.
- [x] Rà chủ đề, mốc mở và nhịp chuyển bãi của 5 nhóm. Đã đối chiếu cả bản nháp và phương án thay bãi Hợp Thể. Độ khó thực tế còn phụ thuộc quái và đồ ở bước 02.
- [x] Người dùng chốt bộ tên. Đã nhập đủ 1 làng và 32 bãi theo bảng, mỗi cảnh giới mở một bãi. Mốc mở lấy từ `required_realm_id`.
- [x] Giới hạn cấp quái trong khoảng cấp của cảnh giới mở bãi. Không thể truyền cấp 127 cho bãi #33 để nhận thưởng vượt cấp.
- [x] [Kiểm thử map](../tests/idle_maps.rs) bao phủ 127 cấp, các ranh giới, nhảy cấp, quay lại bãi cũ, ID lạ, làng và cấp quái nằm ngoài bãi.
- [x] Chọn bãi và xem cảnh giới cần đạt trên [màn hình treo](../resources/js/pages/Idle/Farming.tsx).
- [x] Xem trước quái, EXP, Linh Thạch, xác suất rơi trang bị và đá, trần đá, nguyên liệu và điều kiện vào bãi.

### Phân bổ theo 5 nhóm

Mỗi cảnh giới mở một bãi chính mới. Năm nhóm lớn giúp tra cứu theo cấp.

| Nhóm lớn | Cấp idle | Bãi mới | Bãi đã mở ở cuối nhóm | Chủ đề và nhịp chuyển bãi |
|---|---:|---:|---:|---|
| Phàm Cảnh | 1–42 | 10 | 10 | **Ngọa Hổ Lĩnh → Cửu Trọng Lôi Hải**. Cấp 1 làm quen, cấp 2–10 ở Dẫn Linh Khê, từ Trúc Cơ đổi bãi mỗi 4 cấp. |
| Tiên Cảnh | 43–86 | 11 | 21 | **Tiếp Dẫn Đài → Lăng Tiêu Đế Cung**. Qua động thiên, kiếm trì, bến Thiên Hà và cửa ải. Mỗi bãi trải qua 4 cấp. |
| Thần Cảnh | 87–114 | 7 | 28 | **Thần Vẫn Sơn → Vạn Đạo Tinh Hải**. Kiểm tra mốc mặc đồ bậc 11 và 12 tại cấp 101 và 111 vì thiếu mẫu ở một số ô. |
| Hỗn Độn Cảnh | 115–126 | 3 | 31 | **Hư Không Tuyền Nhãn → Khai Thiên Thần Phong**. Ba bãi cùng cấp gốc 115, cần phân biệt độ khó theo các mốc idle 115, 119, 123. |
| Hồng Mông Cảnh | 127 | 1 | 32 | **Hồng Mông Tổ Địa**. Bãi săn cuối để hoàn thiện trang bị. Không có mốc cấp 128. |

**Chọn cảnh gốc cho Hợp Thể** — Master dùng Đông Bờ Hồ Trúc Lâm #63 cho **Lưỡng Nghi Trúc Hải** thay cho Đông Long Hổ Huyễn Cảnh #59. Cả hai đều cấp gốc 35. #59 và bãi Độ Kiếp #69 cùng dùng mã cảnh `longhuhuanjing`. Chọn #63 giúp 32 bãi có 32 mã `ResName` khác nhau.

**Điểm cần thử ở bước 02** — Theo [mốc EXP](../database/content/progression/idle-realms.v1.json) và [thưởng hiện tại](../src/idle_combat.rs), nếu chỉ thắng quái thường cùng cấp và không có nguồn EXP khác, từ cấp 1 lên 2 cần 32 trận. Riêng Luyện Khí kéo dài 9 tầng, cần thêm 5.292 EXP để đủ mốc Trúc Cơ. Nên thử nhiều cấp quái trong bãi #41 trước khi cân bằng thời gian treo. Không thêm điều kiện mở bãi. Các con số này mô tả dữ liệu hiện có, chưa phải mục tiêu thời gian chơi.

### Danh sách map

**Dữ liệu gốc** — Tên, ID và cấp gốc lấy từ [maplist.txt](../../../Game/KiemTheAI/Server/gameserver/setting/map/maplist.txt). Đối chiếu quái loại 0 tại [map_info](../../../Game/KiemTheAI/Server/gameserver/setting/map/map_info) theo `InfoFile`, nối `NpcTemplateId` với [npc.txt](../../../Game/KiemTheAI/Server/gameserver/setting/npc/npc.txt) và `NpcResType` với [npc_res.txt](../../../Game/KiemTheAI/Server/gameserver/setting/npc/res/npc_res.txt). Có tham chiếu bảng rơi và tên tệp hình đứng, đánh. Chưa kiểm tra ảnh thực tế hoặc suy ra tỷ lệ rơi.

**Tên hiển thị** — Làng khởi đầu là **Vọng Tinh Thôn** (Đạo Hương Thôn #4), luôn mở và không cho săn. Người chơi nhìn sao từ sân làng, vượt lôi kiếp, qua tiên giới rồi bước ra biển sao. Cảm hứng đặt tên đến từ các sơn cốc, cấm địa trong [Phàm Nhân Tu Tiên](https://tuchanbaodien.com/pham-nhan-tu-tien/cot-truyen/hanh-trinh-thien-nam/) và quy mô của [bí cảnh vũ trụ](https://vnthuquan.org/TacPham/thon-phe-tinh-khong-22819/chuong-609), [Vũ Trụ Hải](https://vietnamthuquan.eu/TacPham/thon-phe-tinh-khong-22819/chuong-1161) trong Thôn Phệ Tinh Không.

**Cách đọc** — Tên in đậm là tên trong master. Tên và ID nguồn, cấp gốc, NPC mẫu cùng mã hình dùng để đối chiếu Kiếm Thế. Chưa gán hình nguồn cho quái mới. Mở bãi theo cảnh giới thực đạt, luôn được quay lại bãi cũ.

#### Phàm Cảnh · Cấp 1–42

Ở Ngọa Hổ Lĩnh, mối nguy đầu tiên là con hổ trên đường núi. Từ Luyện Khí đến Trúc Cơ, người chơi lần theo dòng linh khí từ khe suối đến linh mạch trong cốc. Cuối Phàm Cảnh, cả bầu trời hóa thành biển sét.

| Cấp idle | Cảnh giới | Tên trong game | Map gốc · ID | Cấp gốc | NPC gốc · ID · Mã hình |
|---:|---|---|---|---:|---|
| 1 | Phàm Nhân | **Ngọa Hổ Lĩnh** | Mai Hoa Lĩnh · 33 | 5 | Hổ Vàng · 2009 · `ani019` |
| 2–10 | Luyện Khí | **Dẫn Linh Khê** | Hoài Thủy Sa Châu · 41 | 15 | Tiểu Cơ Quan Thú · 2026 · `enemy102` |
| 11–14 | Trúc Cơ | **Linh Mạch Cốc** | Bách Hoa Cốc · 52 | 25 | Kiếm Khách Giang Hồ · 2038 · `enemy117` |
| 15–18 | Kim Đan | **Tiềm Long Đàm** | Hồ Phỉ Thúy · 53 | 25 | Hắc Long · 2039 · `enemy126` |
| 19–22 | Nguyên Anh | **Tử Hà Phong** | Cửu Lão Phong · 51 | 25 | Thủ Lĩnh Cường Tặc · 278 · `enemy072` |
| 23–26 | Hóa Thần | **Trấn Hồn Tháp** | Đông Tháp Lâm · 56 | 35 | Cơ Quan Lang · 2034 · `enemy102` |
| 27–30 | Luyện Hư | **Hàn Hư Động** | Mê Cung Băng Huyệt 1 · 58 | 35 | Cường Hãn Tuyết Viên · 2073 · `ani005` |
| 31–34 | Hợp Thể | **Lưỡng Nghi Trúc Hải** | Đông Bờ Hồ Trúc Lâm · 63 | 35 | Hộ Pháp Càn Khôn · 501 · `enemy075` |
| 35–38 | Đại Thừa | **Vạn Tượng Hoa Trận** | Trong Bách Hoa Trận · 72 | 45 | Cao Thủ Hồng Y · 742 · `enemy147` |
| 39–42 | Độ Kiếp | **Cửu Trọng Lôi Hải** | Tây Long Hổ Huyễn Cảnh · 69 | 45 | Hắc Thủy Kiếm Sĩ · 2078 · `enemy117` |

#### Tiên Cảnh · Cấp 43–86

Sau lôi kiếp là Tiếp Dẫn Đài trên tầng mây. Đến Kim Tiên, người chơi qua bến Thiên Hà, rồi lên Trích Tinh Lâu, nơi lần đầu có thể chạm tới những vì sao từng nhìn thấy từ quê nhà.

| Cấp idle | Cảnh giới | Tên trong game | Map gốc · ID | Cấp gốc | NPC gốc · ID · Mã hình |
|---:|---|---|---|---:|---|
| 43–46 | Tán Tiên | **Tiếp Dẫn Đài** | Hàn Sơn Cổ Sát · 89 | 55 | Cấm Quân Đại Tống · 2128 · `enemy082` |
| 47–50 | Địa Tiên | **Địa Mạch Tiên Nham** | Nhĩ Hải Ma Nham · 91 | 55 | Ô Man Thần Vu · 2137 · `enemy112` |
| 51–54 | Thiên Tiên | **Thanh Vân Động Thiên** | Dược Vương Động · 93 | 65 | Thú Vương Tế Tư · 2138 · `enemy112` |
| 55–58 | Chân Tiên | **Tẩy Kiếm Trì** | Hổ Khâu Kiếm Trì · 96 | 65 | Tinh Kỵ Binh · 2149 · `enemy084` |
| 59–62 | Huyền Tiên | **Huyền Sương Sơn** | Điểm Thương Sơn · 98 | 65 | Hắc Thủy Khinh Kỵ · 2158 · `enemy094` |
| 63–66 | Kim Tiên | **Thiên Hà Cổ Độ** | Phong Lăng Độ · 100 | 75 | Đà Thủ Tào Bang · 2160 · `enemy125` |
| 67–70 | Thái Ất Kim Tiên | **Thông Thiên Kiếm Lộ** | Kiếm Các Thục Đạo · 104 | 75 | Thần Hành Binh · 2167 · `enemy084` |
| 71–74 | Đại La Kim Tiên | **Vạn Pháp Thạch Quật** | Long Môn Thạch Quật · 107 | 85 | Thiết Dực Đạo Nhân · 1066 · `enemy050` |
| 75–78 | Tiên Tôn | **Trích Tinh Lâu** | Hoàng Hạc Lâu · 109 | 85 | Lưu Vong Đao Binh · 2183 · `enemy081` |
| 79–82 | Tiên Vương | **Trấn Giới Quan** | Kiếm Môn Quan · 111 | 85 | Hộ Quan Thiết Kỵ Binh · 2187 · `enemy084` |
| 83–86 | Tiên Đế | **Lăng Tiêu Đế Cung** | Thiên Long Tự · 112 | 85 | Hộ Tự Tăng Binh · 2199 · `enemy011` |

#### Thần Cảnh · Cấp 87–114

Từ ngọn núi nơi thần linh ngã xuống, tầm nhìn mở rộng tới lõi một ngôi sao, những thần quốc đã mất và biển sao nơi vạn đạo hội tụ.

| Cấp idle | Cảnh giới | Tên trong game | Map gốc · ID | Cấp gốc | NPC gốc · ID · Mã hình |
|---:|---|---|---|---:|---|
| 87–90 | Hạ Vị Thần | **Thần Vẫn Sơn** | Hoa Sơn · 116 | 95 | Dị Nhân Kiếm Khách · 2263 · `enemy113` |
| 91–94 | Trung Vị Thần | **Tinh Hạch Bí Cảnh** | Thục Cương Bí Cảnh · 117 | 95 | Mâu Thủ Bí Cảnh · 2266 · `enemy128` |
| 95–98 | Thượng Vị Thần | **U Đô Quỷ Vực** | Phong Đô Quỷ Thành · 118 | 95 | Quỷ Sứ · 2271 · `enemy130` |
| 99–102 | Chân Thần | **Xích Sa Thần Quốc** | Đôn Hoàng Cổ Thành · 123 | 105 | Đại Mạc Thương Lang · 2289 · `ani012` |
| 103–106 | Thần Vương | **Vạn Thần Lăng** | Hoạt Tử Nhân Mộ · 124 | 105 | U Minh Cốt · 2293 · `enemy106` |
| 107–110 | Thần Đế | **Thái Cổ Ma Uyên** | Xi Vưu Động · 127 | 105 | Quái Mệnh Cổ Sư · 2305 · `enemy130` |
| 111–114 | Đạo Tổ | **Vạn Đạo Tinh Hải** | Tỏa Vân Uyên · 128 | 105 | Cổ Tâm Linh Tử · 2311 · `enemy136` |

#### Hỗn Độn Cảnh · Cấp 115–126

Suối trăng trở thành nơi hư không tuôn trào. Phế tích cung điện là dấu vết của một kỷ nguyên đã tàn. Từ đỉnh Khai Thiên, người chơi nhìn thấy những thế giới mới hình thành.

| Cấp idle | Cảnh giới | Tên trong game | Map gốc · ID | Cấp gốc | NPC gốc · ID · Mã hình |
|---:|---|---|---|---:|---|
| 115–118 | Hư Không Chân Thần | **Hư Không Tuyền Nhãn** | Nguyệt Nha Tuyền · 131 | 115 | Bách Độc Thủ · 2324 · `enemy022` |
| 119–122 | Vĩnh Hằng Chân Thần | **Tàn Tích Kỷ Nguyên** | Tàn Tích Cung A Phòng · 132 | 115 | Quỷ Diện Sinh · 2328 · `enemy079` |
| 123–126 | Hỗn Độn Chúa Tể | **Khai Thiên Thần Phong** | Thần Nữ Phong · 134 | 115 | Mị Ảnh · 2335 · `enemy117` |

#### Hồng Mông Cảnh · Cấp 127

Dưới gốc đào cổ thụ, mỗi đóa hoa hé nở một thế giới. Qua một cánh hoa, người chơi nhìn thấy mái nhà ở Vọng Tinh Thôn. Hình ảnh này nối bãi cuối với làng đầu và giữ nét đặc trưng của Đào Hoa Nguyên.

| Cấp idle | Cảnh giới | Tên trong game | Map gốc · ID | Cấp gốc | NPC gốc · ID · Mã hình |
|---:|---|---|---|---:|---|
| 127 | Hồng Mông Chưởng Khống Giả | **Hồng Mông Tổ Địa** | Đào Hoa Nguyên · 137 | 115 | Vô Tâm Thú · 2347 · `enemy105` |

## 02 · Quái, chiến đấu và tỷ lệ rơi theo map

- [x] [Logic chiến đấu](../src/idle_combat.rs) và [kiểm thử](../tests/idle_combat.rs) có sát thương hai chiều, số lượt, thắng thua và thưởng theo cấp. Quái thường, tinh anh, boss lần lượt có hệ số EXP và Linh Thạch ×1, ×2, ×4. Thua nhận 0. Hệ số này chưa phải tỷ lệ rơi đồ.
- [x] Thiết kế bản nháp cho 32 bãi với hai quái thường, một tinh anh và một boss mỗi bãi. Đã đối chiếu 32 mẫu NPC nguồn và mã hình ở bước 01.
- [x] Đã chọn phương án A và tách hai luồng chiến đấu. [Kiểm thử](../tests/idle_maps.rs) kiểm tra cả 32 bãi, cả khi quay lại và trước khi đủ cấp boss.
- [x] Chốt tỷ lệ tinh anh 5%. Máy chủ tự chọn mục tiêu và xử lý một trận khi treo. Đã hỗ trợ cả hai trạng thái bật và tắt.
- [x] Chốt nhịp đánh. Tính thời lượng trận, lượt hiện tại, thời gian tìm quái và mốc có thể bắt đầu trận kế tiếp khi treo.
- [x] Hồi sinh sau 10 giây, giữ EXP và tiếp tục săn. Lưu tùy chọn tinh anh cùng phiên treo ở bước 04.
- [x] Giữ đầy máu đầu trận trong bản đầu. [Đo 127 cấp](idle-can-bang.md) cho thấy 10 món cơ bản đúng bậc đủ thắng quái thường. Không mặc đồ bắt đầu thua ở cấp 75.
- [x] [Master quái](../database/content/progression/idle-monsters.v1.json) có ID riêng, nhóm theo ID map, gồm 64 quái thường, 32 tinh anh và 32 boss. Đã nối loại và cấp với chiến đấu.
- [x] Hiện đủ 128 tên quái theo master. [Hình quái](../resources/js/pages/Idle/opponent.tsx) dùng Hổ Vàng và các nhóm hình SVG theo tên, màu và trạng thái boss. Khiêu chiến có dự báo số lượt và thắng thua.
- [x] Lập bảng rơi thử nghiệm cho 32 bãi và 3 loại quái, có xác suất, số lượng và quy tắc độc lập. Không dùng RandRate gốc làm phần trăm.
- [x] Tách lần thắng đầu ngày của từng boss khỏi kết quả trận thường. Chống ghi trùng theo tài khoản, ID boss và ngày.
- [x] Lưu danh sách trang bị và Huyền Tinh đầu ngày trong cùng lần ghi chiến thắng. Các lần đánh lại không đổi phần thưởng đã lưu.
- [x] Đã nhập [master tỷ lệ rơi](../database/content/progression/idle-drops.v1.json) đúng 32 bãi và áp dụng vào [kết quả săn](../src/idle_maps.rs) của cả ba loại quái.
- [x] [Đo đánh lại boss so với treo thường](idle-can-bang.md#boss-và-nguồn-đồ-bộ) trên 32 bãi, tách quà đầu ngày và thời gian thao tác.
- [x] [Nhận thưởng boss đầu ngày](../src/idle_inventory.rs) ghi vật phẩm và đánh dấu đã cấp trong cùng giao dịch. Đã có kiểm thử gửi lại.
- [x] [Khiêu chiến](../src/idle_inventory/farming.rs) mở ở cấp cuối bãi. Ghi thưởng trận và thưởng đầu ngày trong cùng giao dịch theo giờ kết thúc trận tại Việt Nam. [Đã thử](../tests/idle_game.rs) hai tab, qua nửa đêm, túi đầy và lỗi ghi.
- [x] Bậc đồ dựa theo cấp quái, tối đa bậc 10. Đã kiểm tra đủ 10 ô, mỗi ô có mẫu phẩm chất 3, 4, 5.
- [x] Đồ rời phẩm chất 3–5 đồng xác suất. Bản thử dành 50% số lượt rơi trang bị thường của boss có bộ cho 8 bộ ngoài cửa hàng. Bậc 11–12 chờ đủ mẫu cho 10 ô và 3 phẩm chất.
- [x] Dùng cùng trần Huyền Tinh cấp 1–12 của mỗi bãi cho cả rơi thường và thưởng boss đầu ngày.
- [x] [Đối chiếu phí +1 đến +16](idle-can-bang.md#cường-hóa), nguồn đá thấp, ghép 3 đổi 1 và thời gian nhận đủ đá cấp 12.
- [x] Bản thử cung cấp 1 nguyên liệu đan sau mỗi 4 trận thắng thường hoặc tinh anh ở từng bãi có cảnh giới kế tiếp. Lưu tiến độ riêng cho từng bãi, dùng chung online và offline.
- [x] Đã gắn nguồn nguyên liệu thô theo bãi. Thưởng đầu ngày tách khỏi lượt rơi lặp của boss.
- [x] Ước tính số trận, EXP, Linh Thạch, số món và Huyền Tinh mỗi giờ khi chỉ săn quái thường ở 6 mốc cấp.
- [x] [Ước lượng theo từng bãi](idle-can-bang.md) có tinh anh và hồi sinh. So sánh bãi cũ với bãi mới, độ đầy túi, thời gian rơi đồ và đạt từng cảnh giới. Kiểm thử đổi bãi và tràn túi trên máy chủ.
- [x] Kiểm thử thua không nhận đồ, các ngưỡng xác suất và bốn kết quả của hai lượt rơi độc lập.
- [x] Đối chiếu nhịp trận và số dư khi mô phỏng [phiên 8 giờ](../tests/idle_farming.rs) với quái thường. Đã bổ sung [mô hình tinh anh 5%](idle-can-bang.md).

### Nhịp chiến đấu

- [Chiến đấu](../src/idle_combat.rs) dùng 1.000 ms cho mỗi lượt. Nhân vật ra đòn trước. Nếu đòn này hạ được quái, quái không phản công. Khi hai bên cần cùng số lượt để hạ đối thủ, nhân vật thắng. Kể cả khi hạ quái ngay đòn đầu, thời lượng trận vẫn là 1 giây.
- [Lượt treo](../src/idle_maps.rs) bắt đầu tính từ lúc vào trận. Khi đủ `duration_ms`, trận kết thúc. Nếu thắng và túi còn chỗ, tìm mục tiêu trong 2.000 ms. Mốc `nextFightMs` tính từ đầu trận. Ví dụ thắng sau 7 lượt, kết quả có ở giây 7 và trận kế tiếp có thể bắt đầu ở giây 9. Thời gian tìm không tính vào trận cuối khi dừng.
- `phase_at` trả về lượt đang đánh, đang tìm quái, sẵn sàng hoặc đã thua. Khi thua, trận kết thúc và không có `nextFightMs`. Boss chỉ khiêu chiến thủ công, không cộng 2 giây tìm quái.
- [Phiên treo](../src/idle_inventory/farming.rs) dùng thời lượng trận để ghi thưởng khi thắng, sau đó mới tính thời gian tìm quái. Bản thử cho nhân vật đầy máu đầu trận. Đã chốt chờ 10 giây sau khi thua để hồi sinh rồi vào trận mới ngay.

#### Ước tính một giờ săn quái thường

[Kiểm thử nhịp B](../tests/idle_combat.rs) giữ nguyên cấp và trang bị trong một giờ. Cấp 1 không mặc đồ. Các cấp sau mặc đủ 10 món rời +0, chọn phẩm chất cao nhất trong từng ô ở bậc mặc được, tối đa bậc 10. Thử với quái thường cùng cấp, đầy máu đầu mỗi trận, không có thời gian hồi phục, đủ chỗ trong túi. Đây là giả định để so sánh, chưa chốt cách hồi máu.

| Cấp | Bãi | Lượt mỗi trận | Trận thắng | EXP | Linh Thạch | Món kỳ vọng | Huyền Tinh kỳ vọng |
|---:|---|---:|---:|---:|---:|---:|---:|
| 1 | Ngọa Hổ Lĩnh | 7 | 400 | 400 | 800 | 40 | 40 |
| 10 | Dẫn Linh Khê | 6 | 450 | 4.500 | 9.000 | 18 | 27 |
| 30 | Hàn Hư Động | 6 | 450 | 13.500 | 27.000 | 6,30 | 13,50 |
| 60 | Huyền Sương Sơn | 7 | 400 | 24.000 | 48.000 | 3,20 | 8,80 |
| 90 | Thần Vẫn Sơn | 8 | 360 | 32.400 | 64.800 | 1,98 | 6,48 |
| 127 | Hồng Mông Tổ Địa | 10 | 300 | 38.100 | 76.200 | 1,80 | 6 |

Trận đầu bắt đầu ngay. Chỉ tính các trận kết thúc trong 3.600 giây. EXP trong bảng là tổng từ trận thắng, kể cả khi đã chạm trần cấp. Số món và số viên là giá trị trung bình theo bảng rơi. Với giả định trên, từ Phàm Nhân đến đủ 32 EXP cần 32 × 7 + 31 × 2 = 286 giây (4 phút 46 giây), chưa tính thao tác đột phá.

### Quái theo bãi

**Đã nhập master** — Mỗi bãi có 2 quái thường, 1 tinh anh và 1 boss. Vọng Tinh Thôn không có quái. Mã NPC và mã hình ở [bảng map](#danh-sách-map) chỉ là tham chiếu Kiếm Thế. Các mô tả hình ảnh bên dưới là ý tưởng cho bước 09.

**Cách xử lý lượt săn**

- **Treo thường** — Quái thường và tinh anh có cấp bằng cấp thực của nhân vật, tối đa bằng cấp cuối của bãi. Ví dụ, ở Dẫn Linh Khê, nhân vật cấp 3 gặp quái cấp 3, cấp 10 gặp cấp 10. Nhân vật cấp 20 quay về vẫn gặp quái cấp 10. Hai mẫu thường dùng cùng chỉ số ở cùng cấp.
- **Tinh anh** — Khi bật, mỗi quái thường có xác suất 47,5% và tinh anh có xác suất 5%. Khi tắt, mỗi quái thường có xác suất 50%. Các lượt độc lập, trung bình gặp 1 tinh anh sau 20 lượt. Không bảo đảm cứ lượt thứ 20 là gặp tinh anh. Chưa chốt trạng thái mặc định ở bãi đầu.
- **Boss** — Chỉ khiêu chiến riêng. Mốc mở dùng cấp cuối của bãi theo thiết kế hiện tại, boss giữ cấp đó khi người chơi quay lại. Ở cấp 1, nhân vật chưa mặc đồ thắng quái thường nhưng thua boss theo kiểm thử.
- **Chỉ số** — Giữ cách tính hiện tại trong [`enemy`](../src/idle_combat.rs). Với cấp quái L, đặt A = 45 + 5 × L, G = 1 + (L − 1) / 100. Nhân bộ nền (10A, A, A/2) với G và hệ số từng cột bên dưới, làm tròn từng chỉ số. Tên quái, hình và câu chuyện không cộng thêm chỉ số.

| Loại | Sinh lực | Công | Thủ | Ví dụ cấp 1 · Sinh lực / Công / Thủ |
|---|---:|---:|---:|---|
| Thường | ×0,45 | ×0,72 | ×0,70 | 225 / 36 / 18 |
| Tinh anh | ×0,78 | ×0,90 | ×0,90 | 390 / 45 / 23 |
| Boss | ×1,10 | ×1,05 | ×1,00 | 550 / 53 / 25 |

**Logic đã triển khai** — [`farm_on_map`](../src/idle_maps.rs) nhận nhân vật, ID bãi và tùy chọn tinh anh. Máy chủ chọn quái rồi trả về quái đã gặp, cấp, dấu hiệu tinh anh và kết quả trận. `hunt_on_map` vẫn hỗ trợ tính trận với ID cụ thể để đối chiếu. `challenge_boss` kiểm tra mốc cấp riêng. Cả ba đều chặn làng và bãi khóa. Vòng treo liên tục và giao diện điều khiển được theo dõi ở bước 04.

#### Phàm Cảnh · 10 bãi

Từ hổ dữ và thú máy đến yêu thú hóa hình. Hai kiếm linh âm dương ở Trúc Hải là một cặp. Sang Hoa Trận, bóng người ẩn trong những cánh hoa. Ở bãi cuối, lôi kiếp hiện thành rồng chín sừng.

| Cấp · Cảnh giới | Bãi | Hai quái thường | Tinh anh | Boss |
|---|---|---|---|---|
| 1 · Phàm Nhân | Ngọa Hổ Lĩnh | Khỉ Xám / Hổ Vàng | Hổ Đầu Đàn | Bạch Hổ Một Mắt |
| 2–10 · Luyện Khí | Dẫn Linh Khê | Thủy Xà / Mộc Giáp Thú | Cự Giải Đồng Giáp | Lão Quy Nuốt Ngọc |
| 11–14 · Trúc Cơ | Linh Mạch Cốc | Thạch Thử / Tầm Bảo Tu Sĩ | Đoạt Mạch Kiếm Tu | Địa Long Giữ Mạch |
| 15–18 · Kim Đan | Tiềm Long Đàm | Hắc Lân Xà / Thủy Viên | Độc Giác Giao | Hắc Long Độc Nhãn |
| 19–22 · Nguyên Anh | Tử Hà Phong | Vân Viên / Tử Dực Ưng | Đạo Anh Tà Tu | Tử Hà Yêu Bằng |
| 23–26 · Hóa Thần | Trấn Hồn Tháp | Cơ Quan Lang / Phược Hồn Quỷ | Đồng Nhân Trấn Tháp | Cửu Diện Quỷ Vương |
| 27–30 · Luyện Hư | Hàn Hư Động | Tuyết Viên / Băng Phách | Kính Ảnh Thú | Hàn Hư Viên Vương |
| 31–34 · Hợp Thể | Lưỡng Nghi Trúc Hải | Âm Trúc Kiếm Linh / Dương Trúc Kiếm Linh | Hộ Pháp Càn Khôn | Song Sinh Trúc Yêu |
| 35–38 · Đại Thừa | Vạn Tượng Hoa Trận | Mê Điệp / Mộc Ngẫu Hoa Linh | Hồng Y Trận Sư | Thiên Diện Hoa Mẫu |
| 39–42 · Độ Kiếp | Cửu Trọng Lôi Hải | Lôi Điểu / Điện Xà | Chấp Kiếp Kiếm Sứ | Cửu Tiêu Lôi Long |

#### Tiên Cảnh · 11 bãi

Từ lính canh và linh thú giữ tiên môn đến tàn hồn chủ nhân đế cung. Ở Thiên Hà Cổ Độ, chiếc thuyền của ông lái đò chỉ là một chấm nhỏ trên lưng cá Côn.

| Cấp · Cảnh giới | Bãi | Hai quái thường | Tinh anh | Boss |
|---|---|---|---|---|
| 43–46 · Tán Tiên | Tiếp Dẫn Đài | Vân Hạc / Thủ Đài Tiên Binh | Tiếp Dẫn Sứ | Vô Danh Trích Tiên |
| 47–50 · Địa Tiên | Địa Mạch Tiên Nham | Ngọc Giác Lộc / Nham Linh | Địa Mạch Vu Sư | Phụ Sơn Huyền Quy |
| 51–54 · Thiên Tiên | Thanh Vân Động Thiên | Vân Hồ / Thanh Loan | Ngự Thú Tiên Sư | Thôn Vân Bạch Trạch |
| 55–58 · Chân Tiên | Tẩy Kiếm Trì | Tàn Kiếm Linh / Kiếm Trì Thủ Vệ | Ngự Kiếm Thiết Kỵ | Vô Phong Kiếm Tiên |
| 59–62 · Huyền Tiên | Huyền Sương Sơn | Băng Hồ / Tuyết Kỵ | Huyền Sương Kỵ Tướng | Bạch Dạ Băng Hoàng |
| 63–66 · Kim Tiên | Thiên Hà Cổ Độ | Ngân Lân Ngư / Vong Hồn Lữ Khách | Người Lái Đò Mù | Thiên Hà Cự Côn |
| 67–70 · Thái Ất Kim Tiên | Thông Thiên Kiếm Lộ | Phi Kiếm Đồng Tử / Tuần Lộ Kiếm Vệ | Thần Hành Kiếm Sứ | Vấn Thiên Kiếm Tổ |
| 71–74 · Đại La Kim Tiên | Vạn Pháp Thạch Quật | Phù Văn Thạch Nhân / Bích Họa Linh | Thiết Dực Đạo Nhân | Vạn Pháp Chân Quân |
| 75–78 · Tiên Tôn | Trích Tinh Lâu | Tinh Hỏa Trùng / Tuần Tinh Vệ | Thủ Lâu Đao Tướng | Trích Tinh Lão Nhân |
| 79–82 · Tiên Vương | Trấn Giới Quan | Giới Môn Thú / Hắc Giáp Tiên Binh | Phá Giới Thiết Kỵ | Bất Động Tiên Vương |
| 83–86 · Tiên Đế | Lăng Tiêu Đế Cung | Bạch Ngọc Vệ / Kim Ô | Hộ Điện La Hán | Tàn Hồn Tiên Đế |

#### Thần Cảnh · 7 bãi

Dấu tích thần linh hiện ra dưới dạng kiếm gãy, thần cốt và những vị thần đã ngã xuống. Tới Vạn Đạo Tinh Hải, vảy rồng mang hình từng chòm sao.

| Cấp · Cảnh giới | Bãi | Hai quái thường | Tinh anh | Boss |
|---|---|---|---|---|
| 87–90 · Hạ Vị Thần | Thần Vẫn Sơn | Đoạn Kiếm Thần Hồn / Thực Thần Ưng | Vô Chủ Kiếm Thần | Thần Tướng Không Đầu |
| 91–94 · Trung Vị Thần | Tinh Hạch Bí Cảnh | Tinh Tủy Trùng / Xích Tinh Thú | Tinh Hạch Thần Vệ | Dung Tinh Cự Nhân |
| 95–98 · Thượng Vị Thần | U Đô Quỷ Vực | Mai Cốt Binh / Dẫn Hồn Đăng | Câu Hồn Quỷ Sứ | U Đô Minh Chủ |
| 99–102 · Chân Thần | Xích Sa Thần Quốc | Xích Sa Lang / Sa Ảnh Binh | Hoàng Kim Thánh Vệ | Liệt Nhật Thần Quân |
| 103–106 · Thần Vương | Vạn Thần Lăng | Thần Cốt Binh / Ma Nhãn | Thủ Lăng Thần Tướng | Bất Hủ Thi Vương |
| 107–110 · Thần Đế | Thái Cổ Ma Uyên | Ma Cổ Trùng / Vực Sâu Ma Nhãn | Chú Mệnh Cổ Sư | Thái Cổ Ma Đế |
| 111–114 · Đạo Tổ | Vạn Đạo Tinh Hải | Tinh Sa Linh / Du Tinh Kình | Chấp Đạo Linh Đồng | Vạn Đạo Cự Long |

#### Hỗn Độn Cảnh · 3 bãi

Sinh vật sống trong các khe nứt không gian. Mọt Thời Gian gặm mất từng năm ghi trên bia đá. Kẻ Chôn Vùi Kỷ Nguyên mang cả một tòa thành đổ nát trên lưng.

| Cấp · Cảnh giới | Bãi | Hai quái thường | Tinh anh | Boss |
|---|---|---|---|---|
| 115–118 · Hư Không Chân Thần | Hư Không Tuyền Nhãn | Hư Không Thủy Mẫu / Phệ Giới Ngư | Liệt Không Hành Giả | Vô Tướng Uyên Chủ |
| 119–122 · Vĩnh Hằng Chân Thần | Tàn Tích Kỷ Nguyên | Tàn Binh Viễn Cổ / Mọt Thời Gian | Quỷ Diện Sử Quan | Kẻ Chôn Vùi Kỷ Nguyên |
| 123–126 · Hỗn Độn Chúa Tể | Khai Thiên Thần Phong | Hỗn Độn Thạch Thai / Hỗn Nguyên Lôi Thú | Phân Thiên Ma Ảnh | Khai Thiên Cự Thần |

#### Hồng Mông Cảnh · 1 bãi

Bản Ngã Hồng Mông mang diện mạo nhân vật ngày còn ở Vọng Tinh Thôn, dưới chân là bóng của cả biển sao. Chỉ gợi lại ngoại hình, chỉ số vẫn theo công thức boss cấp 127.

| Cấp · Cảnh giới | Bãi | Hai quái thường | Tinh anh | Boss |
|---|---|---|---|---|
| 127 · Hồng Mông Chưởng Khống Giả | Hồng Mông Tổ Địa | Đào Hoa Linh / Vô Tâm Thú | Người Giữ Gốc Đào | Bản Ngã Hồng Mông |

### Thưởng boss đầu ngày

**Đã triển khai ở máy chủ** — [`challenge_boss`](../src/idle_maps.rs) trả kết quả trận, ID boss, `firstWinToday` và `dailyReward`. Mỗi lần thắng vẫn tính EXP và Linh Thạch bình thường. Lần thắng đầu mỗi ngày của từng boss còn có cả trang bị và Huyền Tinh. Nếu thua hoặc đã thắng boss đó trong ngày, `dailyReward` là `null`. Mốc đổi ngày là 0h giờ Việt Nam (`Asia/Ho_Chi_Minh`).

[Bảng lưu lần thắng đầu](../database/migrations/2026_12_13_100931_create_idle_boss_first_wins_table.rs) dùng khóa chính gồm `user_id`, `boss_id` và `win_date`. [Cột thưởng](../database/migrations/2026_12_13_101419_add_reward_to_idle_boss_first_wins_table.rs) lưu cấp boss, danh sách mã trang bị và danh sách cấp đá. Chỉ lượt ghi thành công đầu tiên trả thưởng. Khi nối túi đồ ở bước 03, đọc lại kết quả đã lưu và cập nhật `rewarded_at` trong cùng giao dịch cấp đồ. Chưa chạy migration trên cơ sở dữ liệu chính.

**Mốc số lượng đang dùng để cân bằng** — Mỗi 30 cấp boss tăng 1 món và 1 viên. Tính theo cấp cố định của boss, kể cả khi nhân vật đã lên cấp 127. Đây là mốc triển khai ban đầu, có thể điều chỉnh sau khi đo tốc độ đầy túi.

| Cấp boss | Số boss | Trang bị mỗi boss | Huyền Tinh mỗi boss | Tổng nếu hạ hết nhóm |
|---|---:|---:|---:|---|
| 1–30 | 7 | 1 | 1 | 7 món, 7 viên |
| 31–60 | 7 | 2 | 2 | 14 món, 14 viên |
| 61–90 | 8 | 3 | 3 | 24 món, 24 viên |
| 91–120 | 7 | 4 | 4 | 28 món, 28 viên |
| 121–127 | 3 | 5 | 5 | 15 món, 15 viên |
| **Tổng** | **32** | | | **88 món, 88 viên** |

**Cách chọn vật phẩm đang thử cho thưởng đầu ngày**

- Mỗi món chọn đều một trong 10 ô chính, chọn đều phẩm chất 3, 4 hoặc 5 rồi chọn ngẫu nhiên một mẫu đồ rời phù hợp trong [master trang bị](../database/content/progression/idle-equipment.v1.json). Bậc bằng cấp boss chia 10 làm tròn lên, tối đa bậc 10. Các lượt độc lập, có thể trùng món. Chưa đưa đồ bộ vào thưởng này.
- Mỗi viên theo trần của bãi trong bảng dưới. Nếu trần là 1, luôn nhận cấp 1. Nếu trần là 2–11, xác suất nhận cấp cao nhất là 25%. Nếu trần là 12, xác suất nhận cấp 12 là 15%. Phần còn lại chia đều cho cấp thấp hơn.
- Khi thắng đủ 32 boss, trong 88 viên có 67 viên từ 18 bãi có trần 12. Kỳ vọng 10,05 viên cấp 12 mỗi ngày, chưa tính lượt rơi thông thường. Mức này cần được kiểm tra khi có giới hạn túi và chi phí đổi trang bị.

### Bảng rơi đã chốt

**Đã áp dụng** — [Master](../database/content/progression/idle-drops.v1.json) lưu tỷ lệ quái thường theo phần vạn. Ví dụ 65 tương ứng 0,65%. [Logic rơi đồ](../src/idle_maps/drops.rs) nhân hệ số theo loại quái. Tỷ lệ gặp tinh anh 5% được xét trước giao tranh.

**Kết quả trận** — `farm_on_map`, `hunt_on_map` và `challenge_boss` cùng trả vật phẩm trong `Hunt.drops`. Thưởng đặc biệt của boss nằm riêng ở `dailyReward`. Khi ghi túi, dùng `Rewards::from(&hunt)` rồi `settle_farm` với mã trận cố định. Khi thử lại cần dùng kết quả đã tính, tránh quay lại vật phẩm và tránh cộng thêm thưởng boss đầu ngày vào phần này.

**Mỗi trận thắng** — Thử độc lập hai lần, một lần cho 1 món trang bị và một lần cho 1 viên Huyền Tinh. Có thể nhận cả hai, một trong hai hoặc không có món nào. Nếu xác suất tương ứng là p và q thì xác suất không có cả hai loại là (1 − p) × (1 − q). Thua nhận 0. Chưa tính thưởng boss đầu ngày hoặc nguyên liệu khác. Các cột phần trăm luôn theo thứ tự **thường / tinh anh / boss**.

- **Trang bị** — Bậc theo cấp quái L, lấy số nhỏ hơn giữa 10 và ⌈L / 10⌉. Ví dụ ở Tử Hà Phong, cấp 19–20 rơi bậc 2, từ cấp 21 rơi bậc 3. Quay lại bãi cũ vẫn theo cấp quái của bãi đó. Tạm dùng cách chọn như thưởng boss đầu ngày, chọn đều 10 ô chính và chọn đều phẩm chất 3, 4, 5. Chỉ rơi đồ rời. Bậc 11–12 hiện thiếu mẫu ở 7 ô.
- **Huyền Tinh** — Sau khi rơi, nếu bãi chỉ có một cấp thì nhận cấp 1. Nếu có nhiều cấp, dành 25% cho cấp cao nhất của bãi (15% nếu cấp cao nhất là 12), chia đều phần còn lại cho các cấp thấp hơn. Ví dụ Dẫn Linh Khê rơi cấp 2 với xác suất 6% × 25% = 1,5% trên một trận thắng quái thường. Huyền Tinh cấp 8 có từ cấp 31, cấp 12 có từ bãi 59–62 để kịp nâng đồ bậc 7 ở cấp 61. Giai đoạn làm quen mở dần cấp 1–4 đến Kim Đan, chưa thể nâng +4 ngay ở bãi đầu.
- **Lý do giảm phần trăm ở bãi sau** — EXP yêu cầu mỗi cấp tăng nhanh hơn EXP mỗi trận. Mục tiêu thử là có đồ sớm và hạn chế đầy túi khi cần hàng nghìn trận mỗi bãi. Hồng Mông Tổ Địa tăng nhẹ phần thưởng vì đã hết cấp để lên.

| Cấp idle | Bãi | Bậc đồ | Cấp Huyền Tinh | Trang bị (%) | Huyền Tinh (%) |
|---|---|---|---|---:|---:|
| 1 | Ngọa Hổ Lĩnh | 1 | 1 | 10 / 30 / 40 | 10 / 20 / 30 |
| 2–10 | Dẫn Linh Khê | 1 | 1–2 | 4 / 12 / 16 | 6 / 12 / 18 |
| 11–14 | Linh Mạch Cốc | 2 | 1–3 | 2 / 6 / 8 | 4 / 8 / 12 |
| 15–18 | Tiềm Long Đàm | 2 | 1–4 | 2 / 6 / 8 | 4 / 8 / 12 |
| 19–22 | Tử Hà Phong | 2 → 3 (cấp 21) | 1–5 | 1,8 / 5,4 / 7,2 | 3,5 / 7 / 10,5 |
| 23–26 | Trấn Hồn Tháp | 3 | 1–6 | 1,6 / 4,8 / 6,4 | 3 / 6 / 9 |
| 27–30 | Hàn Hư Động | 3 | 1–7 | 1,4 / 4,2 / 5,6 | 3 / 6 / 9 |
| 31–34 | Lưỡng Nghi Trúc Hải | 4 | 1–8 | 1,2 / 3,6 / 4,8 | 2,8 / 5,6 / 8,4 |
| 35–38 | Vạn Tượng Hoa Trận | 4 | 1–8 | 1,2 / 3,6 / 4,8 | 2,8 / 5,6 / 8,4 |
| 39–42 | Cửu Trọng Lôi Hải | 4 → 5 (cấp 41) | 1–9 | 1 / 3 / 4 | 2,5 / 5 / 7,5 |
| 43–46 | Tiếp Dẫn Đài | 5 | 1–9 | 1 / 3 / 4 | 2,5 / 5 / 7,5 |
| 47–50 | Địa Mạch Tiên Nham | 5 | 1–10 | 0,9 / 2,7 / 3,6 | 2,4 / 4,8 / 7,2 |
| 51–54 | Thanh Vân Động Thiên | 6 | 1–10 | 0,9 / 2,7 / 3,6 | 2,4 / 4,8 / 7,2 |
| 55–58 | Tẩy Kiếm Trì | 6 | 1–11 | 0,8 / 2,4 / 3,2 | 2,2 / 4,4 / 6,6 |
| 59–62 | Huyền Sương Sơn | 6 → 7 (cấp 61) | 1–12 | 0,8 / 2,4 / 3,2 | 2,2 / 4,4 / 6,6 |
| 63–66 | Thiên Hà Cổ Độ | 7 | 1–12 | 0,7 / 2,1 / 2,8 | 2 / 4 / 6 |
| 67–70 | Thông Thiên Kiếm Lộ | 7 | 1–12 | 0,7 / 2,1 / 2,8 | 2 / 4 / 6 |
| 71–74 | Vạn Pháp Thạch Quật | 8 | 1–12 | 0,65 / 1,95 / 2,6 | 2 / 4 / 6 |
| 75–78 | Trích Tinh Lâu | 8 | 1–12 | 0,65 / 1,95 / 2,6 | 2 / 4 / 6 |
| 79–82 | Trấn Giới Quan | 8 → 9 (cấp 81) | 1–12 | 0,6 / 1,8 / 2,4 | 2 / 4 / 6 |
| 83–86 | Lăng Tiêu Đế Cung | 9 | 1–12 | 0,6 / 1,8 / 2,4 | 2 / 4 / 6 |
| 87–90 | Thần Vẫn Sơn | 9 | 1–12 | 0,55 / 1,65 / 2,2 | 1,8 / 3,6 / 5,4 |
| 91–94 | Tinh Hạch Bí Cảnh | 10 | 1–12 | 0,55 / 1,65 / 2,2 | 1,8 / 3,6 / 5,4 |
| 95–98 | U Đô Quỷ Vực | 10 | 1–12 | 0,55 / 1,65 / 2,2 | 1,8 / 3,6 / 5,4 |
| 99–102 | Xích Sa Thần Quốc | 10 | 1–12 | 0,5 / 1,5 / 2 | 1,6 / 3,2 / 4,8 |
| 103–106 | Vạn Thần Lăng | 10 | 1–12 | 0,5 / 1,5 / 2 | 1,6 / 3,2 / 4,8 |
| 107–110 | Thái Cổ Ma Uyên | 10 | 1–12 | 0,5 / 1,5 / 2 | 1,6 / 3,2 / 4,8 |
| 111–114 | Vạn Đạo Tinh Hải | 10 | 1–12 | 0,5 / 1,5 / 2 | 1,6 / 3,2 / 4,8 |
| 115–118 | Hư Không Tuyền Nhãn | 10 | 1–12 | 0,5 / 1,5 / 2 | 1,6 / 3,2 / 4,8 |
| 119–122 | Tàn Tích Kỷ Nguyên | 10 | 1–12 | 0,5 / 1,5 / 2 | 1,6 / 3,2 / 4,8 |
| 123–126 | Khai Thiên Thần Phong | 10 | 1–12 | 0,5 / 1,5 / 2 | 1,6 / 3,2 / 4,8 |
| 127 | Hồng Mông Tổ Địa | 10 | 1–12 | 0,6 / 1,8 / 2,4 | 2 / 4 / 6 |

#### Kiểm tra nhịp nhận đồ

- Ở cấp 1, 32 trận thắng thường cho trung bình 3,2 món và 3,2 viên. Xác suất có ít nhất một món là 1 − 0,9³² ≈ 96,6%. Vẫn có khoảng 3,4% người chơi chưa có món nào khi đủ EXP lên cấp 2.
- Ở Dẫn Linh Khê, nếu 1.000 trận đều thắng và bật tinh anh 5%, trung bình có 950 trận thường, 50 trận tinh anh, 44 món và 63 viên. Tắt tinh anh thì tương ứng 40 món và 60 viên. Xem [ước lượng theo giờ](idle-can-bang.md) khi tính cả thời gian đánh và hồi sinh.
- Tính theo từng cấp từ 1 đến khi đủ EXP lên 127, chỉ thắng quái thường cùng cấp, luôn chuyển sang bãi mới, đột phá ngay và giữ EXP dư. Theo mốc EXP hiện tại cần 97.552 trận, kỳ vọng khoảng 700 món và 1.956 viên, trong đó khoảng 203 viên cấp 12. Đây là phép tính theo số trận, chưa tính thời gian đánh, phí đột phá, số lần chết hay nâng đồ giữa chừng.
- Nâng một món từ +0 lên +16 cần 1 viên mỗi cấp 1–11 và 15 viên cấp 12. Mười món cần 150 viên cấp 12. Mức kỳ vọng 203 viên có dư cho bộ cuối, nhưng vẫn phải đo hao hụt khi đổi đồ. Cần thử tốc độ đầy túi, thu nhập theo giờ, quay về bãi đầu săn đá cấp 1 và khả năng lặp boss quá hiệu quả.

## 03 · Nhân vật, túi đồ và ví

- [x] Khởi tạo một nhân vật theo tài khoản, lấy tên tài khoản và ảnh mặc định. Lưu cấp, EXP và các món đang mặc. Tính lại cảnh giới, sinh lực, tấn công, phòng thủ và lực chiến theo master. Phàm Nhân cấp 1 chưa mặc đồ có 500 sinh lực, 50 công, 25 thủ.
- [x] Lưu ví Linh Thạch, túi, trang bị đang mặc và Tinh Hoạt Lực. Mỗi giao dịch ghi biến động và số dư, chặn âm, gửi lại cùng thao tác không trừ hoặc cộng hai lần.
- [x] [Trang nhân vật và túi đồ](../resources/js/pages/Idle/Inventory.tsx) tại `/tu-tien/tui-do` có các tab Tất cả, Trang bị, Nguyên liệu, Tiêu hao, Rương và Khác. Sắp xếp theo mới nhận, tên hoặc phẩm chất. Xem chi tiết và khóa món.
- [x] Mặc, thay và tháo đồ. Dùng Tinh Khí Tán hoặc Hoạt Khí Tán cấp 1–3 để hồi lần lượt 500, 1.000 hoặc 1.500 Tinh Hoạt Lực. Lễ rương Huyền Tinh cấp 1–3 cho 10 viên cùng cấp. Vật phẩm chưa cấu hình hiệu ứng không bị tiêu hao.
- [x] Nhận thưởng boss theo thứ tự ngày thắng. Chỉ đánh dấu đã nhận khi toàn bộ quà vào túi. Nếu thiếu chỗ, giữ nguyên quà.
- [x] Bán trang bị lẻ và bán nhanh theo đúng phẩm chất đã chọn. Tự bán đồ rác là tùy chọn sau.

**Đã chốt với người dùng** — Túi tối đa **100 ô**. Đầy túi thì dừng treo, giữ đủ phần thưởng. Trang bị bán bằng **70% giá gốc**.

- Mỗi trang bị chiếm một ô riêng, đồ đang mặc nằm ngoài 100 ô. Vật phẩm khác cùng mã cộng dồn. Mặc thay thế vẫn được khi túi đầy, tháo ra cần còn ô trống.
- Bước 04 dùng chung `credit_farm` với `settle_farm` để ghi nhiều trận trong một giao dịch. Ví dụ còn 1 ô, trận cuối rơi 3 trang bị, 1 món vào túi và 2 món lưu chờ. Tiền và EXP trận đó vẫn cộng đủ. Khi giải phóng ô, hệ thống tự đưa phần chờ vào túi. Mốc thời gian và thưởng được lưu cùng nhau để không tính trùng trận.
- Giá gốc lấy từ cột `Price` theo mã trang bị Kiếm Thế cụ thể. Ví và lịch sử ghi theo phần mười Linh Thạch, nên giá gốc 1 bán được 0,7 và giá gốc 300 bán được 210. Món không có giá dương, món khóa và món đang mặc không bán được. Bán nhanh còn loại trừ đồ đã cường hóa.

[Lưu nhân vật và giao dịch](../src/idle_inventory.rs) · [Migration](../database/migrations/2026_12_13_104829_create_idle_characters_table.rs) · [Nhập giá và icon](../scripts/import-idle-inventory.mjs) · [Kiểm thử](../tests/idle_inventory.rs)

## 04 · Treo máy online và offline

- [x] [Treo máy](../resources/js/pages/Idle/Farming.tsx) tại `/tu-tien/treo-may`. Chọn một bãi đã mở, bật hoặc tắt tinh anh, bắt đầu, đổi bãi và dừng. Không gặp boss. Tinh anh mặc định tắt.
- [x] [Máy chủ](../src/idle_inventory/farming.rs) lưu một phiên trong `idle_characters.state`. Thời gian tính từ lần đồng bộ gần nhất. Online không giới hạn. Offline tối đa **24 giờ mỗi lần rời game, hưởng 100%**. Quá hạn thì dừng và bỏ thời gian vượt mốc.
- [x] Chỉ trả thưởng trận hoàn tất. Mỗi lần đồng bộ, khóa nhân vật và ghi tiến độ, EXP, Linh Thạch, vật phẩm trong cùng giao dịch. Dừng ngay ở 100 ô, giữ đủ thưởng trận cuối. Dọn túi rồi bấm **Treo lại** để mở phiên mới. Thưởng đã tự cộng.
- [x] Lưu thời lượng và kết quả trận đang đánh. Trang bị, cấp và cấu hình mới áp dụng khi tạo trận kế tiếp. Đổi bãi hoặc đổi chế độ tinh anh sẽ mở phiên mới, hủy trận dở và giữ nguyên thời gian chờ tìm quái hoặc hồi sinh. Thua không mất EXP, sau **10 giây** tự vào trận mới.
- [x] Hiện thời gian còn lại của trận, thời gian cả phiên, tổng thắng thua và thu nhập thực nhận mỗi giờ gồm EXP, Linh Thạch, trang bị và Huyền Tinh. Cảnh báo khi còn tối đa 8 ô. Thua liên tiếp 2 trận thì gợi ý bãi yếu hơn hoặc tắt tinh anh. Người chơi tự quyết định đổi bãi.
- [x] [Kiểm thử](../tests/idle_farming.rs) dùng đồng hồ máy chủ giả lập qua nửa đêm, mốc giới hạn 24 giờ, hai tab, gửi lại yêu cầu, nhận sớm, đổi bãi, hồi sinh và giữ vật phẩm tràn túi.
- Dùng chung phông Ngọa Hổ Lĩnh và hiển thị quái theo nhóm hình. Chưa thêm tự mua thuốc, thực phẩm, rượu, sửa đồ hoặc tự đổi bãi.
- **Ước tính thời gian đầy túi** · Cấp 1 săn thường ở Ngọa Hổ Lĩnh, 400 trận thắng/giờ × 10% = 40 trang bị/giờ. Bình, đá cấp 1, Tàng hồng hoa và Khương huỳnh chiếm 4 ô nếu giữ tất cả. Còn 96 ô cho trang bị, dự kiến **2 giờ 24 phút** là đầy. Giới hạn offline 24 giờ chỉ áp dụng khi túi vẫn còn chỗ.

## 05 · Tu luyện và đột phá

- [x] [Nhận thưởng săn](../src/idle_inventory.rs) cộng EXP riêng cho nhân vật idle. [Cấp thực đạt](../src/idle_realms.rs) tự tăng qua nhiều tầng hoặc kỳ trong cùng cảnh giới. Dừng ở trần và giữ EXP dư.
- [x] [Tu luyện](../resources/js/pages/Idle/Cultivation.tsx) tại `/tu-tien/tu-luyen` hiển thị EXP cấp hiện tại, tổng EXP, điều kiện còn thiếu, đan bị khóa và bãi đã mở. Đột phá thành công có thông báo và hiệu ứng hỗ trợ giảm chuyển động.
- [x] [Đột phá](../src/idle_inventory/cultivation.rs) dùng giao dịch túi đồ. Khóa nhân vật, kiểm tra cảnh giới đích, EXP và đan, tiêu hao 1 viên, lưu cấp và ghi lịch sử theo tài khoản và cảnh giới đích. Gửi lại không trừ thêm đan. Bãi mở theo cấp mới.
- **Quy tắc đang dùng** — Bấm Đột phá ở cả 31 lần đổi cảnh giới. Thành công 100% khi đủ điều kiện. Ví dụ, 32 EXP và 1 viên mở Luyện Khí cùng Dẫn Linh Khê. Nếu đã có 5.324 EXP thì lần đầu lên thẳng Luyện Khí Tầng 9 và cần thêm một lần đột phá để vào Trúc Cơ. Đạt cấp 127 thì giữ số EXP đã tích lũy, dừng cộng EXP mới và vẫn nhận các thưởng khác.
- [x] [31 đan riêng](../database/content/progression/idle-pills.v1.json) cho 31 lần đột phá. Từ Tu luyện mở đúng công thức trong Chế tạo. Không tự cấp, bán hoặc cho quái rơi đan thành phẩm.

## 06 · Trang bị, bộ đồ và cường hóa

- [x] [Master trang bị](../database/content/progression/idle-equipment.v1.json) gồm 4.742 mẫu và 15 bộ. Đã có logic cộng chỉ số, mốc bộ, bậc, phẩm chất và báo giá cường hóa.
- [x] Từ Túi đồ vào [Trang bị](../resources/js/pages/Idle/Equipment.tsx) tại `/tu-tien/trang-bi`. Mặc, thay, tháo theo 10 ô gồm vũ khí, nón, áo, yêu đái, giày, hộ uyển, hộ thân phù, nhẫn, dây chuyền và ngọc bội. Đã gắn icon cho 1.715 mẫu chính, phân biệt mã `alt:` theo bảng nguồn.
- [x] [So sánh trước khi mặc](../resources/js/pages/Idle/equipment-details.tsx) hiển thị bậc, phẩm chất, cấp yêu cầu, thay đổi sinh lực, công, thủ và lực chiến. Đếm các mốc cộng dồn đang có, được thêm và bị mất của 15 bộ. Máy chủ dùng cùng cách tính với chiến đấu.
- [x] Giữ đóng các ô ngựa, phi phong, chân nguyên, mật tịch, ấn, thánh linh, trận, quan ấn và huy chương. Cả túi và trang trang bị chỉ cho mặc đồ thuộc 10 ô chính.
- [x] [Cường hóa và ghép đá](../src/idle_inventory/equipment.rs) dùng chung túi, ví và sổ giao dịch của nhân vật. Kiểm tra vật liệu chưa khóa và số dư, bảo toàn phần lẻ của Linh Thạch. Chỉ báo thành công sau khi lưu. [Kiểm thử](../tests/idle_equipment.rs) bao phủ cả yêu cầu lặp và túi đầy.
- **Đã chốt** — Ghép miễn phí 3 Huyền Tinh cùng cấp thành 1 viên cấp kế, tối đa cấp 12. Ghép và cường hóa thành công 100%. Đồ phẩm chất 1 không nâng được. Các bậc 1–3, 4–6, 7–9 và từ 10 có trần lần lượt +4, +8, +12, +16. Mức đích n tốn 20 × n² Linh Thạch và 1 viên cấp n đến +12. Từ +13 đến +16 dùng lần lượt 2, 3, 4, 5 viên cấp 12. Tổng từ +0 đến +16 là 29.920 Linh Thạch, mỗi cấp 1–11 một viên và 15 viên cấp 12.
- **Khi đổi đồ** — Cường hóa gắn với từng bản sao, giữ nguyên khi tháo. Chưa chuyển mức nâng sang món mới. Ưu tiên chọn từng món để người chơi thấy mốc bộ bị mất trước khi đổi, chưa tự mặc cả bộ theo lực chiến.

## 07 · Chế tạo và Tinh Hoạt Lực

- [x] [Danh mục](../database/content/progression/idle-crafting.v1.json) và [logic chế tạo](../src/idle_crafting.rs) có 569 công thức, gồm [31 đan đột phá](idle-dan-dot-pha.md), 133 gia công, 89 vũ khí, 181 phòng cụ, 51 trang sức, 26 thuốc và 58 loại khác. 17 công thức sự kiện chưa giới hạn lịch.
- [x] Mở theo cấp nhân vật, dùng nguyên liệu đã gia công trước, tự gia công phần thiếu, báo tổng phí, chế hàng loạt và giữ tỷ lệ phẩm chất. [Kiểm thử](../tests/idle_crafting.rs) gồm trường hợp thất bại không mất nguyên liệu.
- [x] Người dùng chốt **0 điểm và 2 bình 500** cho nhân vật mới. Tặng một lần khi tạo nhân vật, hai bình Tinh Khí Tán xếp chung một ô. Chỉ dùng bình mới tăng điểm. Không hồi online, offline hoặc khi săn, không giới hạn theo cảnh giới hay đặt trần tích điểm.
- [x] Tinh Khí Tán và Hoạt Khí Tán cấp 1–3 cộng lần lượt 500, 1.000 và 1.500 điểm. Dùng trực tiếp từ Chế tạo hoặc Túi đồ. Có đường dẫn mua thêm ở Kỳ Trân Các.
- [x] Giữ phí gốc đến 100 điểm. Phần vượt 100 tính 10%, làm tròn lên trên từng đơn vị gia công và chế tạo trước khi nhân số lượng. Giữ nguyên JSON gốc. Đơn đao từ 4 quặng đồng vẫn tốn 40 điểm. Công thức #1463 từ nguyên liệu thô giảm từ 200.000 xuống 27.290 điểm.
- [x] [Chế tạo](../resources/js/pages/Idle/Crafting.tsx) tại `/tu-tien/che-tao` có tìm kiếm, lọc nhóm và cấp, chọn số lượng, nguyên liệu có và thiếu, phí gia công, tổng phí, tỷ lệ phẩm chất và kết quả từng lô.
- [x] [Xử lý trên máy chủ](../src/idle_inventory/crafting.rs) dùng chung giao dịch với túi. Loại nguyên liệu khóa, tính cả ô trống sau khi trừ vật liệu. Thiếu điểm, nguyên liệu hoặc chỗ thì giữ nguyên túi. Ghi lại thành phẩm và chi phí theo tài khoản và phiên bản túi. Gửi lại cùng lô trả kết quả đã lưu, không quay lại phẩm chất.
- [x] Tự gia công từ nguyên liệu thô của bãi hiện tại hoặc dùng nguyên liệu đã gia công trước. [Bảng chi phí và số trận thắng cho từng loại đan](idle-dan-dot-pha.md).
- [x] Đã kiểm tra 132 nguyên liệu thô cho toàn bộ 569 công thức. Từ màn hình chế có thể xem bãi và chọn săn thêm một nguyên liệu mỗi 5 trận thắng trong phiên. Công thức 1024 và 1025 tính cả cấp tự gia công khi thiếu nguyên liệu đã chế.

## 08 · Cửa hàng và Thành tựu

- [x] [Wiki Cửa hàng](../resources/js/pages/Wiki/Shops.tsx) tại `/wiki/cua-hang` có [19 quầy, 1.008 dòng bán, 569 thẻ](../database/content/wiki/shops.json), icon, giá gốc, mô tả, điều kiện, tìm kiếm, phân loại, phân trang và 7 mục hướng dẫn.
- [x] [Kỳ Trân Các](../resources/js/pages/Idle/Shop.tsx) tại `/tu-tien/cua-hang` có lối vào từ Túi đồ và Chế tạo. Gồm quầy Cơ bản, Cao cấp, Dược phẩm, tìm không dấu, lọc theo cấp, 15 ô mỗi trang và 20 giao dịch gần nhất. Chỉ dùng Linh Thạch.
- [x] [Danh mục](../database/content/progression/idle-shop.v1.json) có 100 món phẩm chất 3, mỗi bậc 1–10 đủ 10 ô chính. Trong 569 thẻ Wiki có 307 thẻ thuộc các ô này. Gộp biến thể cùng mẫu còn 205 món phẩm chất 8 mở từ cấp 91. Loại các ô phụ và vật phẩm chưa có công dụng trong idle. Sáu loại thuốc gồm Tinh Khí Tán và Hoạt Khí Tán, mỗi loại có ba mức hồi 500, 1.000 và 1.500 điểm. Chạy lại `node scripts/import-idle-shop.mjs` khi thay dữ liệu Wiki, trang bị hoặc túi.
- [x] [Máy chủ](../src/idle_inventory/shop.rs) kiểm tra mã, cấp thực đạt, số lượng, tổng tiền, ví và chỗ trống. Mỗi đơn mua 1–99 bản của một món. Thuốc có thể xếp chồng khi hết ô. Không mua khi còn đồ chờ. Ghi lịch sử, cấp hàng và trừ tiền cùng giao dịch trong sổ túi đồ. Gửi lại cùng mã đơn trên cùng tài khoản chỉ ghi một lần. Đổi nội dung cùng mã bị từ chối.
- [x] Đã [đo thu nhập](idle-can-bang.md) và giữ nguyên giá cho bản đầu. Tiền bán hết đồ vượt tiền trực tiếp ở 27/32 bãi. Giá mua trang bị cơ bản lấy mức lớn hơn giữa giá gốc và 40 × bậc³, đồ cao cấp từ 800.000 Linh Thạch. Giá bán 70% giá gốc. Bình mở ở cấp 1, 11, 21 giá 40, 80, 120 Linh Thạch.
- **Thành tựu** — Đang làm ở luồng riêng. Chỉ phối hợp điểm tích hợp khi cần.

## 09 · Giao diện và hình ảnh

**Bản duyệt bố cục ngày 13/12/2026** · Mở [Ngọa Hổ Lĩnh](idle-ui/index.html) trực tiếp bằng trình duyệt. [Màn hình chính](idle-ui/desktop.webp) · [Nhân vật và túi](idle-ui/items.webp) · [Lực chiến](idle-ui/stats.webp) · [Điện thoại](idle-ui/mobile.webp).

- [x] Dựng bản thử riêng theo bố cục Kiếm Thế. Đối chiếu `Client/pak/ui/001c/wndconfig.ini`, `_ui3/minimapnormal.ini` và 7 ảnh người dùng gửi. Giữ vùng giữa cho bãi săn, góc trái trên cho nhân vật, góc phải trên cho bản đồ, bên phải theo dõi phiên, dưới trái cho nhật ký và đáy màn hình cho thanh thao tác.
- [x] Ảnh 1–4 làm mẫu cho ô đồ quanh nhân vật, cột chỉ số và bảng thuộc tính khi rê chuột, lấy nét bằng phím hoặc chạm. Bấm **F1** rồi **B** để mở hai cửa sổ trên máy tính. Túi có 100 ô theo [sức chứa hiện tại](../src/idle_inventory.rs), 10 cột trên máy tính và 8 cột trên màn hình hẹp. Trang bị và icon mẫu lấy trong danh mục dự án. Sao minh họa phẩm chất.
- [x] Ảnh 5–6 làm mẫu cho cửa sổ thứ hai và nhóm có thể thu gọn. Bấm **Lực chiến** để xem 10 món đang mặc, chỉ số trước và sau. Ảnh 7 gợi ý phân màu từng cột của bảng tổng kết khi dừng săn. Giữ một loại tiền Linh Thạch. Không thêm nghiệp vụ quản trị, Tài phú hay Ngũ Hành.
- [x] Tạo nền #33, kiếm khách, Hổ Vàng #3302, bộ 12 icon. [Nguồn và prompt ImageGen](../public/idle/assets/manifest.json) ghi kích thước và ID đối chiếu. Giữ chữ, hiệu ứng, số sát thương, các lớp hình và nút riêng biệt. Dùng lại nút ngọc và phông SVN-Georgia của dự án.

**Phạm vi bản thử** · Có thể mở cửa sổ, đổi tab, lọc, sắp xếp túi, xem thuộc tính, bắt đầu, dừng và treo lại. Phiên lặp Hổ Vàng để xem bố cục, mỗi 5 giây một trận minh họa. Tùy chọn tinh anh chỉ đổi trạng thái hiển thị. Không đồng bộ máy chủ, không ghi EXP, tiền hay vật phẩm. Chỉ minh họa một số bãi và cửa sổ, chưa duyệt mỹ thuật hoặc nhịp chiến đấu. Mục dưới ghi lại phần đã tích hợp vào ứng dụng.

- [x] [/tu-tien](../resources/js/pages/Idle/Farming.tsx) mở bãi săn với cảnh giới, EXP, lực chiến, ví, tranh nền, quái, thời gian, thưởng dự kiến và điều khiển phiên thật.
- [x] Cửa sổ nhân vật, trang bị, thông tin vật phẩm, túi, chọn bãi, đột phá, cường hóa, chế tạo, cửa hàng, khiêu chiến và tổng kết. Lối vào Thành tựu nằm trong tổng kết.
- [x] Đã dùng nền Ngọa Hổ Lĩnh #33, kiếm khách, Hổ Vàng, icon, hiệu ứng và số sát thương tách lớp. Dùng chung nền trong bản đầu. Tranh riêng từng bãi chờ duyệt mỹ thuật.
- [x] [Chrome](../tests/idle_browser.rs) với tài khoản kiểm thử, bản build và PostgreSQL. Xem kết quả dưới đây. ID, tệp và nguồn hình có trong [manifest](../public/idle/assets/manifest.json).

**Kiểm tra bản thử Bước 09** · Chrome cục bộ qua Playwright ở 12 kích thước từ 320 × 568 đến 1672 × 941, gồm điện thoại ngang. Không tràn trang, không có ảnh lỗi. Đã kiểm tra F1, B, M, T, C, V, P, Esc, chuyển cửa sổ, lọc và sắp xếp túi, bảng thuộc tính, tổng kết, treo lại và chạm mở/đóng bảng vật phẩm trên màn hình giả lập 390 × 844. Sự kiện tải trang từ tệp cục bộ ở lượt cuối khoảng 0,76 giây, chưa đo qua mạng. Bốn ảnh WebP mới có tổng dung lượng khoảng 1,05 MB.

## 10 · Cân bằng, kiểm thử và mở rộng

- [x] Đã chạy đủ 3 migration idle trên PostgreSQL cục bộ, batch 6. Kiểm tra tạo nhân vật với tài khoản mới trên PostgreSQL kiểm thử cô lập.
- [x] [Tài khoản mới trên database kiểm thử](../tests/idle_farming.rs#L42) tự săn đủ 32 EXP, mua và mặc vũ khí, chế Dẫn Khí Đan rồi đột phá Luyện Khí.
- [x] [Thử đến Kim Đan](../tests/idle_farming.rs#L113) qua 3 bãi, dùng 1 bình khởi tạo 500 điểm. Chế 3 viên hết 204 điểm, còn 296 điểm.
- [x] Khi [túi bị cũ sau trận thắng](../tests/idle_farming.rs), tải lại nhân vật sau phản hồi 409. Bán hàng loạt cần xem lại số món và giá rồi xác nhận lại.
- [x] [Mốc cân bằng bản đầu](idle-can-bang.md) khoảng 290 giờ săn thường hoặc 297 giờ khi bật tinh anh theo cấu hình tham chiếu. Dùng chung nhịp online và offline. Thời gian thực phụ thuộc trang bị, túi và lúc đột phá.
- [x] [Đã kiểm thử](../tests/idle_game.rs) bản lưu cũ trong trận, đan cũ, tài khoản mới đi hết 31 lần đột phá đến cấp 127, thưởng lặp, tranh chấp và lỗi ghi.
- **Tùy chọn sau bản đầu** — Bí cảnh, công pháp, nhiệm vụ ngày, điểm danh, boss thế giới, thú cưỡi, đồng hành, danh hiệu, ngoại trang, bảng xếp hạng, thư, bang hội, chợ, PvP và triệu hồi. Chí mạng, sát thương chí mạng, tốc độ đánh và hút máu cũng chưa chốt.

## Theo dõi tiến độ

**Kết quả tích hợp ngày 13/12/2026** · 73 bài Rust và 38 bài frontend đạt. [Bài Chrome](../tests/ui-fixtures/idle-browser.mjs) chạy riêng, đăng nhập thật trên máy chủ kiểm thử, thử sáu kích thước 320–1.440 px, sáu cửa sổ, phím tắt, tải lại, dừng treo, thua boss, nhận thưởng đầu ngày và đổi tới bãi 32. Hai tab cùng mở túi, một bên khóa đồ thì bên kia không bán được theo danh sách cũ. Trang game có nút treo sau khoảng 0,21–0,92 giây trong các lần chạy cục bộ với tệp build phục vụ tại máy. Đây không phải thời gian tải qua Internet.

Build client/SSR, TypeScript và kiểm tra riêng phần game đạt. Kiểm tra định dạng chung của dự án còn báo `public/item-icons/manifest.json`, `public/skill-icons/manifest.json` và `resources/js/lib/learning/request.ts`. Những dòng phía dưới là nhật ký theo từng thời điểm.

| Ngày | Việc đã kiểm tra | Việc tiếp theo |
|---|---|---|
| 13/12/2026 | [Đã đi hết 127 cấp](idle-can-bang.md) bằng 31 đan trên tài khoản mới. Đã nối bãi săn, boss, nguyên liệu, túi và các cửa sổ. | Khi chơi thử, theo dõi tiền bán đồ và nhịp đầy túi. Chỉ mở rộng tranh riêng theo bãi sau khi duyệt. |
| 13/12/2026 | [Đan đột phá](idle-dan-dot-pha.md) · 66 bài Rust, 38 bài frontend đạt. Kiểm tra cả 31 công thức, từ chối đan sai loại, thử trọn 3 lần đột phá đầu và xem trang chế đan ở 320, 390, 768 và 1.440 px với dữ liệu mẫu. | Đo lại chi phí và nhịp rơi sau khi chơi thử. |
| 13/12/2026 | [Rà soát 01–09](idle-tu-tien-ra-soat-2026-12-13.md) · 63 bài Rust và 38 bài frontend đạt. Kiểm tra kiểu, build client/SSR và kiểm tra riêng giao diện idle đạt. | Chuẩn bị database, khép kín vòng đầu, xử lý xung đột túi, nối boss, đồ bộ và giao diện chính. |
| 13/12/2026 | Bước 05 · 43/43 bài đạt trên 6 bộ test idle và thư viện, gồm [4 bài đột phá](../tests/idle_cultivation.rs) và [3 bài cảnh giới](../tests/idle_realms.rs). Đã thử 127 cấp, 31 mốc, đan khóa, yêu cầu lặp, hai lượt đồng thời, tải lại và cấp cuối. TypeScript, build và kiểm tra riêng giao diện đạt. Đã xem dữ liệu thử ở 320, 390, 768 và 1.440 px. | Khi có công thức, thử lại từ tài khoản mới đến Luyện Khí bằng đan tự chế. |
| 13/12/2026 | Bước 03 · 5/5 kiểm thử túi và ví đạt trên PostgreSQL kiểm thử. Đã thử 99 ô cộng 3 món, nhận lại thưởng, bán lẻ và bán theo phẩm chất, khóa đồ, mặc/tháo, dùng bình, mở rương và nhận thưởng boss. Giao diện với dữ liệu thử đã kiểm tra ở 320, 390, 768 và 1.440 px. Build đạt. | Bước 04 dùng kết quả của `settle_farm` để dừng phiên treo. Migration bước 03 chưa được triển khai lên database chính trong bước này. |
| 13/12/2026 | Đợt kiểm thử trước có 18 bài idle đạt trên cấu hình 4 map. Checklist đã đối chiếu 32 mốc và quái dự thảo. | Bước 01, duyệt phân bổ map trước khi cập nhật master. |
| 13/12/2026 | Bước 01 · Đối chiếu 127/127 cấp với bảng Nova, 32/32 cảnh giới với master và 32/32 cặp bãi, quái với Kiếm Thế. Đổi đề xuất #59 thành #63, số mã cảnh riêng tăng từ 31 lên 32. Chỉ sửa tài liệu. | Chờ duyệt danh sách. Chưa nhập 29 bãi, chưa chốt quái hoặc xác suất rơi. |
| 13/12/2026 | Bước 01 · Đề xuất 33 tên hiển thị, chia bảng theo 5 nhóm. Giữ nguyên ID, tên gốc, cấp và quái tham khảo. | Duyệt tên và danh sách trước khi cập nhật master. |
| 13/12/2026 | Đã chốt tên, cập nhật master và giới hạn cấp quái theo bãi. `rustfmt --check` đạt trên 2 tệp Rust đã sửa. 19/19 bài idle đạt, gồm 4 bài map. | Bước 02 · Duyệt 128 quái đề xuất và cách gặp boss. Bảng rơi và tần suất chưa chốt. |
| 13/12/2026 | Phương án A · Đã nhập 128 quái và tách boss. 21/21 bài idle đạt, gồm 6 bài map. Đã tính số trận và kỳ vọng rơi theo EXP đến cấp 127. | Chốt tần suất tinh anh và thử tỷ lệ rơi. Chưa bật phát thưởng vật phẩm. |
| 13/12/2026 | Phương án C · 22/22 bài idle đạt trên PostgreSQL kiểm thử, gồm 7 bài map. Đã thử thua rồi thắng, thắng liên tiếp, khác tài khoản, khác boss và hai lượt thắng tại mốc đổi ngày. | Chốt phần thưởng đặc biệt. Bản ghi lưu quyền nhận, chưa phát đồ vào túi. |
| 13/12/2026 | Đã lưu cả trang bị và Huyền Tinh theo cấp boss. 24/24 bài idle đạt, gồm kiểm tra 32 boss, 300 tổ hợp bậc, ô và phẩm chất, chống nhận trùng và tổng 88 món, 88 viên. Rustfmt và Clippy đạt trên phần đã sửa. | Chốt tần suất tinh anh và tỷ lệ rơi thường. Nối phần thưởng vào túi ở bước 03. |
| 13/12/2026 | Đã chọn phương án A cho tần suất tinh anh 5%. Kiểm tra 200 kết quả ở cả hai chế độ trên 32 bãi, không gặp boss. 26/26 bài idle đạt, Rustfmt và Clippy đạt. | Duyệt bảng rơi trang bị và Huyền Tinh sau mỗi trận thắng. |
| 13/12/2026 | Bảng rơi A · 33/33 bài kiểm thử đạt. Đã đối chiếu 192 tỷ lệ, 948 mẫu đồ rời và 12 cấp đá. Kiểm tra các ngưỡng, thua, rơi cả hai loại và ghi túi hai lần với cùng kết quả, cùng mã trận. | Chốt nhịp chiến đấu rồi đo thu nhập mỗi giờ, lượng đồ vào túi và hiệu quả săn boss lặp lại. |
| 13/12/2026 | [Nhịp B](#nhịp-chiến-đấu) · 39/39 bài kiểm thử đạt ở thư viện, chiến đấu, bãi, cảnh giới, chế tạo và túi. Đã kiểm tra lượt đầu, đòn kết liễu, thua, thời điểm tìm quái và vào trận mới. Ước tính 300–450 trận thắng mỗi giờ ở 6 mốc cấp khi chỉ săn quái thường. Rustfmt và Clippy đạt trên phần đã sửa. | Chốt hồi máu và hồi sinh trước khi so sánh thu nhập khi bật tinh anh. |
| 13/12/2026 | Bước 06 · 49 bài idle đạt qua các lượt chạy, gồm 6 bài trang bị. Đã kiểm tra icon, lưu theo tài khoản, ngưỡng bộ, túi đầy, đá khóa, yêu cầu lặp và nâng đến +16. Đã chạy lại 12 bài bản đồ và 3 bài cảnh giới sau khi điều chỉnh kiểm thử theo túi khởi tạo. Đạt kiểm tra kiểu, build và lint riêng. Chrome với dữ liệu mẫu ở 320, 390, 900, 1.440 px hiển thị đủ icon, không tràn ngang. Đã thử bàn phím và ghép đá. | Đo thời gian kiếm đủ đồ bộ và nâng đồ khi treo. Kiểm tra định dạng toàn dự án còn báo hai manifest icon, tệp learning/request.ts và check-cultivation.html. |
| 13/12/2026 | Bước 08 · [3/3 kiểm thử cửa hàng](../tests/idle_shop.rs) đạt trên PostgreSQL, gồm hai lần gửi cùng lúc, đổi nội dung đơn, sai mã, sai giá, thiếu tiền, thiếu cấp, thiếu ô, xếp chồng và tách tài khoản. [Kiểm thử danh mục](../tests/frontend/idle-shop.test.mjs) đạt cùng 37 bài frontend khác. Đã kiểm tra bàn phím, tìm không dấu, tổng tiền, cảnh báo thiếu tiền và lịch sử bằng dữ liệu thử. 320, 390, 768 và 1.440 px không tràn ngang hoặc lỗi ảnh. TypeScript, kiểm tra riêng và build client/SSR đạt. | Đo giá mua theo thu nhập thực ở bước 10. Kiểm tra định dạng toàn dự án còn báo hai manifest icon và learning/request.ts. |

| 13/12/2026 | Bước 07 · [4 kiểm thử tích hợp](../tests/idle_workshop.rs), 6 bài công thức, 5 bài túi và 3 bài cửa hàng đạt. Đã thử cấp bình một lần, sau 3 ngày không hồi, gửi đồng thời, thiếu điểm, khóa nguyên liệu, hết ô và tái sử dụng ô vừa trống. 38 bài frontend, kiểm tra kiểu, lint riêng và build client/SSR đạt. Trên bản build với dữ liệu thử ở 320, 390 và 1.440 px đã kiểm tra lọc công thức, focus, tăng số lượng, chặn khi thiếu vật liệu, icon vuông và không tràn ngang. | Chờ phân bổ nguồn nguyên liệu và chốt công thức Đan Đột Phá sau. Kiểm tra định dạng toàn dự án còn báo hai manifest icon, learning/request.ts và check-cultivation.html. |
| 13/12/2026 | Bước 04 · 61/61 bài kiểm thử Rust đạt, gồm 5 bài phiên treo với PostgreSQL và mô phỏng 8 giờ. Đã kiểm tra kiểu, lint riêng và build. Chrome với dữ liệu mẫu ở 320, 390, 768 và 1.440 px không tràn ngang. Đã thử ngắt rồi nối lại yêu cầu, dừng và treo lại. | So sánh thời gian đầy túi và thu nhập khi bật tinh anh. |

Chạy từ English Space khi thay đổi logic idle bằng `cargo test --locked --test idle_game --test idle_balance --test idle_realms --test idle_maps --test idle_combat --test idle_crafting --test idle_workshop --test idle_inventory --test idle_farming --test idle_cultivation --test idle_equipment --test idle_shop --lib`. Sau mỗi bước ghi rõ phần đã chạy, kết quả, quyết định mới và việc tiếp theo.

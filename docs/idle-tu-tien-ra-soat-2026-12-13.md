# Rà soát game idle tu tiên · 13/12/2026

> Bản ghi trước khi tích hợp. Xem [checklist hiện tại](idle-tu-tien-checklist.md) và [kết quả thử đến cấp 127](idle-can-bang.md) để biết những việc đã hoàn thành sau lần rà soát này.

[Trở lại checklist](idle-tu-tien-checklist.md) · [Các đường dẫn trong ứng dụng](../src/routes/web.rs) · [Kiểm thử hành trình người chơi](../tests/idle_farming.rs)

**Kết luận** — Đã có các chức năng chính của 9 bước. Người chơi mới trên database kiểm thử săn được, mua và mặc đồ được, nhưng chưa thể tự đột phá lần đầu. Bản thử hình ảnh bước 09 vẫn chạy riêng. Chưa nên đánh dấu hoàn thành toàn bộ.

## Những việc cần làm theo thứ tự

1. **Chuẩn bị database ứng dụng.** Lúc rà soát, `cargo run --locked -- migrate:status` báo cả 3 migration ngày 13/12 đang chờ, gồm `100931_create_idle_boss_first_wins_table`, `101419_add_reward_to_idle_boss_first_wins_table` và `104829_create_idle_characters_table`. Chưa chạy migration trong đợt rà soát. Sau khi triển khai đúng môi trường, đăng nhập và kiểm tra tạo nhân vật tại `/tu-tien`.
2. **Mở đường từ Phàm Nhân đến Luyện Khí.** Chốt nguồn nguyên liệu ở Ngọa Hổ Lĩnh và công thức Đan Đột Phá. Thử đi từ túi khởi tạo đến đủ 32 EXP, tự làm 1 đan, đột phá, mở Dẫn Linh Khê. Sau đó thử tiếp đến Trúc Cơ và Kim Đan. Giữ quyết định chưa tự cấp đan, bán đan hoặc cho quái rơi thẳng đan.
3. **Nối chế tạo với các bãi.** Lập bảng nguyên liệu theo bãi và cấp mở công thức. Kiểm tra cả nguyên liệu cần quay lại bãi cũ để kiếm. Ưu tiên một chuỗi dùng được ở cấp 1 trước khi phân bổ toàn bộ.
4. **Kiểm tra thao tác lúc đang treo.** Thử dùng bình, mặc đồ và chế tạo sau khi có thêm trận thắng. Làm mới thông tin túi khi thay đổi. Khi bán hàng loạt, luôn cho người chơi xem lại danh sách và số tiền nếu có đồ mới.
5. **Nối khiêu chiến boss và nguồn đồ bộ.** Cần thao tác trong game, kiểm tra cấp, dùng chỉ số nhân vật thật, tính thời gian trận và trả thưởng thường đúng một lần. Giữ riêng thưởng đầu ngày. Kiểm tra trường hợp túi đầy, hai tab, gửi lại yêu cầu, thay ngày và đang treo cùng lúc. Chốt nguồn cho những bộ chưa kiếm được.
6. **Đưa bố cục đã thử vào game thật.** Nối từng cửa sổ với dữ liệu của tài khoản, ưu tiên bãi đầu. Thử tải lại, chuyển bãi, dừng và treo lại trên điện thoại và máy tính trước khi nhân rộng hình ảnh. Phối hợp đầu mối Thành tựu riêng.
7. **Cân bằng ở bước 10.** Chốt tốc độ lên cảnh giới, thời gian đầy túi, nguồn Linh Thạch, giá cửa hàng và thời gian nâng bộ trang bị. Đo cả khi bán đồ, bật tinh anh và đánh lại boss. Thử tải nhân vật cũ sau khi cập nhật dữ liệu game.

## Đối chiếu từng bước

| Bước | Phần đã có | Phần còn thiếu hoặc cần xác nhận |
| --- | --- | --- |
| 01 · Bản đồ | [32 bãi và một thôn](../src/idle_maps.rs), 32 cảnh giới, 127 cấp. Chọn bãi, mở theo cấp thực đạt. | Chưa xem trước danh sách quái và thưởng dự kiến từng bãi ở màn hình chọn. |
| 02 · Chiến đấu | Quái thường, tinh anh, [bảng rơi](../src/idle_maps/drops.rs), logic boss và thưởng đầu ngày. Túi đã có thao tác nhận thưởng chờ. | [Hàm khiêu chiến](../src/idle_maps.rs#L153) chưa được gọi từ luồng người chơi. Chưa có nút, đường dẫn và khâu trao thưởng thường khi đánh boss trong game. Cần đánh giá đầy máu đầu trận. |
| 03 · Túi và ví | [100 ô, xếp chồng, khóa, bán, ví và phần thưởng tràn túi](../src/idle_inventory.rs). | Kiểm tra lại trải nghiệm khi vừa treo vừa thao tác trên túi cũ. |
| 04 · Treo máy | [Cùng cách tính trận](../src/idle_inventory/farming.rs), giới hạn vắng mặt 24 giờ, hiệu suất 100%, hồi sinh sau 10 giây, chống cộng trùng. | Thử phiên dài qua mất mạng trên bản đã triển khai. Túi có thể đầy sớm hơn 24 giờ. |
| 05 · Đột phá | [Kiểm tra EXP và đan](../src/idle_inventory/cultivation.rs), giữ EXP dư, mở bãi và kiểm thử 31 lần đột phá với đan được cấp trong bài thử. | Thiếu nguồn `idle:breakthrough-pill`. Đây là quyết định hoãn công thức, không phải lỗi tính EXP. |
| 06 · Trang bị | [10 ô chính, 15 bộ](../src/idle_combat.rs), [ghép đá, cường hóa](../src/idle_inventory/equipment.rs). | Chỉ 7 bộ có nguồn trong shop từ cấp 91. Chưa có nguồn 8 bộ khác, cần rà bậc 11–12. |
| 07 · Chế tạo | [538 công thức](../src/idle_crafting.rs), gia công tự động, dùng bình và trừ Tinh Hoạt Lực. | Chưa có nguồn nguyên liệu ban đầu. Rà thêm các thành phẩm chưa có công dụng và thời gian mở 17 công thức sự kiện. |
| 08 · Cửa hàng và Thành tựu | [Kỳ Trân Các](../src/idle_inventory/shop.rs) có 311 món, giao dịch và lịch sử. Wiki tra cứu riêng. | Giá đang thử. Trang Thành tựu của ứng dụng có sẵn, chưa thấy tích hợp sự kiện game idle. |
| 09 · Giao diện | Sáu trang chức năng trong [Idle](../resources/js/pages/Idle). Có [bản thử bố cục](idle-ui/index.html) và hình mẫu bãi đầu. | `/tu-tien` mở túi đồ. Bản thử lặp Hổ Vàng chưa điều khiển phiên thật. Chưa đủ hình từng bãi, từng quái. |

## Kết quả đối chiếu

### Tài khoản mới

[Kiểm thử xuyên suốt](../tests/idle_farming.rs) tạo người dùng mới trên PostgreSQL kiểm thử. Không cấp thêm tiền, EXP, trang bị hoặc đan. Mô phỏng 32 trận thường ở Ngọa Hổ Lĩnh. Theo nhịp hiện tại, 32 × 7 + 31 × 2 = 286 giây. Nhân vật có 32 EXP, 64 Linh Thạch. Mua vũ khí giá 40, còn 24 Linh Thạch, mặc thành công và lực chiến tăng. Đột phá bị từ chối vì thiếu đan, không mất tài nguyên. Bài thử này kiểm tra máy chủ, chưa bao gồm thao tác trình duyệt trên database ứng dụng.

### Nguồn vật phẩm

Đối chiếu mã đầu vào và đầu ra của [công thức](../database/content/progression/idle-crafting.v1.json) với [shop](../database/content/progression/idle-shop.v1.json), đồ khởi tạo, [cách rơi đồ](../src/idle_maps/drops.rs) và [trang bị](../database/content/progression/idle-equipment.v1.json). Tính cả trường hợp giả định mở toàn bộ cấp và không thiếu tiền hay Tinh Hoạt Lực.

- Có 261 mã đầu vào khác nhau. 132 mã không phải đầu ra của công thức nào. Quái đang rơi trang bị và Huyền Tinh. Shop bán trang bị và bình. Không có công thức nào khởi động được với các nguồn này, kể cả 56 công thức mở từ cấp 1.
- Ví dụ, một thỏi đồng yêu cầu một Đồng khoáng thạch cấp 1. Dùng bình có thể tăng điểm gia công nhưng chưa kiếm được quặng.
- Trang bị rơi, kể cả thưởng boss đầu ngày, lấy từ món rời phẩm chất 3–5, bậc tối đa 10. Công thức hiện không tạo đồ bộ. Tám bộ chưa thấy nguồn là Tiêu Dao, Võ Lâm Liên Đấu, Tranh đoạt lãnh thổ, Thủy Hoàng, Bá Vương, Trấn Thiên, Truyền Kỳ và Thần Ma.

### Tiền và túi đồ

Với cấp 1, không trang bị, không tinh anh, ở Ngọa Hổ Lĩnh, tối đa 400 trận thường trong một giờ. Tiền từ quái là 800 Linh Thạch. Tỷ lệ rơi 10% cho kỳ vọng 40 món. Tính giá bán từng mã đầu tiên trong nhóm rơi, lấy trung bình đều theo 10 ô và 3 phẩm chất, rồi nhân 70% giá gốc. Bình quân bán được khoảng 306,8 Linh Thạch/món, tức khoảng **12.272 Linh Thạch/giờ nếu bán hết**. Đây là kỳ vọng theo danh mục, không phải khoản thu tự động.

Nếu giữ hết đồ, bình khởi tạo và đá cấp 1 chiếm 2 ô, còn 98 ô. Thời gian đầy túi ước tính **2 giờ 27 phút**. Cần đo lại khi thay bảng rơi hoặc thêm nguyên liệu. Chưa thay tỷ lệ bán, bật tự bán hay điều chỉnh giới hạn túi.

### Túi đồ trong phiên treo

[Đã tái hiện](../tests/idle_farming.rs#L86) bằng cách mở túi, chờ đúng lúc thắng trận đầu rồi dùng một bình với phiên bản túi vừa mở. [Máy chủ cập nhật thưởng](../src/idle_inventory/farming.rs) trước khi [kiểm tra phiên bản túi](../src/idle_inventory.rs). Yêu cầu trả HTTP 409. Tải lại rồi gửi yêu cầu mới hai lần vẫn chỉ trừ một bình, cộng 500 điểm và giữ đúng 1 EXP. [Giao diện túi](../resources/js/pages/Idle/Inventory.tsx) hiện yêu cầu người chơi tự tải lại. Cần kiểm tra tương tự ở trang bị và chế tạo vì dùng chung phiên bản.

### Phạm vi xác minh

- **63/63 bài Rust** của thư viện và 10 bộ kiểm thử idle, gồm 2 bài mới về tài khoản trống và xung đột túi. **38/38 bài frontend** là kết quả của cả ứng dụng.
- Kiểm tra kiểu, build client/SSR, kiểm tra riêng giao diện idle và Clippy cho thư viện cùng bài thử treo máy đều đạt.
- `yarn check` toàn dự án còn báo sai định dạng ở `public/item-icons/manifest.json`, `public/skill-icons/manifest.json` và `resources/js/lib/learning/request.ts`. Không sửa các tệp này trong đợt rà soát.
- Chưa chạy migration trên database ứng dụng, chưa kiểm thử xuyên suốt trên trình duyệt với tài khoản thật. Không đổi logic game, giá, bảng rơi hoặc quyết định hoãn công thức đan.

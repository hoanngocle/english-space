# Kế hoạch Wiki Vật Phẩm

**Mục tiêu** — Có một mục Vật phẩm trong Wiki English Space để duyệt toàn bộ bộ vật phẩm được đưa vào, xem thông tin khi rê chuột và chọn đồ ở đợt sau.

**Kiến trúc** — Script nhập dữ liệu xuất catalog JSON và manifest ảnh. JSON lưu được nhiều bản ghi và nhiều bộ chỉ số dưới cùng một thẻ vật phẩm. Laravel đọc catalog và phục vụ từng trang qua Inertia. React hiển thị lưới vật phẩm và bảng thông tin.

**Nền tảng** — Laravel for Rust 0.3.0, Inertia, React, TypeScript và Yarn 4.19.0. Dùng `AppLayout`, breadcrumb và phong cách Wiki hiện tại. Xem [quy trình UI và assets](../../phases/01-ui-and-assets.md).

## 1. Chốt bộ nguồn và định dạng nhập

- [ ] **Xác định bộ nguồn.** Dùng bảng Client, bảng GameServer và file Lua trong repo `KiemTheAI` để đối chiếu mã, cấp và các chỉ số thực tế của vật phẩm. Giữ repo nguồn ở chế độ đọc. Ảnh và nội dung do dự án tự tạo hoặc từ bộ nguồn riêng do bạn cung cấp được dùng để dựng mục Wiki. Phần sao chép nguyên kho hình của game Kiếm Thế gốc nằm ngoài phạm vi khả thi.
- [ ] **Kiểm kê toàn bộ bộ nguồn đã chọn.** Đối chiếu bảng Client, GameServer và các định nghĩa Lua liên quan bằng mã vật phẩm của nguồn. Lấy cả ảnh và số liệu, gồm tên, mã, nhóm, mô tả, cấp yêu cầu, thuộc tính, giá trị, đơn vị và điều kiện áp dụng nếu có. Giữ tất cả vật phẩm trong bộ nguồn, kể cả vật phẩm nhiệm vụ, nguyên liệu và bản ghi chưa nối được ảnh. Ghi riêng ảnh chưa ghép được và các dòng lỗi để đối chiếu khi chọn đồ sau.
- [ ] **Chốt cấu trúc catalog.** Mỗi mục có ID, tên hiển thị, ảnh, nhóm và danh sách bản ghi nguồn. Mỗi bản ghi nguồn giữ mã, file nguồn, số dòng hoặc khóa bảng Lua và các giá trị tìm được. Nếu Client, GameServer và Lua có giá trị khác nhau, đối chiếu theo cách game nạp dữ liệu. Giữ nguồn của từng giá trị và ghi riêng các trường hợp chưa xác định được giá trị hiệu lực. Kiểm tra cách đọc tiếng Việt trên mẫu trước khi nhập toàn bộ. Mô tả được hiển thị như văn bản.

## 2. Tạo catalog và gộp trùng

- [ ] Tạo `scripts/import-wiki-items.mjs` để đọc bộ nguồn đã chọn, tạo `database/content/wiki/items.json` và xuất ảnh web kèm manifest vào `public/wiki/items/`. Manifest ghi đường dẫn nguồn, ảnh đầu ra và dấu vân tay nội dung. Nếu nguồn do dự án tự tạo gồm sprite, chuẩn bị bản xem web có nền trong suốt và giữ các frame nếu chúng thuộc ảnh vật phẩm.
- [ ] **Nhập số liệu từ Lua của Kiếm Thế.** Script nhập đọc các giá trị và bảng tĩnh tại repo nguồn, ghép với mã vật phẩm rồi xuất JSON cùng số liệu từ bảng Client và GameServer. Catalog lưu giá trị, đơn vị, điều kiện áp dụng và vị trí tham chiếu trong Lua. Wiki chỉ cần JSON để hiển thị. Nếu số liệu chỉ có sau khi chạy công thức hoặc phụ thuộc trạng thái game, dùng bản xuất số liệu từ môi trường nguồn và ghi kèm cấp hoặc điều kiện tính. Trường hợp chưa có bản xuất thì ghi rõ trường nào chưa xác định.
- [ ] Gộp thành một thẻ Wiki khi **tên và ảnh đều trùng**. So tên sau khi chuẩn hóa Unicode NFC và bỏ khoảng trắng ở hai đầu. So ảnh bằng SHA-256 của nội dung ảnh đã giải mã, gồm kích thước và pixel, cùng thứ tự frame đối với ảnh động. Cùng tên mà khác ảnh hoặc cùng ảnh mà khác tên thì giữ thành các thẻ riêng. Hai thẻ có thể dùng chung một file ảnh. Các dòng thiếu ảnh được giữ riêng vì chưa đủ căn cứ gộp.
- [ ] Khi các bản ghi cùng tên và ảnh có mã, cấp hoặc chỉ số khác nhau, lưu chúng dưới cùng thẻ và hiển thị từng bộ thông tin trong bảng chi tiết. Giữ ánh xạ từ mã nguồn tới thẻ để có thể chọn chính xác sau này.
- [ ] Kiểm thử importer bằng dữ liệu mẫu tự tạo. Bao phủ ảnh cùng nội dung ở hai file, hai chiều chỉ trùng một tiêu chí, ảnh thiếu, văn bản tiếng Việt và chỉ số khác nhau sau khi gộp. Kiểm tra vật phẩm có chỉ số chỉ xuất hiện trong Lua, chỉ số trùng nguồn với giá trị khác nhau và công thức chưa có bản xuất. Chạy nhập hai lần với cùng dữ liệu và so đầu ra. Xuất số dòng đọc được, số thẻ, số dòng đã gộp và số lỗi còn lại.

## 3. Thêm mục Vật phẩm vào Wiki

- [ ] Thêm `GET /wiki/vat-pham` trong cùng nhóm xác thực với `/wiki` ở `src/routes/web.rs`. Tạo handler `src/http/handlers/wiki_items.rs` và đăng ký trong `src/http/handlers/mod.rs`. Handler trả dữ liệu trang hiện tại và tổng số mục. Dùng tài liệu Laravel for Rust đã cài để xác nhận cách đọc query phân trang và render Inertia trước khi triển khai.
- [ ] Thêm điều hướng **Cảnh giới** và **Vật phẩm** vào `resources/js/pages/Wiki/Index.tsx` và trang mới `resources/js/pages/Wiki/Items.tsx`. Mục Vật phẩm hiển thị ảnh và tên theo lưới, mặc định sắp theo tên và phân trang 60 mục để duyệt toàn bộ catalog. Dùng ảnh kích thước phù hợp và lazy loading. Việc lọc theo loại hay chọn đồ để đưa vào app để ở đợt sau.
- [ ] Rê chuột vào thẻ để hiện bảng thông tin cạnh thẻ. Bảng hiển thị tên, ảnh, mô tả, nhóm, cấp, mã và chỉ số có trong nguồn. Bảng vẫn mở khi con trỏ đi từ thẻ sang bảng, tự né mép màn hình và có thể đóng bằng `Esc`. Focus bàn phím cũng mở thông tin. Trên màn hình cảm ứng, chạm thẻ để mở modal có nút đóng.

## 4. Kiểm tra và bàn giao

- [ ] Đối chiếu tổng số bản ghi nguồn với thẻ, bản ghi đã gộp và danh sách lỗi. Kiểm tra mẫu vật phẩm thiếu ảnh, trùng tên khác ảnh và thẻ có nhiều bộ chỉ số. Kiểm tra URL của các ảnh thực tế và phân trang đến mục cuối.
- [ ] Kiểm tra route Wiki sau đăng nhập và khi chưa đăng nhập bằng feature test theo mẫu `tests/learning_ui.rs`. Kiểm tra desktop, mobile, bàn phím và con trỏ trong trình duyệt. Chạy `cargo test --test learning_ui`, `yarn types:check`, `yarn check` và `yarn build:ssr`.
- [ ] Bàn giao URL Wiki, tổng số mục, số bản ghi đã gộp và các trường hợp ảnh hoặc dữ liệu còn thiếu để bạn duyệt trước khi chọn đồ.

## Kết quả triển khai ngày 12/12/2026

- `/wiki/vat-pham` có 7.526 thẻ và 19.919 biến thể. Importer đọc 41.037 dòng ở 96 bảng định nghĩa Client và GameServer. Có 33.499 dòng quy về thẻ đã có và 12 dòng thiếu tên hoặc mã, được ghi kèm vị trí trong báo cáo. Ba bảng phần thưởng được ghép theo mã vật phẩm để hiển thị nguồn nhận.
- Wiki lưu icon danh sách và hình lớn ở hai trường riêng. Một cặp ảnh Chu Tước do dự án tạo áp dụng cho 11 cấp. Có 7.515 thẻ chưa có icon hoặc hình lớn trong bộ ảnh được nhập. Importer đối chiếu pixel cho ảnh đã nhập và dùng đường dẫn tài nguyên Client để nhận diện ảnh dùng chung khi chưa có file hiển thị. Các tài nguyên khác đường dẫn chỉ được gộp sau khi đối chiếu nội dung ảnh.
- Chỉ số bảng được giữ theo từng định nghĩa Client và GameServer, gồm cả khoảng giá trị tra từ `magicattrib.txt`. Wiki hiển thị các hiệu ứng Lua tĩnh ghép được theo lớp hoặc mã vật phẩm. Báo cáo lưu 1.360 biến thể có số liệu khác giữa các định nghĩa, 66 số liệu Lua cần tính lúc chạy và 36 dòng thưởng chưa ghép được mã. Những trường hợp này giữ vị trí tham chiếu để rà lại.
- Dữ liệu trong `database/content/wiki/items.json`, báo cáo trong [report.json](../../../database/content/wiki/report.json) và ảnh trong `public/wiki/items/`. Chạy lại với `node scripts/import-wiki-items.mjs <đường-dẫn-KiemTheAI> [media.json]`. Danh sách ảnh mặc định ở `scripts/wiki-item-media.json`. Hai lần nhập từ cùng bộ nguồn cho cùng hash của catalog, báo cáo và manifest.
- `cargo test --test learning_ui --test wiki_items` đạt 7 bài với PostgreSQL cục bộ tạm thời. `yarn test:frontend` đạt 20 bài. Typecheck, lint và build client + SSR đều đạt. Chrome đã hiển thị đúng ảnh, mã, bảng rê chuột, phím `Esc`, mở bằng phím Enter và modal trong khung 390/320 px với bundle sản xuất và dữ liệu kiểm thử từ catalog thật.
- Đã mở Wiki qua `english-space.test` sau đăng nhập, kiểm tra riêng icon 36 px, hình lớn 1.254 px và mã `18,1,1778,1` trong modal Chu Tước LV1. Trang cuối của ứng dụng hiển thị 26 thẻ.

## Cập nhật ngày 13/12/2026

Chạy `node scripts/import-wiki-items.mjs <đường-dẫn-KiemTheAI> --with-wiki` bằng Node 26 với bản KiemTheAI tin cậy. Cờ này chạy các module TypeScript của hai Wiki trong `Server/admin/lib` khi nhập dữ liệu. English Space chỉ cần JSON và ảnh khi chạy web. Bỏ cờ này sẽ tạo lại danh mục cơ bản, mất phần mô tả và cửa hàng. Biên dịch lại máy chủ sau khi đổi JSON vì Rust nhúng danh mục vào chương trình.

Danh mục dùng `public/item-icons/manifest.json` cùng ảnh bổ sung trong `scripts/wiki-item-media.json`. Giữ món có icon, gộp theo tên đã bỏ thẻ màu và pixel icon. Có 7.327 món, trong đó 4.997 món có mô tả hoặc ghi chú. Ghép 1.008 dòng bán hàng theo mã và dòng định nghĩa GameServer, giữ giá, tiền tệ và điều kiện theo từng biến thể.

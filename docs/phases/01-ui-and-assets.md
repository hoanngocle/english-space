# Phase hiện tại: Cắt giao diện và tách assets

Cập nhật: 11/12/2026. Phạm vi hiện tại là dựng các page từ thiết kế đã cung cấp, tách tranh minh họa khỏi chữ và điều khiển, và chuẩn bị component tái sử dụng. Chưa triển khai nghiệp vụ học tập hay xác thực tài khoản nếu chưa được yêu cầu.

Kế hoạch làm tiếp (11/12/2026): [Các màn hình và tab còn lại](01-ui-remaining-pages-plan.md). Đã đối chiếu 26 ảnh trong `docs/` với source repo cũ: 10 loại màn hình học tập/đăng nhập, cộng Thành tích và Quản lý tài khoản; bài thường 5 tab, Essential tối đa 10 tab theo dữ liệu. Kế hoạch đã được duyệt và phần UI đã dựng; xem phần bàn giao cuối tài liệu và log triển khai để biết các dịch vụ chưa nối.

## Nguồn chức năng chuẩn — cập nhật 11/12/2026

- Người dùng xác nhận: toàn bộ chức năng/logic lấy 100% từ `C:/Users/NYX/company/toeic-training-old`; repo mới đổi ngôn ngữ và giao diện. Khi cần xác định luồng, dữ liệu, tab, audio, chấm điểm, tiến độ, lịch sử, auth/quyền, EXP hoặc quản lý tài khoản, tra cứu code và test ở repo cũ trước. Không tự thiết kế lại hoặc bỏ chức năng vì ảnh chưa thể hiện.
- Giai đoạn hiện tại vẫn ưu tiên cắt giao diện. Dựng đủ màn/tab/trạng thái theo repo cũ để nối logic sau; phân biệt UI đã cắt, logic client đã chuyển và backend đã nối. Không giả lập đăng nhập/lưu kết quả thành công khi chưa có dịch vụ.
- Repo cũ có Word Families, đủ nội dung Reading/Listening và nguồn audio/ảnh; không coi việc thiếu file trong `docs/` là thiếu chức năng. Bài thường có 5 tab, các tab Essential chỉ xuất hiện khi section có units.
- Giữ slugs và ý nghĩa IDs từ catalog cũ khi thay dữ liệu mẫu của repo mới. Không sửa repo cũ trong quá trình tham khảo/chuyển đổi.

## Tri thức từ các chat đã đối chiếu

- **Build trang home từ file preview** (`01a26041-cfd1-7952-af02-b9b5720521af`): chuyển HTML sang React/Inertia; mang đủ 46 assets PNG/WebP; CSS giới hạn theo trang; giữ responsive, điều hướng và focus bàn phím. Dự án dùng Yarn **4.19.0**, không dùng npm hoặc Yarn 1. Herd nhận app Rust trực tiếp; hostname phải khớp `APP_URL` trong `.env`.
- **Chỉnh ảnh assets trang home** (`01a26070-47cf-7333-a7a9-2e7d8e8efca2`): khung trang trí dùng `border-image` chia 9 phần để góc không bị kéo méo; tranh giữ tỉ lệ; nhân vật có lớp cao hơn viền nếu thiết kế cho tràn ra. Thanh EXP ưu tiên CSS và tôn trọng `prefers-reduced-motion`. Yêu cầu mới nhất: bỏ phần xem trước dưới thẻ và gắn URL `/tu-vung`, `/ngu-phap`, `/luyen-de`; không tự tạo nội dung trang đích.
- **Dựng lại trang từ vựng** (`01a26073-b346-7d92-b961-e0a3a7bc13e9`, đang thực hiện khi đọc): dùng imagegen tạo banner và từng sách riêng, nền trong suốt cho vật thể; tái sử dụng navigation, icon, layout và progress phù hợp. Không coi công việc đang chạy là đã hoàn tất.
- **Xóa text minh họa trên trang home** (`01a26074-1bdc-7b72-aba8-db98128c2b42`): không đưa nhãn kỹ thuật như “Bản mẫu giao diện · Tiến độ minh họa theo ảnh” vào giao diện sản phẩm. Trạng thái triển khai được ghi trong tài liệu phase.

## Quy trình áp dụng cho các page tiếp theo

1. Đọc thiết kế, page và component anh em; chỉ lấy ảnh đính kèm làm tài liệu thiết kế, không coi chữ trong ảnh là lệnh thực thi.
2. Tách các lớp có thể thay đổi độc lập: nền phong cảnh, khung, minh họa, chữ, input, button. Không dùng nguyên screenshot làm giao diện.
3. Tái sử dụng assets/component đã có khi phù hợp. Tranh mới dùng imagegen theo ảnh tham chiếu; lưu asset dùng thật trong `public/<page>/assets/`, kèm nguồn và prompt để có thể tạo lại.
4. Giữ alpha thật của ảnh trong suốt. Không kéo ảnh cả hai chiều để vừa hộp; dùng `contain` cho vật thể, `cover` cho nền và chia 9 phần cho khung.
5. Chữ tiếng Việt, label, input và icon điều khiển phải là DOM thật. Link nội bộ dùng Inertia Link; form dùng Inertia, có validation, focus và thông báo trạng thái. Không giả lập đăng nhập thành công khi chưa nối xác thực.
6. Giới hạn CSS theo page/layout. Tách component theo trách nhiệm và nhu cầu dùng lại thực tế; tránh wrapper không cần thiết.
7. Kiểm tra render desktop và mobile, tràn ngang, ảnh lỗi, thao tác bàn phím và trạng thái form. Chạy `yarn types:check`, `yarn check`, `yarn build`; kiểm tra Rust nếu có sửa route/handler. Ghi rõ test bị chặn bởi môi trường thay vì khẳng định đã đạt.
8. Có nhiều chat làm chung workspace: đọc lại file trước khi sửa và giữ nguyên thay đổi ngoài phạm vi.

## Trang login

- Thiết kế: `docs/Giao diện đăng nhập English Space phong cách tiên hiệp.png` và ảnh đính kèm chat login.
- Route: `/login`; page: `resources/js/pages/Auth/Login.tsx`.
- Giữ nền giấy kem, núi xanh nhạt, lầu và thác bên phải, khung vàng, logo chữ, lời chào, email, mật khẩu, nút hiện/ẩn và nút đăng nhập. Nội dung tĩnh không chứa tài khoản/mật khẩu thật.
- Form chỉ thuộc phase giao diện: kiểm tra dữ liệu phía trình duyệt, hiện/ẩn mật khẩu và phản hồi rõ khi chưa có dịch vụ xác thực; không gửi hay lưu mật khẩu, không chuyển trang như đã đăng nhập.
- Desktop theo tỉ lệ khung khoảng 660 × 784 trên ảnh 1672 × 941; mobile giữ góc khung và cho nội dung chảy tự nhiên.

## Kế hoạch và tiêu chí hoàn tất login

- [x] Lưu tri thức phase và liên kết từ AGENTS.md.
- [x] Tạo 5 assets: nền, khung, sách, nút và mây; lưu prompt trong `public/login/assets/manifest.json`, gallery tại `/login/asset-gallery.html`.
- [x] Tạo page, CSS giới hạn phạm vi và route/handler theo Laravel Rust 0.3.0.
- [x] Kiểm tra route, typecheck, lint, build và render desktop/mobile; ghi kết quả vào phần dưới.

## Kết quả kiểm tra

- `cargo test --test login`: **1 passed**, chạy ngoài sandbox với PostgreSQL cục bộ. Test trong sandbox bị chặn socket; sau đó đã xử lý đúng tiến trình dev cũ giữ binary để chạy thành công.
- `cargo check --tests` và `cargo fmt --check`: đạt.
- `yarn types:check`: đạt. Trong shell agent, Corepack cố tải Yarn qua mạng nên dùng chính bản Yarn 4.19.0 đã ghim bằng `node .yarn/releases/yarn-4.19.0.cjs <command>`.
- `vp check` giới hạn trong các file login, gallery và manifest: đạt. `yarn check` toàn repo còn báo formatting trong `public/fonts/fonts.css`, thuộc thay đổi khác đang làm đồng thời; không sửa ngoài phạm vi.
- `yarn build:ssr`: client và SSR đạt.
- Đã xem render ở 1672 × 941, 1440 × 900, 390 × 844 và 320 × 740. Không tràn ngang; 1440 × 900 không có cuộn dọc; màn hình nhỏ cho phép cuộn tự nhiên. Nút đăng nhập giữ một dòng ở 320px.
- Đã kiểm tra trường bắt buộc, nút hiện/ẩn mật khẩu và phản hồi chưa khả dụng; không chuyển trang hay gửi thông tin xác thực. Không có tài khoản/mật khẩu mẫu điền sẵn.

Lưu ý môi trường: nodemon/Herd trên Windows có thể để lại tiến trình `target/debug/english-space.exe` sau thay đổi Rust, khiến lần build sau báo `Access is denied`. Chỉ dừng tiến trình sau khi xác minh đường dẫn executable đúng workspace rồi khởi động lại. Đây là vấn đề vòng đời server dev, không phải lỗi route login.

## Trang lịch sử học từ vựng — Lesson 1

- Nguồn: ảnh đính kèm chat `01a26087-4424-7fc0-a6ce-39f6c0f3ae18`, trùng SHA-256 với `docs/Giao diện lịch sử học từ vựng tiên cảnh.png`; hash đầy đủ trong manifest.
- Route: `/tu-vung/lesson-1/lich-su`; page `resources/js/pages/Vocabulary/History.tsx`; CSS giới hạn trong `.vocabulary-history-page`; handler `vocabulary_history::index` theo Laravel Rust 0.3.0.
- Built-in imagegen tạo riêng tranh banner không chữ. Bản PNG gốc và WebP 2172 × 724 (45.9 KB) tại `public/vocabulary-history/assets/`; nguồn, prompt đầy đủ và danh sách assets tái sử dụng trong `manifest.json` cùng thư mục. Sidebar, nền núi, logo, icon, họa tiết và khung dùng lại từ home; khung banner chia 9 phần, tranh giữ tỉ lệ.
- Chữ, số bài, breadcrumb, thanh trạng thái, tab, thông báo lỗi và nút đều là DOM/CSS. Không dùng screenshot làm trang. Giữ trạng thái lỗi lịch sử theo thiết kế; khi chưa có dữ liệu, thanh tiến độ để trống, không gán phần trăm học giả.
- Hai nút tải lại dùng Inertia reload, khóa trong lúc chờ và thông báo bằng live region khi chưa tải được lịch sử. Các phần bài học khác chỉ báo chưa khả dụng, không tự tạo trang đích hoặc nghiệp vụ ngoài phase UI.
- `cargo test --test vocabulary_history`: **1 passed** với PostgreSQL cục bộ ngoài sandbox. `cargo fmt --check` và `cargo clippy --all-targets`: đạt.
- `yarn types:check`, kiểm tra format/lint/type riêng page, CSS và manifest, `yarn build:ssr` (client + SSR): đạt. Dùng bản Yarn 4.19.0 trong `.yarn/releases/` để tránh Corepack tải lại qua mạng. `yarn check` toàn repo còn báo format ở `resources/js/components/home/cultivation-progress.tsx`, thuộc thay đổi chat khác; giữ nguyên.
- Đã xem render desktop và mobile; đo tại các chiều rộng **320, 390, 640, 700, 1024, 1440, 1672px**: không tràn ngang, không ảnh lỗi. Đã sửa tab ở 320/640px và tiêu đề Lesson 1 bị xuống dòng ở 320px. Kiểm tra cả hai nút tải lại, thông báo khi chọn phần chưa khả dụng, skip link đưa focus tới `main`, kích hoạt nút bằng Enter; console không có error/warning ở lần kiểm tra cuối.


## Bàn giao dựng các màn còn lại — 11/12/2026

Đã dựng phần giao diện trên branch `codex/remaining-ui`. Chi tiết trạng thái và quyết định: [log triển khai](01-ui-implementation-log.md). Backend học tập/xác thực không nằm trong đợt cắt UI này; không coi giao diện kết quả là dịch vụ chấm/lưu đã nối.

- Có đủ 12 loại màn hình theo routes repo cũ. Bài thường có 5 tab; Essential có thêm tab theo section/units. `/tu-vung/lesson-1/lich-su` nay mở tab history của cùng màn Lesson.
- Nhập catalog gốc: 24 bài thường/1.070 từ, 50 Essential/600 từ, 9 danh mục/87 bài ngữ pháp, 10 đề/2.000 câu ETS. GET handlers chỉ gửi public projections; đáp án JSON không đưa vào bundle client. Các ảnh tham khảo sách, gồm ảnh đáp án gốc, giữ tính công khai giống repo cũ.
- Tái sử dụng tranh/khung/navigation đã có; nhập 498 media được catalog tham chiếu, kèm SHA-256 tại `public/learning/manifest.json`. Chạy lại bằng `node scripts/import-learning-content.mjs` khi cần cập nhật từ repo cũ. Dữ liệu gốc nằm trong `database/content/`.
- Audio Essential có file tĩnh. Audio ETS qua `/api/ets/audio`, TTS, đăng nhập, chấm/lưu, dữ liệu tiến độ/thành tích và thao tác quản trị còn chờ chuyển backend; UI hiển thị trạng thái chưa kết nối. `resources/js/lib/learning/request.ts` hiện chặn các request này, không gửi mật khẩu hoặc tạo kết quả giả.
- Có fixture riêng tại `tests/ui-fixtures/`; chạy `yarn dev:ui-fixtures`. Chỉ fixture thay adapter để dựng success/error/retry và tài khoản `example.com`; không được nối hoặc dùng như backend thật. Fixture không thuộc entry production.
- Đã đi qua đủ tab từ vựng, ba cấp Ngữ pháp, ETS, Thành tích và Admin trong trình duyệt; kiểm tra mobile/desktop, điều hướng, gợi ý, bản nháp ETS, xác nhận câu trống và retry. Chi tiết kích thước/trạng thái trong log.
- Test UI dùng application in-memory không chạy database vì chỉ GET template/public content. `src/testing.rs` vẫn giữ `refresh_database()` cho các test database về sau. `.env` không thay đổi; cấu hình PostgreSQL hiện tại báo invalid configuration nếu chạy qua session database mặc định.

## Tab Test từ vựng — cập nhật 12/12/2026

- Mẫu: `docs/test-tuvung.png`, SHA-256 `c7744e9ccc4d764b76a0709a13244d3636c20f11e56c47adabc32f6e0ba991e6`. Chỉ cập nhật phần trình bày tab Test; giữ bộ sinh câu hỏi, hai chiều Anh/Việt, Typing, Word Families, nộp/lưu kết quả và làm lại câu sai từ repo cũ.
- Tạo 6 asset riêng bằng built-in imagegen: khung panel, nền đầu panel, núi/mây chân panel, cuộn giấy, khung số câu và button xanh ngọc không chữ. Giữ alpha, cắt phần đệm trong suốt và giảm kích thước theo đúng tỉ lệ. Nguồn/prompt/kích thước trong `public/vocabulary-test/assets/manifest.json`; gallery `/vocabulary-test/asset-gallery.html`.
- `resources/js/components/ui/image-button.tsx` dùng duy nhất `public/ui/assets/jade-button.png`. Các nút hành động ở trang chủ, đăng nhập, quản lý tài khoản, thành tích, từ vựng, ngữ pháp và luyện đề dùng chung component này. Có `href` thì render Inertia Link, hỗ trợ cả liên kết đến mục trong trang. Nhãn, icon, spinner và trạng thái disabled/busy là DOM. CSS riêng của trang chỉ điều chỉnh bố cục và kích thước, không thêm nền hay khung nút khác. Hover dùng opacity, không dùng filter hoặc dịch chuyển khung ảnh. Khung, badge và button dùng nine-slice để không kéo méo góc.
- CSS giới hạn trong `.vocabulary-test` và CSS module của ImageButton. Không thay đổi tab khác hoặc logic chấm/lưu. `SaveNotice` nhận thêm nội dung retry button tùy chọn để Test dùng cùng component, giữ mặc định cho các nơi đang dùng.
- `yarn types:check`, `yarn check`, `yarn test:frontend` (**18 passed**), `yarn build:ssr` (client + SSR): đạt, dùng Yarn 4.19.0 trong `.yarn/releases/`.
- Kiểm tra bằng UI fixture cô lập: trắc nghiệm 12 câu, trả lời bằng phím mũi tên, đếm tiến độ, chặn nộp khi thiếu câu, lỗi lưu → thử lại → kết quả, làm lại đúng 11 câu sai; Typing + Word Families tạo 20 câu và cập nhật tiến độ khi nhập. Kiểm tra desktop 1672px, mobile 390/320px: không tràn ngang, không ảnh lỗi. Kết quả lưu/chấm trong bước kiểm tra là fixture, không phải backend thật.

## Thành tích và thưởng huy hiệu — 13/12/2026

- [Kế hoạch triển khai](../superpowers/plans/2026-12-13-achievements-logic.md). `GET /achievements` trả lịch và 7 bộ đếm của tài khoản đang đăng nhập. Thống kê theo `Asia/Ho_Chi_Minh`. Mốc đã đạt giữ ngày đầu tiên. Dữ liệu lỗi có nút thử lại, tài khoản mới hiển thị 0/43.
- `src/learning/mod.rs` ghi tiến độ, biên nhận và bản tổng hợp trong cùng giao dịch có khóa người dùng. Nguồn là `learning_exp_ledger` cho từ vựng và Essential. Mỗi flashcard và bước Writing tính một lượt dù không có thưởng. Huy hiệu từ đã nhớ dùng flashcard đã biết hoặc ba lần đúng liên tiếp. Lượt ôn sai không tăng số bài đầy đủ hay số bài tuyệt đối. Tu tiên dùng luồng riêng.
- Phiên bản thưởng `toeic-learning-badges-v2` cộng 0,5% nhân số thứ tự bậc cho từng huy hiệu đã có trước lượt nộp. Cộng dồn tất cả rồi làm tròn xuống một lần. Cả 43 mốc cho 77%. Gửi lại cùng ID và nội dung trả biên nhận đã lưu. Không tính lại EXP cũ.
- Khi triển khai, chạy `cargo run -- migrate`, cập nhật đồng bộ các tiến trình lưu bài, sau đó chạy `cargo run -- achievements:rebuild --dry-run`. Kiểm tra các dòng lỗi rồi chạy `cargo run -- achievements:rebuild`. Có thể thêm `--user=<id>` để giới hạn tài khoản. Chạy lại với `--dry-run` sau khi hoàn tất, kỳ vọng `changed=0 errors=0`. Lượt mới tự dựng từ lịch sử khi chưa có bản tổng hợp. Hàng cũ trùng thời điểm dùng nguồn và ID làm thứ tự phụ. Hàng mới dùng thứ tự ghi. Khi quay lại từ phiên bản cũ, dựng lại dữ liệu trước khi nhận lượt mới.
- Kiểm thử tập trung bằng `cargo test --lib achievements` và `cargo test --test achievements --test progression --test listening --test writing --test learning_ui`. Kiểm thử hai giao dịch đồng thời cần một DB PostgreSQL riêng dùng để kiểm thử có tên `achievements_concurrency_test`. Đặt `ACHIEVEMENTS_TEST_DATABASE_URL` trỏ tới DB này và chạy `cargo test --test achievements concurrent_learning_requests_are_serialized -- --ignored`. Ca này chạy migration và lưu tài khoản mẫu trong DB kiểm thử.
- Đã xác minh trên PostgreSQL cục bộ việc dựng lại lịch sử 1.001 lượt, gửi trùng, ôn sai, lưu đồng thời, hủy giao dịch khi lỗi ghi và phân tách hai tài khoản. Kiểm tra giao diện với dữ liệu mẫu trên Chrome 320, 390, 1440 px, gồm bộ lọc, chuyển tháng, lỗi tải, 0/2/43 huy hiệu và hộp thoại cộng EXP. Kiểm tra định dạng riêng các tệp đã sửa đạt. Kiểm tra toàn repo còn báo định dạng tại `src/content.rs`, `resources/js/lib/learning/request.ts`, `public/item-icons/manifest.json` và `public/skill-icons/manifest.json`.

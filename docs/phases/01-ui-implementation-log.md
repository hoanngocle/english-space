# Tiến độ dựng giao diện

Plan: `docs/phases/01-ui-remaining-pages-plan.md`

- 11/12/2026: bắt đầu trên branch `codex/remaining-ui`. Giữ tài liệu và thay đổi hiện có; repo cũ chỉ đọc.
- Ruling: làm trong checkout hiện tại trên branch riêng vì workspace chứa kế hoạch chưa commit và là nơi xem app đang chạy; không chuyển worktree để tránh tách các assets/cấu hình đang dùng. Không commit tự động theo plan.
- Ruling: giữ nguyên hợp đồng frontend và các pure TS state từ repo cũ; phase này chỉ GET giao diện/public data. Không thêm endpoint lưu/chấm/auth giả. Khi dịch vụ chưa nối, các thao tác gửi yêu cầu phải báo chưa khả dụng rõ ràng.
- Pre-flight: Task 1 cung cấp catalog/public props và shell cho 2–5; giữ IDs/tab IDs của repo cũ. Task 3 cung cấp ExerciseUnit cho 4/6; Task 7 dùng ETS types/state riêng để không trộn nội dung Essential. Task 8 dùng account slot và progression types chung.

## Task status

| Task | UI / logic client | Backend |
|---|---|---|
| 1 — Catalog và khung bài | Đã dựng, public data/ID/slugs gốc; ordinary 5 tab, Essential tối đa 10 | GET render hoạt động |
| 2 — Flash Card/Writing/Test | Đã chuyển UI và state cũ, thêm UUID fallback cho HTTP; kết quả/retry kiểm tra bằng fixture | Chấm/lưu chưa nối |
| 3 — Context/Families/Review | Đã dựng theo nội dung/source, giữ điều kiện unit và Word Families option | Chấm/lịch sử chưa nối |
| 4 — Reading/Listening | Đã dựng đầy đủ Part theo catalog, audio Essential có file tĩnh | TTS và audio ETS API chưa nối |
| 5 — Lịch sử/tiến độ | Có loading/error/empty/ready/result theo source; trạng thái ready dùng fixture | Dữ liệu cá nhân chưa nối |
| 6 — Ngữ pháp | Đủ Index/Category/Lesson, lý thuyết/ví dụ/quiz | Chấm/lưu chưa nối |
| 7 — ETS | Đủ Index/Show/Practice, draft/timer/đánh dấu/xác nhận/retry/kết quả | Chấm/lưu/audio API chưa nối |
| 8 — Thành tích/account/Admin | Đã dựng, account menu theo role cả desktop/mobile; không gán Level/EXP giả | Auth/quyền và dữ liệu thật chưa nối |
| 9 — Kiểm tra | Đã review độc lập; sửa các lỗi quan trọng; xác minh tổng cuối đợt ở phần dưới | Parity end-to-end là đợt backend sau |


## Các quyết định trong lúc thực hiện

- Ruling: test chỉ GET template/public data dùng `tests/support::ui_app` không refresh database; không sửa `src/testing.rs` hoặc `.env` — database mặc định hiện không xác thực được — giới hạn: chưa có bằng chứng kiểm thử tích hợp database, việc đó thuộc đợt backend.
- Ruling: tái sử dụng tranh nền/khung/sách hiện có và media repo cũ — phù hợp cùng hệ thiết kế, không tạo lại tranh hoặc nội dung học — giới hạn: ảnh trang trí được dùng lại giữa các màn thay vì có bộ tranh mới riêng từng tab.
- Ruling: các API chưa chuyển bị chặn ở adapter frontend, có thông báo unavailable; Admin GET chỉ là template không có danh sách/credentials thật — đáp ứng UI-first và không giả lập thành công — giới hạn: cần auth/authorization và endpoint Rust trước khi dùng dữ liệu thật.

## Review độc lập và sửa lỗi

Reviewer `ui_final_review` đã kiểm tra read-only toàn working tree và repo nguồn; xác nhận 12 loại màn hình, 5 catalog và 498 media khớp hash nguồn, không có lỗi Critical.

- Fixed: UUID trên HTTP Herd không có `crypto.randomUUID` — helper fallback dùng `getRandomValues`, test `attempt IDs work on HTTP hosts without crypto.randomUUID` đỏ rồi xanh.
- Fixed: nộp ETS khi biết dịch vụ chưa nối không được đóng băng draft — `prepareSubmission` và `restoreViewerDraft`, 2 test hồi quy đỏ rồi xanh; browser xác nhận câu trả lời vẫn sửa được sau thông báo unavailable. Draft thật khi đã gửi vẫn giữ payload idempotent; guest preview cũ được phục hồi riêng.
- Fixed: lượt xem ETS hết giờ có xác nhận để bắt đầu lượt mới; draft key dùng account ID khi có, thay vì tất cả dùng chung guest key.
- Fixed: Home nhận nullable progression, số lượng Home/ETS tính từ catalog; bỏ wiring panel hành trình không còn đường mở. Test HTTP `home_uses_catalog_totals_without_inventing_personal_progress` đỏ do thiếu props rồi xanh.
- Fixed: thư viện mặc định hiện đủ 74 bài như nguồn, có public completion prop cho trạng thái đã học xong; Flash Card phân biệt dữ liệu chưa tải với số 0.
- Fixed: menu tài khoản mobile dùng cùng component theo role; fixture admin hiện link quản trị/logout và form reset mà không đổi credentials thật.
- Fixed: audio ETS chưa có transport hiển thị unavailable, không tải endpoint chưa chuyển; có thông báo/retry khi file audio hợp lệ gặp lỗi.
- Fixed khi xem trực quan: tiêu đề nhóm dài, flourish ở 320px và khoảng trống đầu màn trên mobile; trạng thái chưa tải của Admin/Thành tích không dùng số 0 như dữ liệu thật.

## Kiểm tra bằng trình duyệt

- Đo 11 route đại diện ở 320/390/768/1440px (44 lượt) và 10 panel từ vựng ở 4 độ rộng (40 lượt); đã sửa lỗi thư viện ở 320px. Thư viện sau sửa đo lại 320/390/768/1024/1440/1672px: không tràn ngang, không ảnh hỏng. Home 320px đã phát hiện/sửa flourish bên phải trong pass cuối.
- Đã mở đủ 10 tab Essential; bài thường chỉ 5 tab. Danh sách từ/Families có nội dung và ví dụ; Reading/Listening có các Part theo source. Console không có error/warning trong lượt kiểm tra panel cuối trước khi cập nhật app.
- Đi qua Ngữ pháp → category → bài → Luyện tập, hiển thị toàn nội dung source và 10 ví dụ của bài Tổng quan.
- ETS Part 5: chọn đáp án, reload giữ 1/30 câu; nộp còn câu trống có dialog; tái hiện lỗi khóa khi offline và xác nhận sau sửa vẫn chọn được. Fixture expiry cho mở lại lượt mới sau xác nhận; fixture lỗi lưu → retry → kết quả/chữa bài `1 / 30`.
- Fixture Test từ vựng: chọn đủ 12 câu → lỗi lưu mẫu → Thử lưu lại → kết quả/chữa bài và nút ôn 11 câu sai. Đây là kiểm tra UI, không phải kiểm tra dịch vụ chấm thật.
- Fixture Admin trên mobile: 3 tài khoản `example.com`, menu admin/logout theo role, form đặt lại mật khẩu mở/đóng; không nhập hoặc đổi mật khẩu thật. Fixture library có `Đã học xong`, 83% và 10/12; Home fixture có Level 12, Home thật chưa nối hiển thị Level —/chưa có dữ liệu.
- Preview dùng process-only `SESSION_DRIVER=file`, cache memory ở localhost:8088; fixture localhost:8090. Không sửa .env. `public/hot` được tạm chuyển để kiểm tra assets production; khôi phục khi kết thúc.

## Những điểm nhỏ giữ lại sau review

- Minor (deferred): nhãn BTVN có dấu `)` cuối do cách cắt sourceTitle; không ảnh hưởng ID, bộ lọc hoặc dữ liệu.
- Minor (deferred): props navigation bài từ vựng còn mang searchText toàn catalog; có thể thu gọn còn slug/title/count để giảm payload.
- Minor (deferred): ETS block projection hiện copy nguyên block. Dữ liệu gốc đang chỉ có field hợp lệ (reviewer đã kiểm tra); nên đổi sang allowlist trước khi mở rộng schema/import nguồn khác. Câu hỏi/đáp án và transcript ETS vẫn được lọc đúng.

## Xác minh tự động

- `cargo test`: 13 tests passed, gồm 3 catalog/public projections, 5 luồng GET mới và 5 test GET/API có sẵn. Không thực hiện kiểm thử database persistence.
- `cargo clippy --all-targets`: đạt.
- `yarn test:frontend`: 18 passed, gồm các test state/practice/draft/completion chuyển từ repo cũ và hồi quy UUID/offline submission.
- Typecheck, lint/format, client build và SSR build: đạt ở lượt trước kiểm tra cuối. Kết quả cuối sau mọi sửa đổi được ghi tiếp bên dưới.

## Chốt bàn giao

- Lượt cuối sau mọi thay đổi code: `cargo fmt --check`, `cargo test` (13 passed), `cargo clippy --all-targets`, `yarn check`, `yarn test:frontend` (18 passed), `yarn build:ssr` và `git diff --check` đều đạt. Log kiểm tra nằm trong `storage/ui-*.log`.
- `yarn check` xác nhận 119 file đúng format và 88 file không có warning, lỗi lint hoặc type. Build client và SSR hoàn tất.
- Đã kiểm tra các độ rộng màn hình nêu trên; chưa xác minh được zoom trình duyệt 200% vì lệnh phím zoom không làm thay đổi tỷ lệ trong phiên automation. Không tính đây là một kiểm tra đã đạt.
- Preview thật: `http://127.0.0.1:8088/tu-vung`, dùng Rust server và Vite ở cổng 5173. Đã kiểm tra HTTP 200 và trang hiển thị 74/74 bài sau khi Codex khởi động lại. Giữ hai process preview chạy để xem; không sửa `.env`.
- Đã khôi phục `public/hot` về `http://localhost:5173`, xóa bản backup tạm và dừng server fixture cổng 8090. Fixture chỉ dùng để kiểm tra các trạng thái chưa có backend.
- Bàn giao UI ban đầu giữ thay đổi chưa commit trên `codex/remaining-ui`; theo yêu cầu tiếp theo của người dùng, đóng gói commit và push branch này lên origin. Repo `toeic-training-old` chỉ được đọc. Việc tiếp theo là chuyển auth/quyền, chấm/lưu, lịch sử/tiến độ và transport audio/TTS theo logic repo cũ; cần kiểm tra database và parity end-to-end ở đợt đó.

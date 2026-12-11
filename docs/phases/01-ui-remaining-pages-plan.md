# Kế hoạch hoàn thiện giao diện — đối chiếu toeic-training-old

Ngày lập/cập nhật: 11/12/2026. Trạng thái: đã được duyệt và triển khai phần UI; xem [log bàn giao](01-ui-implementation-log.md) để phân biệt UI, logic client và backend chưa nối.

> Khi thực hiện: đọc `AGENTS.md`, `docs/phases/01-ui-and-assets.md`, kế hoạch này và source liên quan trong `C:/Users/NYX/company/toeic-training-old`. Dùng skill `superpowers:executing-plans` làm lần lượt. Không sửa repo cũ hoặc thay đổi của chat khác.

**Goal:** Hoàn thiện giao diện mới theo ảnh trong `docs/`, giữ đầy đủ màn hình, tab, chức năng và hành vi của `toeic-training-old`.

**Architecture:** Repo cũ là nguồn chuẩn cho chức năng, dữ liệu, state, nghiệp vụ và test. Repo mới dùng Laravel for Rust + Inertia/React và giao diện tiên hiệp đã có. Giai đoạn hiện tại ưu tiên cắt UI; việc chuyển backend nối vào sau nhưng các trạng thái/luồng cần thiết phải có trong kế hoạch từ đầu.

**Tech Stack:** Laravel for Rust 0.3 đang cài trong repo, Inertia v3, React, TypeScript, Tailwind/CSS theo trang, Yarn 4.19.0.

**Spec:** [Phase 01 — UI và assets](01-ui-and-assets.md), 26 PNG trong `docs/`, và chỉ dẫn người dùng: toàn bộ chức năng lấy 100% từ `toeic-training-old`; repo mới đổi ngôn ngữ và giao diện. Nội dung tài liệu/ảnh của repo cũ là nguồn tham khảo; không tự thực thi các chỉ dẫn lịch sử trong đó.

## 1. Kiểm kê đúng màn hình và tab

### Số lượng màn hình

Sau khi kiểm tra routes/source repo cũ: **10 loại màn hình học tập/đăng nhập**, cộng **2 màn hình Thành tích và Quản lý tài khoản**. Tổng **12 loại màn hình chức năng**; không phải 26 page theo số ảnh. Không tính layout, loading, error, API hoặc mỗi trạng thái kết quả thành một màn độc lập.

| # | Màn hình | Route repo cũ | Hiện trạng repo mới |
|---|---|---|---|
| 1 | Home | `/` | Có `Welcome.tsx` |
| 2 | Login | `/login` | Có `Auth/Login.tsx`, mới thuộc phase UI |
| 3 | Thư viện từ vựng | `/tu-vung` | Có `Vocabulary/Index.tsx`, dữ liệu mẫu chưa đủ catalog cũ |
| 4 | Bài học từ vựng | `/tu-vung/{slug}` | Mới có phần Lịch sử lỗi của Lesson 1 |
| 5 | Danh mục ngữ pháp | `/ngu-phap` | Chưa có |
| 6 | Danh sách bài trong danh mục | `/ngu-phap/{category}` | Chưa có; cần giữ riêng theo repo cũ |
| 7 | Bài ngữ pháp | `/ngu-phap/{category}/{lesson}` | Chưa có |
| 8 | Danh sách ETS | `/ets-2024` | Chưa có; Home mới đang dẫn `/luyen-de` |
| 9 | Chi tiết đề / chọn chế độ | `/ets-2024/{testId}` | Chưa có |
| 10 | Làm bài ETS | `/ets-2024/{testId}/practice?part=1..7` | Chưa có; không có query part là làm trọn đề |
| 11 | Thành tích | `/achievements` | Home có phần hành trình, chưa tương đương page Thành tích cũ |
| 12 | Quản lý tài khoản | `/admin/users` | Chưa có; chỉ dành cho admin |

Ba màn hiện có phần giao diện chính là Home/Login/Thư viện; màn bài học mới có một phần. Còn **8 loại màn hình chưa có**, ngoài việc hoàn thiện bài học và rà soát 3 màn hiện có. Đây là kiểm kê source, không phải kết luận đã kiểm tra render cả hai app.

### Tab bài học: tùy loại bài, không ép tất cả thành 10 tab

Source: `components/vocabulary/practice/workspace.tsx` của repo cũ.

- Bài thường: `list` (Danh sách từ), `flashcard`, `writing`, `test`, `history`: **5 tab**.
- Essential Word: thêm `context`, `families`, `reading`, `listening`, `review` **khi section có units**: tối đa **10 tab**.
- Reading/Listening có các unit/Part lấy từ section thực tế, không tạo page cấp cao cho mỗi Part.
- Tab/Part đang chọn được ghi nhớ theo bài bằng cơ chế của `use-remembered-tab.ts`; giữ fallback khi storage không dùng được và dừng audio khi chuyển tab.
- Word Families là bảng tham khảo: từ loại, từ, phiên âm, nghĩa, phát âm, ví dụ/dịch, tìm kiếm. Không có bài tập hoặc điểm riêng. Writing/Test có tùy chọn thêm từ Word Families khi dữ liệu hỗ trợ.
- Ngữ pháp có hai chế độ Lý thuyết & ví dụ / Luyện tập; số bài tập và empty state lấy theo source.
- ETS có state chuẩn bị, làm bài, nộp/xác nhận, lỗi/retry, kết quả/chữa bài và làm lại; các state nằm trong workspace, không tính thêm page.

### Dữ liệu đã kiểm kê trực tiếp

Đọc JSON/source hiện tại ngày 11/12/2026: **24 bài thường / 1.070 từ; 50 bài Essential / 600 từ; 9 danh mục ngữ pháp / 87 bài; 10 đề ETS / 2.000 câu**. Số lượng UI phải tính từ catalog được chuyển sang, không hardcode theo screenshot.

Có **200 units Essential có `audioSrc`**, ví dụ `/audio/600TOEIC/01 Contracts.mp3`, và có transcript. Repo cũ có `public/audio/600TOEIC`, ảnh nguồn Essential và hình ETS. Không coi việc `docs/` chỉ chứa PNG là thiếu nội dung/audio. Kiểm kê tính tồn tại và mapping từng file khi chuyển assets; không khẳng định đã kiểm tra phát mọi file.

## 2. Bản đồ toàn bộ ảnh tham chiếu

Tên bên dưới là tên file PNG trong `docs/`; số thứ tự phục vụ đối chiếu, không phải thứ tự triển khai.

| # | File | Nơi sử dụng / quyết định |
|---|---|---|
| 01 | `Ảnh ChatGPT 13_21_49 9 thg 12, 2026-3.png` | Test: danh sách nhiều câu, có nút nộp; cùng tab Test |
| 02 | `Bảng Ngữ Pháp TOEIC Tối Giản-1.png` | Danh mục ngữ pháp, bản tối giản; tham khảo cấu trúc thẻ |
| 03 | `Giao diện kiểm tra từ vựng tiếng Việt-2.png` | Test từng câu, biến thể ít trang trí |
| 04 | `Giao diện kiểm tra từ vựng xanh ngọc-5.png` | Test từng câu và lựa chọn Trắc nghiệm/Tự luận |
| 05 | `Giao diện lịch sử học từ vựng tiên cảnh.png` | Khung bài học + Lịch sử lỗi; đã có bản triển khai |
| 06 | `Giao diện luyện đề TOEIC ETS 2024.png` | Danh sách đề ETS |
| 07 | `Giao diện luyện đọc tiếng Anh phong cách thanh lịch-3.png` | Reading Part 7 dạng hẹp: đoạn văn, câu hỏi, trước/sau |
| 08 | `Giao diện luyện đọc TOEIC thanh lịch-2.png` | Reading Part 6: đoạn văn và phiếu trả lời; tham khảo hai cột |
| 09 | `Giao diện ôn tập từ vựng TOEIC tối giản.png` | Word Review: câu đơn + nhóm câu theo đoạn |
| 10 | `Giao diện Reading TOEIC thân thiện-1.png` | Reading Part 7: đoạn văn + nhóm câu hỏi |
| 11 | `Giao diện TOEIC Listening xanh kem.png` | Listening Part 1, audio, ảnh, đáp án, script, lịch sử |
| 12 | `Giao diện trắc nghiệm từ vựng xanh kem-1.png` | Test từng câu, tham khảo trang trí; luồng chính theo code cũ |
| 13 | `Không gian từ vựng xanh ngọc.png` | Danh sách từ, tìm kiếm, sắp xếp, phát âm/gợi ý |
| 14 | `Lịch sử học tập từ vựng-7.png` | Lịch sử tổng quan: thống kê, lọc, tìm, nhóm theo ngày |
| 15 | `Lịch sử ôn tập từ vựng-6.png` | Lịch sử chi tiết một từ + lối tắt sang Flash Card/Writing/Test |
| 16 | `login.png` | Login hiện có; dùng đúng file đang tồn tại khi đối chiếu |
| 17 | `Luyện viết nghĩa tiếng Việt.png` | Writing: hướng dịch, input, nút kiểm tra, bộ đếm |
| 18 | `Phiếu từ vựng Words in Context.png` | Words in Context và thanh đủ 10 tab |
| 19 | `Thẻ ghi nhớ giữa mây núi.png` | Flash Card: gợi ý, phát âm, trước/sau, đã biết/chưa biết |
| 20 | `TOEIC ETS 2024_ Luyện từng Part.png` | Chi tiết đề: trọn đề và Part 1–7 |
| 21 | `Tổng quan Listening Part 2 TOEIC.png` | Bài ngữ pháp: Lý thuyết & ví dụ / Luyện tập |
| 22 | `Trang Ngữ Pháp TOEIC xanh sage tối giản-2.png` | Danh mục ngữ pháp, bản chính đề xuất có tranh header |
| 23 | `Trang trắc nghiệm từ vựng phong cảnh sơn thủy-4.png` | Test nhiều câu, bản trang trí của cùng cấu trúc với 01 |
| 24 | `tu-vung01.png` | Thư viện từ vựng hiện có |
| 25 | `Ứng dụng Reading TOEIC Farm Fresh-4.png` | Reading Part 6, bản chính đề xuất có minh họa Farm Fresh |
| 26 | `واجهة مراجعة المفردات بطابع شرقي verdant-8.png` | Test: tham khảo bước chọn Trắc nghiệm/Typing; số câu theo code cũ |

`toeic600_book_icons_06_14.zip` là nguồn assets, không phải màn hình thứ 27. Khi cần sách mới, kiểm kê nội dung zip và manifest đang có trước khi tạo lại ảnh.

## 3. Nguồn chuẩn để tra cứu khi triển khai

Mọi đường dẫn trong bảng là tương đối với `C:/Users/NYX/company/toeic-training-old`.

| Phần | UI / luồng | Dữ liệu, logic và test |
|---|---|---|
| Thư viện, bài học | `components/vocabulary/vocabulary-library.tsx`, `lesson-detail.tsx`, `practice/workspace.tsx` | `components/vocabulary/catalog.ts`, `data/vocabulary/lessons.json`, `examples.json`, `tests/lesson-loading.test.ts`, `lesson-completion.test.ts` |
| Flash Card / Writing / Test / Lịch sử | `components/vocabulary/practice/{flash-cards,writing,test-mode,history,shared,use-record}.tsx` (use-record là `.ts`) | `lib/learning/{practice,grading,completion,types}.ts`, `tests/practice.test.ts`, `review.test.ts`, `word-families-practice.test.ts` |
| Essential | `components/vocabulary/essential/{section,context-passage,word-families,pages,original-audio,speech}.tsx`, `exercise-state.ts`, `timer.ts` | `lib/essential/{catalog,types,public,grading}.ts`, `data/essential/book.json`, `word-families.json`, `tests/essential*.test.ts`, `reading.test.ts`, `listening.test.ts`, `context-review.test.ts` |
| Ngữ pháp | `app/(learning)/ngu-phap/**/page.tsx`, `components/grammar/{theory,lesson-workspace}.tsx` | `lib/grammar/{catalog,types}.ts`, `data/grammar/book.json`, `tests/grammar.test.ts` |
| ETS | `app/(learning)/ets-2024/**/page.tsx`, `components/ets/{workspace,history}.tsx`, `draft.ts` | `lib/ets/{catalog,types,public,grading,audio}.ts`, `data/ets-2024/tests.json`, `app/api/ets/**`, `tests/ets*.test.ts`, `components/ets/draft.test.ts` |
| Phát âm / audio | `components/vocabulary/pronounce-button.tsx`, `essential/original-audio.tsx`, `essential/speech.tsx` | `app/api/tts/route.ts`, `scripts/tts.py`, `lib/ets/audio.ts`, `public/audio`, `tests/tts.test.mjs` |
| Thành tích / EXP | `components/achievements/achievements.tsx`, `components/progression/*` | `lib/achievements/*`, `lib/progression/*`, `tests/achievements.test.ts`, `achievement-collection.test.ts`, `progression*.test.ts` |
| Tài khoản | `app/login/login-form.tsx`, `components/auth/account-menu.tsx`, `components/admin/user-manager.tsx` | `lib/accounts/*`, `lib/auth*.ts`, `app/api/auth/**`, `app/api/admin/users/**`, `tests/auth*.test.ts`, `accounts.test.ts` |

Các test cũ là tiêu chí hành vi để chuyển đổi, không phải bằng chứng repo mới đã đạt. Đọc code đang dùng và test trước các tài liệu thiết kế cũ nếu chúng khác nhau. Không sao chép `.env`, khóa dịch vụ, database cá nhân hay `.venv` sang repo mới.

## 4. Quyết định triển khai

**Cách chọn:** một layout bài học chung và panel theo chức năng cũ; dùng ảnh mới cho cách trình bày. Tách page theo từng PNG sẽ nhân đôi khung, còn chỉ dựa vào ảnh sẽ bỏ sót category Ngữ pháp, workspace ETS, Thành tích và Admin. Đây là kế hoạch UI dựa trên các luồng sẵn có, không thiết kế lại sản phẩm.

- Giữ slugs cũ `lesson-1`… và `essential-01`…; không đổi thành ID mẫu `contracts` hay `part-1-lesson-1` của thư viện mới. Đối chiếu rồi thay catalog mẫu bằng catalog thật. URL lịch sử mới đã có vẫn được giữ làm alias mở tab history đúng bài.
- Giữ cấu trúc route ngữ pháp có category/lesson. ETS giữ ID số như source; `/luyen-de` của UI mới là alias tới `/ets-2024` và các trang con tương ứng khi cần. Không tự đổi ID thành `test-01`.
- Giữ các tab ID cũ (`list`, `flashcard`, `context`, `families`, `review`…), state/event và hành vi ghi nhớ. Không tự đổi toàn bộ tab sang query URL như một chức năng mới. Tab history qua URL cũ là adapter tương thích của repo mới.
- Test hiện tại trong repo cũ hiển thị **danh sách nhiều câu**, nộp sau khi trả lời đủ; có Multiple choice/Typing, thêm Word Families, kết quả, câu sai, retry và tạo đề mới. Ưu tiên ảnh 26 + 01/23 cho luồng chính; 03/04/12 cung cấp phong cách thẻ câu hỏi, không được dùng để xóa luồng nhiều câu hoặc đổi quy tắc nộp.
- Không thêm chọn số câu chỉ vì ảnh có dropdown: code cũ hiện lấy số câu theo `makeQuestions` và catalog. Tra cứu đúng hàm trước khi dựng điều khiển.
- Reading/Listening/Word Review dùng nội dung/units đầy đủ trong repo cũ, không để tab trống chỉ vì thiếu ảnh riêng. Word Families dùng bố cục dòng từ cùng hệ thiết kế mới, giữ toàn bộ trường và thao tác hiện có.
- ETS giữ riêng màn làm bài và toàn bộ state: bản nháp theo tài khoản/đề/Part, điều hướng nhóm câu, đánh dấu, đồng hồ, xác nhận câu trống, tự nộp khi hết giờ, lỗi lưu/nộp lại, kết quả và transcript sau nộp. UI có đủ chỗ cho các state này dù chưa chuyển backend ở bước cắt giao diện.
- Thành tích/Admin thiếu PNG: lấy cấu trúc và chức năng từ UI cũ, áp dụng nền, font, màu, card và layout mới. Thiếu ảnh mới không phải lý do bỏ chức năng.
- Các phần đã có ở Home/Login cũng cần đối chiếu account menu, đăng xuất, quyền admin, EXP/reward và điều hướng; không coi chỉ giống screenshot là đạt parity.

## 5. Ranh giới giai đoạn và quy ước

- **Giai đoạn này làm UI trước:** dựng đủ màn, tab, field, control, state và chuyển trạng thái theo luồng cũ. Có thể dùng fixture được chiếu từ dữ liệu thật để kiểm tra UI khi backend chưa chuyển xong; không báo lưu/chấm/đăng nhập thành công giả.
- **Đích của migration giữ 100% chức năng:** chấm điểm, lưu tiến độ/lịch sử, reward/EXP, auth, quyền, audio/TTS và bản nháp lấy từ code cũ, không loại khỏi phạm vi sản phẩm vì ảnh không mô tả. Backend Rust được triển khai trong đợt nối logic riêng sau UI, vẫn theo cùng source/test.
- Logic frontend thuần TypeScript có thể tái sử dụng nếu không phụ thuộc Next. Chuyển `next/link`, `next/navigation`, dynamic loading sang Inertia/React tương đương; không sao chép server-only Node/Supabase code vào bundle client.
- Các hợp đồng dữ liệu lấy từ `Lesson`, `LearningState`, `PublicBookSection`, `PublicBookUnit`, `ExerciseRequest`, `ExerciseResult`, `PublicEtsTest`, `EtsResult`, `Draft` trong repo cũ. Giữ ý nghĩa trường/ID; quyết định vị trí module ở repo mới khi thực hiện task, không tự thiết kế payload mới.
- Giữ phân tách dữ liệu công khai và đáp án như `lib/essential/public.ts`, `lib/ets/public.ts`; không import raw JSON chứa đáp án vào page client chỉ để dựng UI. Fixture kết quả dùng trong kiểm tra state riêng.
- Tái sử dụng `AppLayout`, assets, font, `ProgressBar`, `OrnamentHeading` hiện có. CSS theo phạm vi tính năng; không tự đổi hệ thống style toàn app.
- Tranh mới dùng imagegen theo ảnh tham chiếu; lưu `public/<feature>/assets/` kèm manifest nguồn/prompt. Ảnh nội dung sách/ETS/audio lấy đúng repo cũ; ảnh trang trí mới không được thay thế hình phục vụ giải câu hỏi.
- Chữ, input, bảng và điều khiển là DOM/SVG thật; khung chia 9 phần; ảnh giữ alpha/tỉ lệ. Không dùng nguyên screenshot làm trang.
- Giữ audio gốc, synthetic speech và TTS đúng vai trò đang dùng; kiểm tra code hiện tại và mapping thay vì chỉ tin ghi chú README cũ. Dừng audio khi đổi tab/bài, không tự phát.
- Sidebar/mobile nav cần hỗ trợ vocabulary/grammar/ets/achievements; account menu chỉ hiện thao tác theo quyền. Gallery assets không nằm trong điều hướng sản phẩm.
- Không sửa repo cũ, không tự commit/reset hoặc làm mất thay đổi chat khác. Chỉ đánh dấu task xong khi đã kiểm tra phần được giao.

## 6. Bản đồ file đích

| Phần | File đích dự kiến trong english-space | Trách nhiệm |
|---|---|---|
| Layout | `resources/js/components/layout/app-layout.tsx`, `components/home/home-navigation.tsx` | Active nav, account slot, mobile nav |
| Bài từ vựng | `resources/js/pages/Vocabulary/Lesson.tsx`; `components/vocabulary/lesson-layout.tsx`, `lesson-tabs.tsx` | Shell chung, chọn tab có điều kiện, remembered state |
| Các tab | `resources/js/components/vocabulary/practice/` và `components/vocabulary/essential/` | Tổ chức theo domain gần repo cũ; mỗi component phụ trách một tab/khối rõ ràng |
| Hợp đồng/dữ liệu frontend | `resources/js/features/learning/`, `features/essential/`, `features/ets/` | Types, state frontend thuần và public projections; chỉ tạo các module thực sự cần |
| Ngữ pháp | `resources/js/pages/Grammar/{Index,Category,Lesson}.tsx`; `components/grammar/` | Ba loại màn và hai chế độ bài học |
| ETS | `resources/js/pages/Exams/{Index,Show,Practice}.tsx`; `components/exams/` | Danh sách, chi tiết, workspace/kết quả/lịch sử |
| Thành tích / Admin | `resources/js/pages/Achievements/Index.tsx`, `Admin/Users.tsx`; component tính năng tương ứng | Giữ cấu trúc chức năng cũ trong style mới |
| CSS | `resources/css/vocabulary-lesson.css`, `grammar.css`, `exams.css`, `achievements.css`, `admin-users.css` | Scope theo màn; kế thừa CSS hiện có có chọn lọc |
| Rust GET UI | `src/routes/web.rs`, `src/http/handlers/mod.rs` và handler resource tương ứng | Render Inertia, metadata, public props, 404; đọc framework docs đúng phiên bản trước khi viết |
| Kiểm tra mới | `tests/vocabulary_lessons.rs`, `grammar.rs`, `exams.rs`, `achievements.rs`, `admin_users.rs`; cập nhật test cũ khi đổi component | HTTP/Inertia cho route mới; test logic khi port ở đợt sau dựa test cũ |

Bảng này là phân chia trách nhiệm, không bắt buộc dựng trước toàn bộ thư mục. Giữ tên type/domain cũ khi có thể; không tạo service/repository hoặc một exercise engine mới thay cho logic đã có.

## 7. Thứ tự triển khai

### Task 1 — Catalog thật, khung bài học và Danh sách từ

**Nguồn:** catalog, lesson-detail, workspace, use-remembered-tab; `lib/learning/completion.ts`. **Đích:** Vocabulary/Lesson, lesson-layout, lesson-tabs, module dữ liệu/public props, lesson-card, routes/handler và test từ vựng.

**Produces:** bài thường 5 tab, Essential tối đa 10 tab theo units; slugs/word IDs đúng nguồn; History cũ dùng chung shell.

- [x] Đối chiếu/copy có chọn lọc catalog 24 + 50 bài và projection công khai; map lại thẻ thư viện, bỏ ID mẫu không khớp nguồn. Đếm bài/từ từ catalog, giữ bộ lọc và tìm kiếm.
- [x] Viết HTTP test route bài thường/Essential/ID lạ và URL lịch sử cũ; chạy trước khi thêm GET handlers.
- [x] Tách shell hiện có của History; triển khai tab có điều kiện, remembered state, keyboard và dừng audio theo workspace cũ.
- [x] Dựng Danh sách từ theo ảnh 13: từ, phiên âm, nghĩa, số thứ tự, tìm kiếm/order, ví dụ/dịch và phát âm. Độ nhớ/progress có đầy đủ ready/loading/error state theo source.
- [x] Kiểm tra hai loại bài, trước/sau bài theo đúng source, history alias, refresh, storage bị chặn, mobile 5/10 tab; chạy checks cuối task.

### Task 2 — Flash Card, Writing, Test và các state kết quả

**Nguồn:** `practice/{flash-cards,writing,test-mode,shared,use-record}`, `lib/learning/practice.ts`, `grading.ts`, test practice/review/Word Families. **Đích:** practice components, state/types cần thiết, CSS và assets.

**Consumes:** shell/catalog Task 1. **Produces:** đủ controls/state cho ba tab, giữ hợp đồng record/result cũ để nối Rust sau.

- [x] Flash Card theo 19: lật thẻ/Space, gợi ý, phát âm, trước/sau, trộn/đánh giá và trạng thái saving/error/retry như code cũ.
- [x] Writing theo 17: hướng dịch, tùy chọn Word Families, input/check, đúng/sai, tiếp theo, kết thúc và luyện lại câu sai theo source.
- [x] Test theo 26 + 01/23: Multiple choice/Typing, Word Families, danh sách câu, bộ đếm và nộp đủ câu. Không tự thêm chọn số câu hoặc thay thành luồng một câu bắt buộc.
- [x] Dựng kết quả/chữa bài, câu sai/retry, tạo đề mới, đổi loại, save pending/failure/retry và reward notice/popup theo source. Dữ liệu state để review không phát sinh lịch sử/điểm thật.
- [x] Kiểm tra bỏ trống, double click, câu cuối, tiếng Việt, đổi kiểu, lỗi lưu; fixture riêng cho mỗi state, không phát minh quy tắc chấm.

### Task 3 — Words in Context, Word Families và Word Review

**Nguồn:** `essential/{section,context-passage,word-families,exercise-state}`, public unit types/catalog và data/essential. **Đích:** essential components, CSS, public props.

**Consumes:** shell/catalog và state types. **Produces:** ba tab đủ nội dung/controls theo repo cũ, không phải panel chờ thiết kế.

- [x] Words in Context theo 18: word bank, ô điền inline, thứ tự Tab, đếm đã trả lời, nộp/kết quả/dịch/giải thích/retry theo dữ liệu hiện có.
- [x] Word Families: dựng danh sách theo component cũ với phong cách ảnh 13; tìm kiếm, từ loại, IPA, nghĩa, pronunciation, ví dụ/dịch. Không thêm quiz/điểm riêng.
- [x] Word Review theo 09: nhóm câu đơn và theo đoạn, giữ unit/group IDs và liên kết nhóm bài như catalog cũ.
- [x] Dựng đủ loading/ready/saving/error/result/history/retry theo reducer/section cũ; không nhập raw answer JSON vào client.
- [x] Kiểm tra input dài, radio độc lập, chuyển unit, kết quả và câu sai, mobile/zoom; đánh dấu thiếu nguồn chỉ khi thực sự thiếu trong repo cũ.

### Task 4 — Reading, Listening và audio

**Nguồn:** essential section, pages, original-audio, speech, timer, exercise-state; data/essential, public/audio/600TOEIC và nguồn ảnh; test reading/listening/public projection.

**Consumes:** unit types và UI câu hỏi Task 3. **Produces:** Reading/Listening đủ Part thực tế, không bỏ Part vì thiếu PNG mới.

- [x] Reading Part 5/6/7 lấy cấu trúc từ units cũ; Part 6 dùng 25/08, Part 7 dùng 10/07 cho style; Part 5 dùng cấu trúc source và cùng hệ thiết kế mới.
- [x] Listening Part 1–4 từ source: audio đúng bài, tốc độ, ảnh riêng, câu hỏi/đáp án, transcript, script và lịch sử theo điều kiện cũ. Không nhân bản Part 1 sang các Part khác.
- [x] Kiểm kê audio/ảnh và copy có chọn lọc kèm manifest; giữ phân biệt original audio/synthetic speech/TTS, hành vi stop và retry khi file lỗi.
- [x] Dựng các state trước nộp/sau nộp/retry và timer theo source; không mở lời giải/transcript chữa bài sớm hơn luồng cũ cho phép.
- [x] Kiểm tra dài/ngắn, nhóm câu, Part remembered, chuyển tab dừng audio, missing file, mobile hai cột thành một và keyboard.

### Task 5 — Lịch sử và tiến độ trong bài học

**Nguồn:** `practice/history.tsx`, `use-record.ts`, learning types/completion; history trong essential section. **Đích:** History panel, progress UI, CSS/tests liên quan.

**Consumes:** record/result states của Task 2–4. **Produces:** lịch sử/tiến độ có đủ cấu trúc thật, loading/error/empty/ready; history route cũ vẫn hoạt động.

- [x] Dùng code cũ xác định dữ liệu/thao tác thực: lượt Writing/Test, điểm/thời gian, Word Families flag, progress theo từ, refresh và lỗi.
- [x] Đối chiếu 05/14/15 để áp style. Bộ lọc, nhóm ngày hay chi tiết trong ảnh chỉ triển khai nếu có chức năng tương ứng trong source; không thêm nghiệp vụ chỉ vì có trong ảnh.
- [x] Dựng UI success/empty/error bằng dữ liệu kiểm tra riêng; khi dịch vụ chưa nối, không hiển thị số mẫu như lịch sử của tài khoản đang dùng.
- [x] Kiểm tra refresh/khóa nút/focus/live region, retry và cập nhật summary sau save khi backend được nối; ghi rõ phần nào đang là UI state, phần nào đã end-to-end.

### Task 6 — Ba màn Ngữ pháp

**Nguồn:** ba cấp routes ngu-phap, grammar catalog/types/data, theory/lesson-workspace, ExerciseUnit và test grammar. **Đích:** Grammar/Index, Category, Lesson; CSS/GET handlers/tests.

**Consumes:** shell và các khối câu hỏi/ExerciseUnit đã chuyển. **Produces:** danh mục → danh sách bài → bài học, không thay danh sách bài bằng accordion tự thiết kế.

- [x] Viết/chạy HTTP tests ba cấp route và 404; giữ category/lesson slugs cũ và helper tương đương `grammarLessonHref`.
- [x] Index theo 22/02, đếm 9 danh mục/87 bài từ data; Category lấy cấu trúc màn cũ, áp card/font/style mới.
- [x] Lesson theo 21: lesson navigation, theory blocks/bảng/ví dụ, trước/sau bài; không bỏ nội dung lý thuyết vì screenshot chỉ chụp phần đầu.
- [x] Luyện tập giữ chọn unit, số câu, nộp/kết quả/retry/lịch sử và empty state của bài chỉ có lý thuyết.
- [x] Kiểm tra bảng dài, mobile lesson nav, danh mục cuối, bài không có quiz và sidebar active.

### Task 7 — Ba màn ETS và toàn bộ state workspace

**Nguồn:** ETS routes, workspace/history/draft, lib/ets, tests ETS/draft và catalog 10 đề. **Đích:** Exams/Index, Show, Practice; draft/state/types, CSS/GET handlers/tests.

**Consumes:** AppLayout và khối text/image/table/audio cần thiết; không ép dùng nội dung Essential làm ETS. **Produces:** danh sách → chọn chế độ → làm bài/Part → kết quả theo luồng cũ.

- [x] Viết/chạy test routes và query part hợp lệ/lạ theo hành vi cũ; giữ ID số và alias `/luyen-de`, không làm hỏng `/ets-2024`.
- [x] Index theo 06, Show theo 20; có lịch sử đề như component cũ, dữ liệu/đếm từ catalog.
- [x] Practice giữ sẵn sàng/bắt đầu, nhóm câu/ngữ cảnh, phiếu số câu, đánh dấu, audio, thời gian và lưu/khôi phục draft theo tài khoản/đề/Part.
- [x] Dựng modal xác nhận câu trống, khóa khi đang nộp/hết giờ, pending/retry và trạng thái tự nộp; giữ khác biệt ETS được nộp thiếu với Test từ vựng phải đủ câu.
- [x] Dựng kết quả, lựa chọn/đáp án, transcript theo quyền xem sau nộp, thời gian, làm lại và back về đề/lịch sử. Không tự quy đổi điểm TOEIC 990.
- [x] Kiểm tra state UI bằng fixture; khi nối backend phải chạy parity tests cho deadline/draft/submit idempotency, không viết lại quy tắc từ trí nhớ.

### Task 8 — Thành tích, tài khoản và Admin

**Nguồn:** achievements page/component, progression card/reward, account-menu, login-form, admin user-manager và tests liên quan. **Đích:** Achievements/Index, Admin/Users, account UI và cập nhật Home/Login/navigation.

**Consumes:** AppLayout/account props; hợp đồng dữ liệu cũ. **Produces:** hai màn còn thiếu và các thao tác tài khoản được giữ trong thiết kế mới.

- [x] Thành tích: lịch hoạt động/chuyển tháng, thống kê, bộ sưu tập/huy hiệu/bộ lọc và EXP theo source; áp style mới dù chưa có PNG riêng.
- [x] Account menu: tên/vai trò, đăng xuất, link quản lý chỉ cho admin; đối chiếu login validation/loading/error và điều hướng với code cũ.
- [x] Admin: danh sách/phân trang, tạo tài khoản, khóa/mở, đặt lại mật khẩu và phản hồi busy/error/success theo user-manager; dựng đủ form/state, không thao tác tài khoản thật ở bước cắt UI.
- [x] Viết GET/Inertia tests các màn, ghi rõ quyền/auth chưa nối hoặc đã nối. Khi port auth sau phải giữ guard/admin policy theo test cũ, không dùng việc ẩn nút làm phân quyền.
- [x] Rà lại Home: số liệu lấy catalog, account/progression/reward states và link Thành tích đi đúng màn, không xem panel hành trình hiện tại là thay thế toàn bộ achievements.

### Task 9 — Xác minh xuyên suốt và bàn giao

- [ ] Rà 26 ảnh: mỗi file có màn/tab/state hoặc là biến thể được ghi rõ; đồng thời rà đủ 12 loại màn hình từ routes cũ, không giới hạn phạm vi theo số PNG.
- [ ] Đi qua cả bài thường và Essential, tất cả tab/Part có data; ba cấp Ngữ pháp; ba màn ETS; Thành tích; Login/account; Admin theo quyền.
- [ ] Kiểm tra 320, 390, 768, 1024, 1440 và 1672px, zoom 200%, nội dung dài, tab nhiều, ảnh/audio lỗi, keyboard/focus, reduced motion và console.
- [ ] Chạy các checks phù hợp bên dưới; cập nhật phase theo ba trạng thái riêng: UI đã cắt, logic client đã chuyển, backend/end-to-end đã nối. Không dùng chữ hoàn tất chức năng khi chỉ render được fixture.
- [ ] Đợt nối Rust tiếp theo: lập mapping từng API/logic/test cũ sang handler/model/service mới theo framework docs. Giữ toàn bộ chức năng, không thu gọn thành bản demo hoặc phát minh lại nghiệp vụ.

## 8. Xác minh

Mỗi task giao diện: typecheck, lint/format, build và render/interaction đúng phần vừa thêm. Dùng bản Yarn 4.19.0 đã ghim khi Corepack cố tải qua mạng:

```powershell
node .yarn/releases/yarn-4.19.0.cjs types:check
node .yarn/releases/yarn-4.19.0.cjs check
node .yarn/releases/yarn-4.19.0.cjs build
```

Khi đổi Rust: HTTP feature tests đúng resource, `cargo fmt --check`, `cargo clippy --all-targets`. Nếu đổi History sang component Lesson chung, cập nhật `tests/vocabulary_history.rs` và vẫn kiểm tra URL cũ. Cuối đợt kiểm tra hồi quy Home/Login/Thư viện và build SSR nếu đang dùng.

Khi chuyển logic thuần TypeScript hoặc backend, dùng test cases cũ làm tiêu chí parity: ID/slug/data coverage; ordinary vs Essential; Word Families option; chấm/retry; ETS câu trống/deadline/draft; auth và quyền. Không thêm test chỉ để lặp lại markup của thay đổi CSS nhỏ. Không mặc định kéo nguyên test runner Next vào repo mới.

Ghi rõ lệnh đạt/thất bại/bị chặn và phần UI đã xem. Lỗi PostgreSQL/socket hoặc binary dev bị giữ xử lý theo ghi chú phase; không tự dừng process chưa xác minh đường dẫn.

## 9. Điểm cần chú ý khi review

1. **Không bỏ màn vì thiếu PNG:** Category Ngữ pháp, ETS Practice, Thành tích, Admin đều có source làm chuẩn.
2. **Không áp 10 tab cho mọi bài:** điều kiện section/units của repo cũ quyết định.
3. **Không bịa hoặc thay catalog:** repo mới đang có mẫu ít bài và IDs khác nguồn; cần thay/map đúng trước khi nối luồng.
4. **Không đổi quy tắc theo hình:** Test từ vựng yêu cầu đủ câu, ETS cho nộp thiếu có xác nhận; số câu theo logic cũ; Word Families không có quiz riêng.
5. **Không nhầm UI với chức năng đã nối:** các state thành công có thể cần fixture để review, nhưng lưu/chấm/auth/reward thật phải dựa backend và parity tests khi chuyển xong.

Thứ tự khuyến nghị: **Từ vựng trọn màn (Task 1–5) → Ngữ pháp (6) → ETS (7) → Thành tích/account/Admin (8) → kiểm tra tổng (9)**. Sau đó nối logic/backend theo nguồn cũ; có thể chuyển logic client sẵn có ngay trong task UI nếu cần giữ đúng tương tác và không mở rộng phạm vi.

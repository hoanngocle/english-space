# Kế hoạch triển khai logic Thành tựu

> Dành cho người triển khai bằng agent — Dùng `superpowers:executing-plans` khi triển khai tuần tự hoặc `superpowers:subagent-driven-development` khi chia việc theo tác vụ. Đánh dấu từng ô sau khi kiểm chứng.

**Mục tiêu** — Người học xem được lịch, chuỗi ngày, tiến độ 43 huy hiệu và số EXP cộng thêm từ hoạt động đã lưu của chính mình. Huy hiệu mới có hiệu lực từ lượt tiếp theo.

**Kiến trúc đề xuất** — Rust tính thành tựu từ hai nguồn trong `learning_exp_ledger`. Lưu một bản tổng hợp cho mỗi người dùng, cập nhật trong giao dịch lưu bài hiện có. Cùng một hàm xử lý từng lượt mới và dựng lại lịch sử. React nhận dữ liệu tổng hợp qua Inertia.

**Nền tảng** — Laravel for Rust 0.3.0, PostgreSQL, Inertia v3, React, TypeScript, Yarn 4.19.0.

**Đặc tả đối chiếu** — [Quy ước dự án](../../phases/01-ui-and-assets.md) và repo cùng cấp `../toeic-training-old` tại commit `4597288`. Đọc `lib/achievements/{collection,summary,bonus}.ts`, `lib/supabase/{achievement-data,learning}.ts`, `docs/progression.md` và `tests/{achievements,achievement-collection,badge-exp}.test.ts`. Giữ repo cũ ở chế độ đọc.

**Tiến độ ngày 13/12/2026** — Đã triển khai và kiểm chứng trên máy cục bộ. [Ghi chú kiểm thử và triển khai](../../phases/01-ui-and-assets.md#thành-tích-và-thưởng-huy-hiệu--13122026). Các ô đã đánh dấu ghi nhận phần mã và kiểm thử. Các lệnh commit dự kiến được hoãn vì nhánh có sẵn thay đổi chưa commit mà phần học tập phụ thuộc vào. Chưa triển khai lên máy chủ.

## Ràng buộc chung

- `GET /achievements` đang trả `today` và `progression`, thiếu `data`. Trang hiện coi đây là lỗi tải. `src/learning/mod.rs::save` đã khóa hàng người dùng và xử lý gửi lại nhưng đang ghi EXP gốc. Tận dụng cả hai điểm này.
- Chỉ tính các lượt đã lưu thành công qua `POST /api/learning` và `POST /api/essential`. Bỏ qua Tu tiên, lượt xem trang, Ngữ pháp và ETS chưa có nguồn lưu tương ứng. Không cộng thêm từ `vocabulary_sessions` vì trùng dữ liệu và thiếu flashcard, từng bước Writing.
- Giữ cách chấm điểm, EXP gốc, cấp độ, cảnh giới và 43 mốc hiện hành. Giữ 19 WebP đang dùng và 24 huy hiệu SVG còn lại. Các ảnh dự phòng không tạo mốc.
- Dùng giờ máy chủ `laravel::now()`, quy ngày theo `Asia/Ho_Chi_Minh`, truyền ngày dạng `YYYY-MM-DD`. Huy hiệu được giữ vĩnh viễn với ngày đạt sớm nhất.
- Đọc tài liệu cài sẵn qua `node .agents/skills/writing-laravel-rust-apps/scripts/docs-path.mjs`, nhất là `queries.md`, `schema.md`, `migrations.md`, `inertia.md`, `console.md` và `testing.md`. Dùng migration tiến tới, giữ nguyên các migration đã chạy.

## Quy tắc tính 43 huy hiệu

| Nhóm | Mốc | Cách đếm |
| --- | --- | --- |
| Lượt học `sessions` | 1, 10, 50, 100, 250, 500, 1000 | Mỗi bản ghi hợp lệ một lượt, kể cả câu sai, flashcard, từng câu Writing, ôn sai có ID mới và lượt 0 EXP. |
| Học phần `lessons` | 1, 3, 5, 10, 25, 50 | Đếm slug khác nhau. Các unit bắt đầu bằng `essential-NN` dùng chung học phần đó. Unit khác giữ nguyên mã. |
| Chuỗi `streak` | 3, 7, 14, 30, 60, 100 | Dùng chuỗi dài nhất. Chuỗi hiện tại còn hiệu lực nếu ngày cuối là hôm nay hoặc hôm qua. |
| Từ đã nhớ `words` | 10, 50, 100, 250, 500, 600 | Mỗi cặp học phần và wordId chỉ tính một lần. Flashcard biết từ hoặc ba lần đúng liên tiếp từ kết quả từ vựng. Sai đặt lại chuỗi đúng, không thu hồi từ từng đạt. |
| Bài hoàn thành `tests` | 1, 5, 10, 25, 50, 100 | Mỗi lần nộp Test đủ bài hoặc bài Essential đầy đủ. Loại lượt ôn sai. |
| Điểm tuyệt đối `perfect` | 1, 3, 5, 10, 25, 50 | Bài đầy đủ có `score == total > 0`, mỗi khóa `vocab:<lesson>` hoặc `exercise:<unit>` một lần. |
| Tổng ngày `days` | 7, 30, 60, 100, 180, 365 | Đếm các ngày Việt Nam khác nhau có hoạt động. |

**Điểm cần phân biệt** — Writing hiện đánh dấu đã học trong phạm vi vòng viết khi số đúng lớn hơn số sai. Với huy hiệu từ đã nhớ, kế hoạch theo quy tắc ba lần đúng của repo cũ. Giữ nguyên quy tắc hoàn thành vòng viết. Hiển thị rõ cách tính này trong mô tả huy hiệu.

## Trọng tâm rà soát

1. Học sát nửa đêm, đổi năm, bỏ một ngày và máy người học dùng múi giờ khác vẫn cho đúng ngày đạt.
2. Hai lượt cùng thời điểm, gửi lại khi mất mạng và ôn sai có ID mới cho ba hành vi khác nhau.
3. Học lại một bài hoàn hảo, quên từ và ngắt chuỗi không làm mất thành tích.
4. Tài khoản có hơn 1.000 lượt, bài cũ thiếu `fullTest` và Listening từng tách phần vẫn được tính đủ.
5. Hai tài khoản học cùng bài và hai yêu cầu đồng thời không chia sẻ tiến độ hay nhận thưởng hai lần.

---

## 1. Chuẩn hóa sự kiện và kiểm thử quy tắc

**Tệp** — Tạo `src/learning/achievements.rs`, khai báo `pub(crate) mod achievements` trong `src/learning/mod.rs`. Tách hàm tính cỡ bài dùng chung trong `src/learning/vocabulary.rs`. Viết unit test cạnh hàm thuần.

**Giao diện** — `Event::from_attempt(attempt: &Attempt<'_>, result: &Value, at: Timestamp) -> laravel::Result<Event>`, `State::apply(&mut self, event: Event)`, `State::summary(&self, today: &str) -> AchievementsData`, `State::bonus_half_percent(&self) -> u32`. Dùng kiểu riêng cho dữ liệu công khai, serialize camelCase.

- [x] Viết `achievements_counts_distinct_entries` với 4 lượt, 2 học phần, 3 bài đầy đủ, 2 lần tuyệt đối cùng bài và 1 lượt ôn sai. Kỳ vọng `(sessions, lessons, tests, perfect) == (4, 2, 3, 1)`. Kiểm tra 10 flashcard đã biết rồi quên vẫn có 10 từ. Chuỗi đúng, đúng, sai, đúng, đúng cho 0 từ, thêm một lần đúng cho 1.
- [x] Viết `achievements_vietnam_days` với hai thời điểm `2026-10-31T16:59:59Z` và `2026-10-31T17:00:00Z` thuộc hai ngày khác nhau. Học 30/12, 31/12, 01/01 thì ngày 02/01 chuỗi hiện tại là 3, ngày 03/01 là 0, kỷ lục vẫn 3. Kiểm tra trùng ngày, năm nhuận, ngày tương lai và tập rỗng.
- [x] Chạy `cargo test --lib achievements` để xác nhận các ca trên chưa đạt trước khi viết logic.
- [x] Đọc `source`, `scope`, `retryOf` và kết quả máy chủ đã chấm. Từ vựng ưu tiên `result.fullTest`, kể cả `false`. Khi thiếu, yêu cầu mode Test, không ôn sai và tổng câu bằng số từ phân biệt sau chuẩn hóa, tối đa 20, theo lựa chọn Word Families. Essential dựa trên `retryOf`, giữ khóa unit gốc cho bài cũ. Listening gộp hiện tại tính một lần.
- [x] Lưu trong `State` số lượt, số bài, tập học phần, tập bài tuyệt đối, tiến độ đúng liên tiếp và cờ từng nhớ theo từ, tập ngày, bản đồ ngày nhận huy hiệu. Chỉ lưu dữ liệu cần để cập nhật lượt sau. Mỗi lượt xét hết các mốc vừa vượt. Tổng thưởng tính bằng đơn vị 0,5%, bậc đầu là 1 đơn vị. Bỏ qua khóa lạ.
- [x] Kiểm tra đủ 43 khóa duy nhất, tổng 154 đơn vị tương ứng 77%. Chạy lại `cargo test --lib achievements` đến khi đạt. Commit riêng phần quy tắc.

## 2. Dựng lại lịch sử và lưu tiến độ theo tài khoản

**Tệp** — Tạo migration bằng `laravel make:migration create_learning_achievements_table`, thêm `src/learning/achievements/store.rs`, `src/console/rebuild_achievements.rs`, đăng ký trong `src/console/mod.rs`. Kiểm thử tại `tests/achievements.rs` và module store.

**Giao diện** — `store::load(user_id: u64) -> laravel::Result<State>`, `store::persist(user_id: u64, state: &State) -> laravel::Result<()>`, `store::rebuild(user_id: u64, dry_run: bool) -> laravel::Result<()>`, đều async. Lệnh đề xuất `achievements:rebuild` hỗ trợ `--dry-run` và `--user=<id>`.

- [x] Viết `rebuild_preserves_history` với 1.001 lượt trộn hai nguồn, một bài Essential 12 từ thiếu `fullTest`, một bài ôn sai và Listening cũ. Chạy hai lần phải giữ 1.001 lượt, mốc 1.000 đúng ngày, ngày nhận cũ sớm hơn được giữ, tổng `amount` và mọi `result.reward` không đổi. Kiểm tra `--dry-run` không ghi dữ liệu. Chạy `cargo test --test achievements rebuild` và xác nhận thiếu chức năng.
- [x] Tạo `learning_achievements` với `user_id` là khóa chính tham chiếu users, xóa theo tài khoản, `state` JSONB có phiên bản và `updated_at`. Thêm chỉ mục ledger theo `(user_id, created_at, source, attempt_id)`. Để phân biệt các lượt cùng thời điểm, ghi thêm thứ tự lưu tăng dần theo người dùng trong cột nullable `achievement_order` của ledger cho lượt mới. Không sửa hàng cũ.
- [x] Khi chưa có bản tổng hợp, đọc ledger theo người dùng từng lô 500 hàng, thứ tự `created_at`, `achievement_order` trống trước, `source`, `attempt_id`. Dùng lại bước 1. Hàng cũ trùng thời điểm không có thứ tự thực, dùng khóa nguồn và ID để kết quả ổn định. Không dùng API lịch sử giới hạn 50 dòng. GET chỉ đọc, lượt lưu đầu tiên hoặc lệnh dựng lại mới ghi bản tổng hợp.
- [x] Lệnh xử lý từng người dùng trong giao dịch riêng, khóa cùng hàng users với luồng lưu bài. Hợp nhất ngày đã học và ngày mở khóa sớm nhất đã lưu. Nếu dữ liệu lỗi, báo người dùng và mã lượt liên quan, giữ nguyên dữ liệu trước đó. Báo số tài khoản, số lượt, thay đổi và lỗi. Chỉ dựng dữ liệu trong DB dự án hiện tại.
- [x] Chạy lại kiểm thử dựng lịch sử và kiểm tra hai người dùng có dữ liệu riêng, lịch sử trống, hai câu trả lời cùng thời điểm cho kết quả giống khi lưu trực tiếp. Commit migration, store, lệnh và kiểm thử.

## 3. Gắn huy hiệu và EXP vào giao dịch lưu bài

**Tệp** — Sửa `src/learning/mod.rs`, `src/learning/achievements.rs`, `tests/progression.rs`, `tests/listening.rs`, `tests/writing.rs` và `tests/achievements.rs`.

**Giao diện** — `reward_with_badges(base_exp: i32, half_percent: u32) -> laravel::Result<Reward>`. Trả `{ exp, version, baseExp, badgeBonusPercent, bonusExp }` với version `toeic-learning-badges-v2`. Dùng `store::load` và `store::persist` ở bước 2 bên trong giao dịch có sẵn.

- [x] Viết `new_badges_apply_from_next_attempt` và `replay_keeps_original_reward`. Dùng các giá trị dưới đây để kiểm tra cả EXP gốc, phần cộng, số thực nhận, tổng sau lượt và tổng ở trang chủ. Chạy `cargo test --test progression --test listening --test writing --test achievements` để thấy sai khác.

| Ca hiện có | Kết quả cần đạt sau khi nối thưởng |
| --- | --- |
| Ba lần Test 20/20 cùng bài trong một ngày | Lần đầu 640 EXP mở 4 huy hiệu, hai lần sau mỗi lần 640 + 12 ở mức 2%. Tổng 1.944. Huy hiệu từ đạt trong lần ba chỉ áp dụng sau đó. |
| Một flashcard rồi Essential 11/12 rồi ôn sai | Flashcard không hiện thưởng. Essential nhận 288 + 2 ở mức 1%. Ôn sai nhận 32 + 0. Tổng 322. |
| Listening 8/9, gửi lại cùng ID rồi ôn sai | Lần đầu 756, gửi lại giữ 756 và không cộng lần hai. Ôn sai nhận 240 + 3 ở mức 1,5%. Tổng 999. |
| Writing bài 1 với 40 từ theo `tests/writing.rs` | Các bước giữa có tính lượt, không hiện thưởng. Cuối vòng nhận 960 + 19 ở mức 2%. Ôn lại nhận 0. |

- [x] Giữ khóa người dùng, kiểm tra tài khoản, ID và lượt ôn như hiện tại. Cùng khóa `(user_id, source, attempt_id)` và cùng request trả kết quả đã lưu ngay, không gửi lại `progressionChange`. Khác nội dung trả 409. Dữ liệu sai trả 422 theo luồng chấm, không ghi ngày hay huy hiệu.
- [x] Sau khi chấm thành công, lấy tổng thưởng từ trạng thái **trước** lượt hiện tại. Tính `bonusExp = floor(baseExp × half_percent / 200)` bằng số nguyên đủ rộng, kiểm tra tràn, cộng một lần. Không đặt trần 77%. Từ chối sử dụng mức thưởng, điểm, ngày, user ID do trình duyệt tự khai. Giữ điều kiện tạo `reward` hiện tại cho flashcard và Writing.
- [x] Ghi cùng một số EXP vào `reward.exp`, `learning_exp_ledger.amount` và phần tăng của `progressionChange`. Ghi thứ tự lượt bằng số lượt trước đó cộng một. Cập nhật `State` cho cả lượt 0 EXP và lưu cùng giao dịch. Nếu lỗi thì toàn bộ thay đổi của lượt đó bị hủy. Giữ biên nhận cũ nguyên trạng.
- [x] Kiểm tra `640 × 3%` cộng 19, `32 × 0,5%` cộng 0, `640 × 77%` cộng 492. Dùng hai kết nối PostgreSQL riêng trên DB kiểm thử cho trường hợp đồng thời. Cùng ID chỉ ghi một lần, hai ID khác nhau thì lượt sau thấy huy hiệu của lượt trước. Dùng cùng ID ở hai nguồn vẫn tính riêng. Kiểm tra lỗi ghi cuối giao dịch không để lại lượt hay tiến độ từ.
- [x] Chạy lại bốn bộ test phía trên. Xác nhận gửi lại sau khi mở thêm huy hiệu giữ nguyên biên nhận, không cộng bù EXP cũ. Commit phần thưởng và kiểm thử.

## 4. Trả dữ liệu thật cho trang Thành tích

**Tệp** — Sửa `src/http/handlers/achievements.rs`, `resources/js/pages/Achievements/Index.tsx`, `resources/js/components/achievements/achievements.tsx`, `resources/js/lib/achievements/collection.ts`, `tests/ui-fixtures/main.tsx`, `tests/achievements.rs`. Kiểm tra lại `resources/js/components/progression/reward-popup.tsx` và `resources/js/lib/achievements/bonus.ts` đã có sẵn.

**Giao diện** — `Achievements/Index` nhận `{ today, progression, data }`. Theo `resources/js/lib/achievements/summary.ts`, `data` chứa `today, days, current, longest, activeDays, totalSessions, collection: { counts, awards }`. Mỗi khóa như `streak:3` trỏ đến ngày đạt đầu tiên.

- [x] Viết `achievements_are_private_and_read_only`. Khách được chuyển đến `/login`. Tài khoản mới có đủ 7 bộ đếm 0, danh sách ngày rỗng và 0/43. Sau một flashcard, tài khoản A có 1 lượt, 1 ngày, 1 học phần và 2 huy hiệu. B vẫn trống. Tải lại hai lần không ghi thêm hàng. Chạy `cargo test --test achievements` để thấy thiếu prop.
- [x] Dùng `Authenticated<User>` và cùng một giá trị ngày cho cả trang. Trả `props! { today, progression, data }` qua handler hiện có. Chỉ trả dữ liệu công khai, không trả request, đáp án, trạng thái từ hay ledger. Phân biệt lịch sử trống với lỗi truy vấn. Nếu không tải được, hiển thị trạng thái lỗi và nút thử lại, không giả số 0 hay báo đã áp dụng EXP.
- [x] Tái sử dụng `collectionBonusPercent` hiện mức cộng dồn và câu “Huy hiệu mới có hiệu lực từ lượt học tiếp theo.” Đối chiếu mức trên giao diện với Rust cho 0, 2 và 43 huy hiệu. Tính số mốc từ `badges.length`. Giữ thứ tự huy hiệu mới nhất theo ngày rồi bậc, tiến độ, ba bộ lọc và lịch hiện có. Đồng bộ tháng khi chuyển ngày qua đầu tháng nếu người dùng đang xem tháng hiện tại.
- [x] Cập nhật dữ liệu mẫu nhất quán giữa bộ đếm, ngày và huy hiệu. Kiểm tra trên màn hình 320, 390 và 1440 px với dữ liệu trống, có thành tích, đủ 43 và lỗi tải. Kiểm tra Enter, đổi tháng, quay lại tab, qua nửa đêm và hộp thoại EXP. Đối chiếu ngày đạt và bộ lọc với kết quả thật sau khi nộp bài.
- [x] Chạy `cargo test --test achievements --test learning_ui`, `yarn types:check`, `yarn test:frontend`, `yarn check`, `yarn build`. Tách riêng lỗi có sẵn ngoài phạm vi. Commit phần hiển thị và kiểm thử.

## 5. Đối soát và đưa vào sử dụng

**Tệp** — Cập nhật `docs/phases/01-ui-and-assets.md` với phần đã nối, lệnh vận hành và kết quả kiểm chứng thực tế.

- [x] Trên DB kiểm thử có dữ liệu lịch sử, chạy `laravel migrate`, `laravel achievements:rebuild --dry-run`, rồi `laravel achievements:rebuild` hai lần. Có thể thay `laravel` bằng `cargo run --`. Lần hai không đổi ngày, số lượt, số huy hiệu, tổng EXP hay biên nhận. Kiểm tra trường hợp người dùng nộp bài trước khi lệnh dựng lịch sử chạy tới tài khoản của họ.
- [x] So sánh toàn bộ 7 bộ đếm, ngày nhận và mức thưởng với bộ ca trong repo cũ. Kiểm tra trên 1.001 lượt rằng sau khi đã có bản tổng hợp, mỗi lần lưu không đọc lại toàn bộ JSON lịch sử. Nếu gặp dữ liệu không phân loại được, xử lý sai lệch trước khi bật tính thưởng cho dữ liệu thật.
- [x] Chạy `cargo fmt --check`, `cargo clippy --all-targets`, `cargo test` và các lệnh frontend ở bước 4. Kiểm tra luồng thật từ nộp bài đến xem Thành tích, nộp lượt tiếp theo rồi tải lại trang chủ. Ghi kết quả, giới hạn và commit tài liệu.
- [ ] Khi triển khai, áp dụng migration trước, chuyển đồng bộ các tiến trình lưu bài sang phiên bản mới rồi dựng lại lịch sử. Nếu cần quay về mã cũ, giữ nguyên dữ liệu và EXP đã cấp. Dựng lại trạng thái trước khi bật lại mã mới để bao gồm lượt lưu trong thời gian chạy bản cũ.

**Hoàn tất khi** người học không cần mở trang Thành tích trước để được ghi nhận, mỗi lượt chỉ được tính một lần, ngày nhận không mất và số EXP ở hộp thoại, trang chủ và cơ sở dữ liệu khớp nhau.

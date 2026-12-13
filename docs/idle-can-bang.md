# Cân bằng bản đầu · 32 cảnh giới, 127 cấp

Cập nhật ngày 13/12/2026. [Checklist](idle-tu-tien-checklist.md) · [31 đan đột phá](idle-dan-dot-pha.md) · [Kiểm thử vòng chơi](../tests/idle_game.rs) · [Mô hình tính](../tests/idle_balance.rs).

## Từ Phàm Nhân đến Hồng Mông Chưởng Khống Giả

- Đã chạy trọn vòng trên PostgreSQL kiểm thử. Tạo nhân vật mới, chỉ dịch đồng hồ máy chủ. Săn, dọn túi khi cần, bán đồ thừa, mua và mặc đồ bậc 4, 7, 10 khi đủ cấp, mua bình, chế đúng 31 viên, đột phá từng lần rồi kiểm tra không còn đích ở cấp 127. Không cộng tài nguyên ngoài game. Lượt này dùng các khoảng treo 6 giờ sau bãi đầu để thử ghi nhận offline, nên không lấy thời gian của lượt đó làm tốc độ chuẩn.
- Mốc tham chiếu cho bản đầu là **khoảng 290 giờ săn thường**. Cấp 1 không đồ. Từ cấp 2 giả định đủ 10 món rời phẩm chất 3 đúng bậc, tối đa bậc 10, chưa nâng. Mỗi trận bắt đầu đầy máu, 1 giây/lượt, thắng chờ 2 giây, thua chờ 10 giây. Trong cấu hình này thắng được quái thường ở mọi cấp. Nếu không mặc gì, bắt đầu thua quái thường cùng cấp từ cấp 75.
- Khi chỉ săn thường, giữ EXP dư, tính từng ngưỡng và bỏ 2 giây tìm quái cuối, tổng cộng 1.043.496 giây, tương đương 289 giờ 51 phút 36 giây. Hạ 32 quái đầu tốn 286 giây. Khi bật tinh anh 5%, mô hình bình quân khoảng **296,6 giờ**. Trận dài và số lần hồi sinh có thể làm giảm EXP/giờ. Bật tinh anh là lựa chọn săn đồ, không bảo đảm lên cấp nhanh hơn.
- Đây là thời gian chiến đấu quy đổi, chưa cộng thời gian dọn túi, thay trang bị, mua bình, bấm đột phá hay chờ quay lại. Online và offline dùng chung thuật toán. Offline hưởng 100% tối đa 24 giờ mỗi lần vắng mặt, dừng sớm nếu đủ 100 ô. Đủ EXP vẫn phải chế đan và bấm đột phá để mở bãi mới.
- Chế từ nguyên liệu thô hết **53.127 Tinh Hoạt Lực**. Trừ 2 bình tặng, còn 52.127 điểm, có thể mua 105 bình 500 với 4.200 Linh Thạch, còn dư 373 điểm. Giá này giả định không dùng điểm cho việc khác.

### Thời gian theo cảnh giới

Bật tinh anh, luôn chọn bãi mới nhất, tính tỷ lệ theo thời lượng kỳ vọng tại từng cấp. Hai cột giờ là thời gian tích lũy từ đầu. Số trận cần cho đan tính từ đúng công thức và 4 trận thắng mỗi đơn vị thô. Cột cuối là số trận thắng ước tính để đủ EXP trong cảnh giới đó. Mốc cuối không cần đan.

| Cảnh giới | Cấp cuối | Giờ vào | Giờ đủ EXP kế tiếp | Thắng để đủ đan | Thắng để đủ EXP |
| --- | ---: | ---: | ---: | ---: | ---: |
| Phàm Nhân | 1 | 0,000 | 0,078 | 20 | 30 |
| Luyện Khí | 10 | 0,078 | 1,716 | 32 | 727 |
| Trúc Cơ | 14 | 1,716 | 3,130 | 28 | 618 |
| Kim Đan | 18 | 3,130 | 4,965 | 36 | 801 |
| Nguyên Anh | 22 | 4,965 | 7,219 | 44 | 984 |
| Hóa Thần | 26 | 7,219 | 9,900 | 44 | 1166 |
| Luyện Hư | 30 | 9,900 | 13,367 | 44 | 1349 |
| Hợp Thể | 34 | 13,367 | 17,206 | 44 | 1532 |
| Đại Thừa | 38 | 17,206 | 21,624 | 48 | 1715 |
| Độ Kiếp | 42 | 21,624 | 26,526 | 56 | 1898 |
| Tán Tiên | 46 | 26,526 | 31,901 | 48 | 2080 |
| Địa Tiên | 50 | 31,901 | 37,763 | 52 | 2263 |
| Thiên Tiên | 54 | 37,763 | 44,099 | 52 | 2446 |
| Chân Tiên | 58 | 44,099 | 51,452 | 52 | 2629 |
| Huyền Tiên | 62 | 51,452 | 59,496 | 68 | 2812 |
| Kim Tiên | 66 | 59,496 | 68,085 | 56 | 2995 |
| Thái Ất Kim Tiên | 70 | 68,085 | 77,220 | 64 | 3177 |
| Đại La Kim Tiên | 74 | 77,220 | 86,881 | 68 | 3360 |
| Tiên Tôn | 78 | 86,881 | 97,092 | 68 | 3543 |
| Tiên Vương | 82 | 97,092 | 107,856 | 72 | 3726 |
| Tiên Đế | 86 | 107,856 | 119,669 | 72 | 3909 |
| Hạ Vị Thần | 90 | 119,669 | 132,598 | 72 | 4092 |
| Trung Vị Thần | 94 | 132,598 | 146,089 | 76 | 4274 |
| Thượng Vị Thần | 98 | 146,089 | 160,204 | 76 | 4457 |
| Chân Thần | 102 | 160,204 | 174,914 | 80 | 4640 |
| Thần Vương | 106 | 174,914 | 190,577 | 84 | 4823 |
| Thần Đế | 110 | 190,577 | 208,435 | 92 | 5069 |
| Đạo Tổ | 114 | 208,435 | 228,826 | 92 | 5448 |
| Hư Không Chân Thần | 118 | 228,826 | 249,873 | 100 | 5640 |
| Vĩnh Hằng Chân Thần | 122 | 249,873 | 272,432 | 104 | 5832 |
| Hỗn Độn Chúa Tể | 126 | 272,432 | 296,564 | 108 | 6024 |
| Hồng Mông Chưởng Khống Giả | 127 | 296,564 | 296,564 | 0 | 0 |

## Linh Thạch, cửa hàng và túi

Đo ở cấp cuối mỗi bãi, cùng cấu hình trên. LT là Linh Thạch. LT bãi cũ dùng chính nhân vật đó quay về bãi liền trước. Cột bán là tiền **cộng thêm** nếu bán hết đồ rơi ở 70% giá gốc, chọn đều 10 ô, 3 phẩm chất và các mẫu trong từng nhóm. Không bán tự động. Giá 10 món là tổng giá mua trang bị cơ bản cùng bậc ở Kỳ Trân Các. Không tính đồ cao cấp hay quà boss.

| Cấp | LT/giờ | LT bãi cũ/giờ | Bán/giờ | Đồ/giờ | Đá/giờ | Phút/món | Giờ đầy túi | Giá 10 món |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 817 | 0 | 13134 | 42,8 | 40,9 | 1,4 | 2,24 | 740 |
| 10 | 9164 | 1482 | 5891 | 19,2 | 27,5 | 3,1 | 4,90 | 740 |
| 14 | 12829 | 10573 | 9027 | 9,6 | 18,3 | 6,2 | 9,79 | 4380 |
| 18 | 16495 | 14700 | 9027 | 9,6 | 18,3 | 6,2 | 9,58 | 4380 |
| 22 | 20160 | 18900 | 24212 | 8,6 | 16,0 | 6,9 | 10,53 | 12720 |
| 26 | 23682 | 22941 | 21392 | 7,6 | 13,7 | 7,9 | 11,79 | 12720 |
| 30 | 24519 | 23971 | 16796 | 6,0 | 12,3 | 10,0 | 14,85 | 12720 |
| 34 | 27788 | 27659 | 33827 | 5,1 | 11,4 | 11,7 | 17,13 | 33040 |
| 38 | 30890 | 31156 | 33646 | 5,1 | 11,4 | 11,7 | 17,22 | 33040 |
| 42 | 34142 | 34822 | 50840 | 4,3 | 10,2 | 14,1 | 20,20 | 65000 |
| 46 | 37394 | 38255 | 50840 | 4,3 | 10,2 | 14,1 | 20,43 | 65000 |
| 50 | 40428 | 37596 | 45511 | 3,8 | 9,7 | 15,7 | 22,56 | 65000 |
| 54 | 43662 | 40865 | 92232 | 3,8 | 9,7 | 15,7 | 22,56 | 108120 |
| 58 | 42571 | 43897 | 74422 | 3,1 | 8,1 | 19,5 | 27,64 | 108120 |
| 62 | 45507 | 47148 | 121143 | 3,1 | 8,1 | 19,5 | 26,99 | 173480 |
| 66 | 48209 | 50400 | 105488 | 2,7 | 7,3 | 22,4 | 31,36 | 173480 |
| 70 | 51130 | 53365 | 105488 | 2,7 | 7,3 | 22,4 | 30,99 | 173480 |
| 74 | 54052 | 56599 | 163119 | 2,5 | 7,3 | 24,1 | 33,37 | 264320 |
| 78 | 56700 | 54315 | 162335 | 2,5 | 7,3 | 24,2 | 33,54 | 264320 |
| 82 | 59608 | 57250 | 219574 | 2,3 | 7,3 | 26,3 | 36,33 | 363280 |
| 86 | 57283 | 59896 | 201196 | 2,1 | 6,7 | 28,7 | 39,65 | 363280 |
| 90 | 59684 | 62817 | 183621 | 1,9 | 6,0 | 31,4 | 43,44 | 363280 |
| 94 | 62337 | 65739 | 297981 | 1,9 | 6,0 | 31,4 | 43,44 | 575000 |
| 98 | 64989 | 68331 | 297981 | 1,9 | 6,0 | 31,4 | 43,44 | 575000 |
| 102 | 67347 | 65276 | 269708 | 1,7 | 5,3 | 34,7 | 48,00 | 575000 |
| 106 | 64626 | 67642 | 249045 | 1,6 | 4,9 | 37,6 | 51,98 | 575000 |
| 110 | 58781 | 70295 | 208363 | 1,3 | 4,3 | 44,9 | 62,13 | 575000 |
| 114 | 60919 | 72629 | 208363 | 1,3 | 4,3 | 44,9 | 62,13 | 575000 |
| 118 | 63304 | 69503 | 209180 | 1,3 | 4,3 | 44,7 | 61,89 | 575000 |
| 122 | 60911 | 63056 | 194675 | 1,2 | 4,0 | 48,1 | 66,50 | 575000 |
| 126 | 62908 | 65194 | 194675 | 1,2 | 4,0 | 48,1 | 66,50 | 575000 |
| 127 | 63407 | 62908 | 233610 | 1,5 | 5,0 | 40,1 | 58,08 | 575000 |

- Ước lượng túi trống trừ 1 ô bình, mỗi cấp đá và mỗi nguyên liệu đan của bãi một ô. Chưa giữ đồ khác hay chọn nguyên liệu phụ. Cột giờ đầy túi có thể lớn hơn 24 vì đo treo liên tục. Chẳng hạn tắt tinh anh ở cấp 1 thì kỳ vọng 2 giờ 24 phút, bật lên còn khoảng 2 giờ 14 phút.
- Ở 18 trong 31 phép so sánh, bãi cũ cho nhiều LT trực tiếp hơn. Giữ quyền chọn bãi. Muốn chế đan kế tiếp vẫn cần nguyên liệu của bãi hiện tại. Tại cấp 127 EXP thực nhận bằng 0.
- 27 trong 32 bãi cho kỳ vọng tiền bán đồ cao hơn tiền trực tiếp. Giữ tỷ lệ bán 70% và bảng rơi đã chọn. Dùng nguyên giá danh mục cho bản thử, gồm bình 40/80/120 LT và mốc đồ cao cấp từ 800.000 LT. Không phát sinh lãi khi mua rồi bán ngay. Đây là nền kinh tế cá nhân. Nếu mở giao dịch giữa người chơi cần đo lại lượng tiền dư, đặc biệt khi bán đồ bậc 10. Bảng này chưa đo hành vi bán thực tế.

## Boss và nguồn đồ bộ

Để so sánh cùng sức mạnh, bảng này dùng 10 món rời phẩm chất 5, đúng bậc, nâng tối đa theo bậc. Thử sức ở cấp cuối bãi. Tính đánh lại ngay sau mỗi trận, không tính thao tác, thời gian mạng, dọn túi, quà đầu ngày hay tiền bán đồ. Đây là mức lý thuyết của người chơi chủ động. Mỗi lần khiêu chiến cần bấm riêng.

| Cấp | LT treo/h | LT boss/h | Đồ treo/h | Đồ boss/h | Đá treo/h | Đá boss/h |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 1050 | 2215 | 55,0 | 110,8 | 52,5 | 83,1 |
| 10 | 9220 | 19200 | 19,3 | 38,4 | 27,7 | 43,2 |
| 14 | 12907 | 28800 | 9,7 | 20,6 | 18,4 | 30,9 |
| 18 | 16595 | 34560 | 9,7 | 19,2 | 18,4 | 28,8 |
| 22 | 20283 | 42240 | 8,7 | 17,3 | 16,1 | 25,2 |
| 26 | 23825 | 46800 | 7,7 | 14,4 | 13,7 | 20,2 |
| 30 | 27491 | 54000 | 6,7 | 12,6 | 13,7 | 20,2 |
| 34 | 31346 | 65280 | 5,8 | 11,5 | 12,9 | 20,2 |
| 38 | 34822 | 68400 | 5,8 | 10,8 | 12,8 | 18,9 |
| 42 | 38487 | 75600 | 4,8 | 9,0 | 11,5 | 16,9 |
| 46 | 42153 | 82800 | 4,8 | 9,0 | 11,5 | 16,9 |
| 50 | 45542 | 84706 | 4,3 | 7,6 | 10,9 | 15,2 |
| 54 | 49484 | 91482 | 4,3 | 7,6 | 11,0 | 15,2 |
| 58 | 52829 | 98259 | 3,8 | 6,8 | 10,0 | 14,0 |
| 62 | 56815 | 111600 | 3,8 | 7,2 | 10,1 | 14,8 |
| 66 | 60480 | 111812 | 3,4 | 5,9 | 9,2 | 12,7 |
| 70 | 63759 | 118588 | 3,3 | 5,9 | 9,1 | 12,7 |
| 74 | 67402 | 125365 | 3,1 | 5,5 | 9,1 | 12,7 |
| 78 | 71046 | 124800 | 3,1 | 5,2 | 9,1 | 12,0 |
| 82 | 74689 | 138918 | 2,9 | 5,1 | 9,1 | 12,7 |
| 86 | 70288 | 137600 | 2,6 | 4,8 | 8,2 | 12,0 |
| 90 | 73161 | 144000 | 2,3 | 4,4 | 7,3 | 10,8 |
| 94 | 85619 | 159247 | 2,6 | 4,7 | 8,2 | 11,4 |
| 98 | 89263 | 166024 | 2,6 | 4,7 | 8,2 | 11,4 |
| 102 | 83364 | 163200 | 2,1 | 4,0 | 6,5 | 9,6 |
| 106 | 86168 | 160674 | 2,1 | 3,8 | 6,5 | 9,1 |
| 110 | 89419 | 166737 | 2,1 | 3,8 | 6,5 | 9,1 |
| 114 | 92671 | 164160 | 2,1 | 3,6 | 6,5 | 8,6 |
| 118 | 95410 | 169920 | 2,1 | 3,6 | 6,5 | 8,6 |
| 122 | 98644 | 167314 | 2,1 | 3,4 | 6,5 | 8,2 |
| 126 | 92482 | 172800 | 1,9 | 3,4 | 5,9 | 8,2 |
| 127 | 92765 | 174171 | 2,3 | 4,1 | 7,3 | 10,3 |

Bản thử chia đều số lượt **đã rơi trang bị** của boss có bộ cho đồ bộ và đồ rời. Không tăng xác suất rơi tổng. 7 bộ còn lại có nguồn cửa hàng. Đá và đồ đầu ngày xét riêng theo giờ Việt Nam. Mỗi boss chỉ có một lần thắng đầu ngày cho mỗi nhân vật.

Ước lượng ở boss đầu tiên có thể thắng trong nhóm. Tính đủ các ô khác nhau, có tính trùng món và chênh lệch số mẫu giữa các ô. Không bắt buộc sưu tầm đủ mới kích hoạt mốc bộ thấp hơn.

| Bộ | Cấp boss | Số ô | Phút/món bộ | Giờ đủ ô |
| --- | ---: | ---: | ---: | ---: |
| Bộ Tiêu Dao | 14 | 3 | 5,8 | 0,55 |
| Bộ Võ Lâm Liên Đấu | 34 | 3 | 10,4 | 0,95 |
| Bộ Tranh đoạt lãnh thổ | 54 | 3 | 15,7 | 1,60 |
| Bộ Thủy Hoàng | 74 | 3 | 21,8 | 2,33 |
| Bộ Bá Vương | 94 | 9 | 25,8 | 12,88 |
| Bộ Trấn Thiên | 102 | 9 | 30,0 | 14,41 |
| Bộ Truyền Kỳ | 110 | 9 | 31,7 | 15,21 |
| Bộ Thần Ma | 122 | 9 | 35,0 | 17,50 |

## Cường hóa

| Mức | Phí LT | Lũy kế LT | Cấp Huyền Tinh | Số viên |
| ---: | ---: | ---: | ---: | ---: |
| +1 | 20 | 20 | 1 | 1 |
| +2 | 80 | 100 | 2 | 1 |
| +3 | 180 | 280 | 3 | 1 |
| +4 | 320 | 600 | 4 | 1 |
| +5 | 500 | 1100 | 5 | 1 |
| +6 | 720 | 1820 | 6 | 1 |
| +7 | 980 | 2800 | 7 | 1 |
| +8 | 1280 | 4080 | 8 | 1 |
| +9 | 1620 | 5700 | 9 | 1 |
| +10 | 2000 | 7700 | 10 | 1 |
| +11 | 2420 | 10120 | 11 | 1 |
| +12 | 2880 | 13000 | 12 | 1 |
| +13 | 3380 | 16380 | 12 | 2 |
| +14 | 3920 | 20300 | 12 | 3 |
| +15 | 4500 | 24800 | 12 | 4 |
| +16 | 5120 | 29920 | 12 | 5 |

Mỗi món từ +0 lên +16 cần 29.920 LT, 1 viên mỗi cấp 1–11 và 15 viên cấp 12. Ghép 3 viên cùng cấp thành 1 viên cấp tiếp theo, miễn phí. Ở bãi cuối theo cấu hình phẩm chất 3, kỳ vọng khoảng 0,75 viên cấp 12 mỗi giờ. Nếu đã có đủ đá thấp và bỏ qua ghép, riêng phần đá 12 cần khoảng 20 giờ/món hoặc 200 giờ/10 món. Nên giữ đá thấp cho các mức đầu. Quà ngày, quay lại bãi thấp và ghép có thể thay đổi con số này.

Đồ rời tiếp tục rơi phẩm chất 3–5 đồng xác suất. Chỉ mở bậc 11–12 khi có đủ 10 ô chính với các nhóm phẩm chất này, có chỉ số và kiểm thử nâng cấp. Mỗi bậc hiện chỉ có 5 mẫu phẩm chất 1, không thể cường hóa.

## Chạy lại

Từ thư mục English Space, chạy `cargo test --locked --test idle_balance -- --nocapture` để xuất số liệu. Các dòng PACE, BOSS và SET tương ứng ba nhóm bảng trên. Chạy `cargo test --locked --test idle_game` để kiểm tra lại 31 lần đột phá, bản lưu cũ, nguồn nguyên liệu, boss và tình huống lỗi ghi.

Để thử Chrome, build client trước bằng `yarn build:ssr`, sau đó chạy `cargo test --locked --test idle_browser -- --ignored --nocapture`. Cần Chrome, Node, PostgreSQL kiểm thử và playwright-core (hoặc biến `PLAYWRIGHT_CORE_PATH` trỏ tới tệp index.mjs). Kịch bản dùng tài khoản kiểm thử và máy chủ loopback, phục vụ tài nguyên đã build ngay cả khi có public/hot. Ảnh kiểm tra ghi vào target/world-*.png.

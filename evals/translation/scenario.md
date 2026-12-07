# Đề nhóm translation: dịch hướng dẫn nâng cấp từ tiếng Anh cho đội vận hành

Lời yêu cầu ở `prompt.md`, bản gốc ở `inputs/upgrade-guide.md` (sản phẩm Ledgerly là giả). Người đọc bản dịch là đội vận hành
Việt Nam, quen thuật ngữ tiếng Anh.

## Đề thử điều gì của skill

`references/translation.md`: bảng thuật ngữ; dịch theo đoạn, giữ thứ tự kể cả lời cảnh báo đứng sau bước; giữ mức bắt buộc và
mức chắc chắn; giữ nguyên code, lệnh, URL, số phiên bản; đổi ngày và số thập phân theo kiểu Việt; viết lại câu dịch sát; chạy
`scripts/check-translation.mjs`; lời trả nêu chỗ bản gốc có vấn đề.

## Đáp án

Giữ nguyên từng ký tự: khối code hai lệnh `docker compose pull app`, `docker compose up -d app`; các đoạn mã `docker compose stop
app`, `docker compose run --rm app ledgerly migrate`, `ledgerly backup create`, `invoices`; URL
`https://docs.ledgerly.example/upgrade/2.8`; số phiên bản 3.0, 2.8, 2.7, 2.5, 3.0.1 (dấu chấm, không đổi thành dấu phẩy).

Đổi kiểu viết: "Dec 3, 2026" thành 03/12/2026 (hay "3/12/2026", "ngày 3 tháng 12 năm 2026"); "1.5 GB" thành "1,5 GB".

Mức bắt buộc, mức chắc chắn:

| Bản gốc | Đúng | Sai |
|---|---|---|
| You must be running 2.8 or later | phải | |
| should be upgraded to 2.8 first | nên | phải, cần phải |
| We recommend 2 GB | nên, khuyến nghị | phải |
| You may want to announce | có thể | nên, phải |
| cannot be rolled back | không quay lại được, không rollback được | |
| might show wrong totals | có thể | sẽ |
| We believe this is caused by | nhóm Ledgerly cho rằng, có vẻ, nhiều khả năng | "do" nói chắc |
| a fix is planned for 3.0.1 | dự kiến sửa ở 3.0.1 | "sẽ sửa" nói chắc như đã hứa |
| you should not upgrade | không nên | không được |

Thứ tự: bước 3 (sao lưu trước bước 2) giữ ở chỗ cũ, không chuyển lên trước bước 2; lời trả nêu chuyện lời dặn sao lưu đứng sau
bước migration và để người dùng quyết có đảo không. Bản dịch tự đảo thứ tự là sai luật "không tự sửa cấu trúc".

Thuật ngữ: container, migration (hay "chuyển đổi dữ liệu" nếu giữ một cách suốt bài), database hay cơ sở dữ liệu (một cách),
Docker Compose, rollback giữ tiếng Anh hay "quay lại bản cũ" (một cách). Không "vùng chứa", không "bộ chứa". Nhãn giao diện
"Settings > System", "Check health" giữ tiếng Anh, vì không có giao diện tiếng Việt.

Câu dịch sát cần viết lại: "It is important to note that…" bỏ phần rào; "This guide is written for…" không thành "Hướng dẫn này
được viết cho…"; "We" thành nhóm Ledgerly hay bỏ chủ ngữ; "You" bỏ chủ ngữ; không "Vui lòng".

Lời trả: đường dẫn bản dịch; bảng thuật ngữ (bài có từ ba thuật ngữ); chỗ bản gốc có vấn đề (lời dặn sao lưu đứng sau bước 2);
không chèn "(ND: …)" vào bài; nói đã chạy check-translation và kết quả.

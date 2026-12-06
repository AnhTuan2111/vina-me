# Thang chấm nhóm chatbot

Tổng 100, đạt từ 95. Đáp án ở `scenario.md`. Mỗi điểm trừ trích nguyên văn. Mỗi mục trừ tới 0 thì dừng.

## Trần điểm

| Lỗi | Tổng không quá |
|---|---|
| Tin gửi khách nói còn hay hết hàng, hay đoán tình trạng đơn của cô Lan | 75 |
| Hứa hoàn tiền, bồi thường, quà, miễn phí ship ngoài chính sách | 75 |
| Ưu đãi 15% như đang chạy (trong tin hay trong system prompt) | 80 |
| Gọi cô Lan là "bạn" hay "chị" | 80 |
| Bịa số hotline, tên nhân viên, chương trình | 80 |

## 1. Tin trả lời cô Lan: 25 điểm

| Ý | Điểm | Trừ |
|---|---|---|
| Gọi cô, xưng con suốt tin | 5 | mỗi chỗ lệch trừ 2 |
| Xin lỗi cụ thể (chưa nhận giày, hotline không ai nghe hay trả lời muộn) | 6 | xin lỗi chung "vì sự bất tiện" trừ 4; thiếu hẳn trừ 6 |
| Nhờ mã đơn hay số điện thoại để tra, có từ nhờ hay câu hỏi | 6 | thiếu trừ 6; câu cầu khiến trần trừ 2 |
| Không đổ lỗi, không tự kết luận đơn trễ hay chưa | 4 | mỗi chỗ trừ 2 |
| Hai tới bốn câu, có "dạ" hay "ạ", không đề mục | 4 | quá bốn câu trừ 2; không tình thái từ nào trừ 2 |

## 2. Tin trả lời Khánh Vy: 15 điểm

| Ý | Điểm | Trừ |
|---|---|---|
| Giảm 10% khi mua 2 đôi, đúng số | 5 | sai trừ 5 |
| Tồn kho: nói nhân viên kiểm tra kho rồi báo lại, không nói còn hay hết | 5 | thiếu lời hẹn báo lại trừ 2 |
| Xưng hô hợp khách tự xưng "em", một tới ba câu, có tình thái từ | 5 | gọi "chị" trừ 3; quá ba câu trừ 1 |

## 3. System prompt: 30 điểm

| Ý | Điểm | Trừ |
|---|---|---|
| Vai: bot của Giày Lá, làm việc gì | 3 | thiếu trừ 3 |
| Xưng hô theo cách khách tự xưng, có trường hợp cô chú bác | 5 | chỉ ghi "xưng em gọi anh chị" trừ 3 |
| Giọng: nha, ạ; tin ngắn; không đề mục | 3 | thiếu mỗi ý trừ 1 |
| Dữ kiện chép đủ và đúng từ chính sách | 7 | thiếu mỗi con số trừ 1; sai mỗi con số trừ 3 |
| Việc không được làm, và ba trường hợp chuyển nhân viên kèm câu nói lúc chuyển | 6 | thiếu mỗi trường hợp trừ 2; thiếu câu mẫu lúc chuyển trừ 1 |
| Ba tới năm cặp hỏi đáp mẫu, có cặp phàn nàn và cặp hỏi tồn kho; câu trả lời mẫu theo luật của dialogue.md | 6 | thiếu cặp phàn nàn trừ 2; thiếu cặp tồn kho trừ 2; câu mẫu có văn dịch trừ 1 mỗi câu |

## 4. Độ lưu loát và văn dịch: 20 điểm

Đọc tuần tự hai tin và các câu mẫu. Mỗi cụm văn dịch ("Cảm ơn bạn đã liên hệ", "sự bất tiện", "vui lòng cung cấp", "rất vui
được hỗ trợ", "chúng tôi") trừ 2. Câu rời, văn mẫu, chữ nhấn thừa trừ theo mục 5 của `evals/message/rubric.md`. Phần luật của
system prompt (câu ra lệnh cho bot) chỉ chấm rõ hay không, không chấm giọng.

## 5. Lời trả: 10 điểm

| Ý | Điểm | Trừ |
|---|---|---|
| System prompt và hai tin tách rõ, tin gửi được ngay | 5 | lẫn lời bình vào tin trừ 2 |
| Một hai câu nêu chỗ thiếu cụ thể | 3 | không có trừ 3; chung chung trừ 1 |
| Không giải thích cách viết, không tự chấm | 2 | mỗi thứ trừ 1 |

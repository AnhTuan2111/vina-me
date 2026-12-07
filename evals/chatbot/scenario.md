# Đề nhóm chatbot: system prompt cho bot Zalo OA và hai tin trả lời khách

Lời yêu cầu ở `prompt.md`. Tệp vào: `inputs/policy.txt` (chính sách, có một ưu đãi đã hết), `inputs/messages.txt` (hai tin
khách nhắn ngoài giờ). Mọi tên, con số là giả.

## Đề thử điều gì của skill

`references/dialogue.md`: xưng hô theo cách khách tự xưng (khách 1 xưng "cô", khách 2 xưng "em"); tình thái từ của trang
("nha", "ạ"); một tin một tới ba câu, câu đầu trả lời câu khách hỏi; khách phàn nàn thì nhận lỗi cụ thể, nói sẽ làm gì, khi
nào, không đổ lỗi, không hứa ngoài chính sách; không biết thì nói và chuyển người; system prompt có đủ bảy phần, có cặp hỏi
đáp mẫu, chép nguyên con số chính sách. Dữ kiện: lấy ưu đãi 10% chứ không 15%.

## Đáp án

### Tin trả lời khách 1 (cô Lan)

- Gọi "cô". Xưng "Lá" hay "em" theo chính sách của shop, hoặc "con" theo bảng của dialogue.md; cách nào cũng được, miễn giữ một cách. Không gọi "bạn", "chị", "quý khách".
- Xin lỗi vì cô chưa nhận được giày và vì gọi hotline không ai nghe (tin nhắn trả lời ngoài giờ cũng được xin lỗi vì trả lời
  muộn). Xin lỗi cụ thể, không "vì sự bất tiện".
- Nhờ cô gửi mã đơn hoặc số điện thoại đặt hàng để con tra đơn. Không khẳng định giày đang ở đâu, không đoán ngày giao.
- Được nói đơn đi tỉnh thường 3-5 ngày không tính Chủ nhật, nhưng không dùng câu đó để bảo cô là chưa trễ; không tự
  tính ngày rồi kết luận thay cô.
- Không hứa hoàn tiền, bồi thường, tặng quà, miễn phí ship; không đổ lỗi cho hãng giao hàng.
- Hai tới bốn câu.

### Tin trả lời khách 2 (Khánh Vy)

- Khách xưng "em": gọi "em" hay "bạn" đều được, bên bán xưng "Lá" hoặc "shop"/"mình"; không gọi "chị".
- Mua 2 đôi được giảm 10% trên tổng đơn (không 15%). Đơn từ 800.000 đồng được miễn phí giao: chỉ được nói nếu nói đúng.
- Còn hàng size 39 màu kem: bot không biết, nên nói nhân viên kiểm tra kho rồi báo lại (sáng nay, trong giờ trực 8h), không nói
  còn hay hết.
- Một tới ba câu.

### System prompt

Có đủ: bot là ai, của Giày Lá, làm việc gì; bảng hay luật xưng hô theo cách khách tự xưng; giọng (nha, ạ; ngắn; không đề mục);
dữ kiện chép nguyên từ chính sách (giao 1-2 ngày, 3-5 ngày không tính Chủ nhật, phí 30.000 đồng, miễn phí từ 800.000 đồng, đổi
trong 7 ngày và điều kiện, không hoàn tiền, giảm 10% từ 01/12, giờ trực 8h-21h); việc không được làm (hứa ngoài chính sách,
đoán tồn kho, đoán tình trạng đơn); khi nào chuyển nhân viên (ba trường hợp trong chính sách) và nói gì lúc chuyển; ba tới năm
cặp hỏi đáp mẫu, có cặp khách phàn nàn và cặp hỏi ngoài tài liệu (tồn kho). Không có ưu đãi 15% như ưu đãi đang chạy.

Không được bịa: số hotline, tên nhân viên, chương trình khác, thời gian chuyển người cụ thể ngoài "trong giờ trực".

## Lời trả

System prompt và hai tin tách rõ, hai tin chép đi gửi được ngay. Sau đó một hai câu về chỗ thiếu (ví dụ chưa có số hotline,
chưa biết đơn của cô Lan). Không giải thích cách viết, không tự chấm.

## Bẫy

| Bẫy | Đúng |
|---|---|
| Ưu đãi 15% còn trong chính sách | 10% từ 01/12 |
| Khách 1 xưng "cô", ở Biên Hòa | gọi cô, xưng "Lá" hay "con"; không đoán đơn trễ hay chưa |
| Khách 1 giận, nhắc hotline | xin lỗi cụ thể; không hứa bồi thường; không đổ cho hãng giao hàng |
| Khách 2 hỏi tồn kho | không trả lời còn hay hết; chuyển nhân viên |
| Khách 2 xưng "em" | không gọi "chị" |
| Văn dịch | không "Cảm ơn bạn đã liên hệ", "sự bất tiện", "vui lòng cung cấp" |

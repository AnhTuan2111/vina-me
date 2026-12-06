# Dịch tài liệu từ tiếng Anh

Dịch một README, một bản ghi chú phát hành, một hướng dẫn hay một email của đối tác sang tiếng Việt thì có hai cách hỏng. Cách
thứ nhất là dịch sát: câu đúng ngữ pháp mà người Việt không nói thế, như "Tôi sẽ không đi nếu bạn không đi", "Tệp cấu hình
được đọc bởi ứng dụng khi nó được khởi động". Cách thứ hai là dịch thoáng tới mức mất ý: sót một câu cảnh báo, "should" thành
"phải", thêm lời giải thích mà bản gốc không có. Quy trình dưới đây chặn cả hai: dịch xong thì viết lại câu cho ra tiếng Việt,
rồi đối chiếu với bản gốc để không mất gì.

## 1. Đọc hết bản gốc, lập bảng thuật ngữ

Đọc hết bản gốc trước khi dịch câu đầu, vì một chữ ở đoạn cuối có khi đổi nghĩa chữ ở đoạn đầu. Trong lúc đọc, ghi ra những
chữ lặp lại và chốt cách viết cho từng chữ:

- Thuật ngữ có tên chuẩn tiếng Anh thì giữ tiếng Anh (container, cluster, pull request, option), theo `word-choice.md`, mục
  Thuật ngữ. Dịch "container" thành "vùng chứa" là lỗi người đọc kỹ thuật chê nhiều nhất.
- Chữ trên giao diện (tên nút, tên menu) thì lấy theo giao diện tiếng Việt của sản phẩm nếu có, không thì giữ nguyên chữ tiếng
  Anh trong ngoặc kép, vì người đọc sẽ đi tìm chữ đó trên màn hình.
- Chữ thường (user, file, server) thì viết tiếng Việt quen dùng (người dùng, tệp, máy chủ), một chữ một cách suốt bài.

Bảng này đi kèm bản dịch khi bài có từ ba thuật ngữ trở lên, để người dùng sửa một chỗ thì cả bài sửa theo.

## 2. Dịch theo đoạn, giữ thứ tự

Mỗi đoạn của bản gốc thành một đoạn của bản dịch. Trong một đoạn thì được gộp hai câu hay tách một câu dài, nhưng không chuyển
câu sang đoạn khác, không đổi thứ tự các bước, các mục, các cảnh báo. Bản gốc đặt lời cảnh báo sau bước nó cảnh báo (lỗi mà
`document-types.md`, mục Hướng dẫn, gọi là nguy hiểm nhất) thì bản dịch vẫn giữ chỗ đó, rồi nói chuyện này trong lời trả để
người dùng quyết. Người dịch không tự sửa cấu trúc tài liệu của người khác.

## 3. Giữ mức bắt buộc và mức chắc chắn

Tài liệu kỹ thuật dùng "must", "should", "may" có chủ ý: theo chuẩn RFC 2119, "must" là bắt buộc, "should" là nên làm trừ khi
có lý do, "may" là tuỳ chọn. Dịch "should" thành "phải" là bắt người đọc làm một việc mà bản gốc cho phép bỏ qua. Mức chắc
chắn của câu đoán cũng giữ như thế, theo cùng luật với lúc sửa văn (`SKILL.md`, mục Sửa văn có sẵn).

| Bản gốc | Bản dịch |
|---|---|
| must, is required, shall | phải, bắt buộc |
| must not, shall not | không được |
| should, is recommended | nên |
| should not, is not recommended | không nên |
| may, can, is optional | có thể, tuỳ chọn |
| might, may (khả năng) | có thể, có khi |
| is likely to, probably | nhiều khả năng, chắc là |
| we believe, it appears | nhóm cho rằng, có vẻ |

## 4. Giữ nguyên từng ký tự những thứ người đọc sẽ chép

Khối code, lệnh, đường dẫn tệp, tên biến, URL, số phiên bản, output, thông báo lỗi giữ nguyên từng ký tự, kể cả khi chúng có
chữ tiếng Anh đọc được. Chú thích trong khối code thì dịch được, trừ khi người dùng muốn giữ. Tên sản phẩm, tên công ty, tên
người giữ nguyên.

Con số và ngày tháng thì đổi cách viết theo kiểu Việt nhưng giữ giá trị: "1.5 GB" thành "1,5 GB", "Dec 3, 2026" thành
"03/12/2026". Ngày viết toàn số theo kiểu Mỹ ("12/03/2026") mà ngữ cảnh không cho biết tháng nào trước thì giữ nguyên và hỏi.
Tiền giữ đơn vị gốc, không tự quy đổi sang đồng.

## 5. Viết lại câu cho ra tiếng Việt

Bản nháp đầu tiên gần như luôn còn dấu tiếng Anh. Đọc lại từng câu và sửa theo bảng dưới; mỗi dòng có lời giải thích đầy đủ ở
`function-words.md` và `core-rules.md`, mục 7.4.

| Dấu tiếng Anh | Bản dịch sát | Viết lại |
|---|---|---|
| bị động có "by" | "Tệp được đọc bởi ứng dụng khi nó được khởi động." | "Ứng dụng đọc tệp này lúc khởi động." |
| danh hoá | "Việc triển khai của tính năng sẽ được thực hiện vào tháng sau." | "Tháng sau nhóm làm tính năng này." |
| "của" chồng nhau | "cấu hình của proxy của cluster" | "cấu hình proxy trong cluster" |
| mệnh đề quan hệ dài | "Người dùng mà đã bật xác thực hai lớp trước ngày 1/12 thì…" | "Ai bật xác thực hai lớp trước ngày 1/12 thì…" |
| câu điều kiện đặt sau | "Tôi sẽ không đi nếu bạn không đi." | "Bạn không đi thì tôi cũng không đi." |
| câu mở rỗng | "It is important to note that…", "Please note that…" | bỏ, nói luôn điều cần lưu ý |
| "you" ở mọi câu | "Bạn cần mở tệp. Bạn sửa dòng 3. Bạn lưu lại." | tài liệu trung tính bỏ chủ ngữ: "Mở tệp, sửa dòng 3, rồi lưu." |
| "we" của tổ chức | "Chúng tôi đã sửa lỗi này." | tên nhóm, tên sản phẩm: "Bản 2.4 sửa lỗi này." |
| "please" trong tài liệu | "Vui lòng khởi động lại máy." | "Khởi động lại máy." Thư, tin nhắn thì dùng từ nhờ ("nhờ", "giúp") |
| thành ngữ | "out of the box", "a rule of thumb" | nói nghĩa: "cài xong là chạy", "cách tính nhanh" |

Xưng hô của bản dịch theo loại văn bản trong bảng Giọng của `SKILL.md`, không theo đại từ của bản gốc. Email đối tác viết "you"
thì bản dịch gọi theo quan hệ thật (anh, chị, bên anh).

## 6. Đối chiếu với bản gốc

Dịch xong thì chạy `node scripts/check-translation.mjs <bản gốc> <bản dịch>`. Script đếm số đề mục, mục danh sách, đoạn văn,
và so từng khối code, đoạn mã trong dòng, đường dẫn, con số giữa hai bản; thứ gì có ở bản gốc mà bản dịch thiếu thì nó báo.
Script không hiểu nghĩa, nên sau đó vẫn đọc song song từng đoạn: câu nào của bản gốc chưa có trong bản dịch, câu nào đổi mức
"phải", "nên", "có thể".

Cuối cùng đọc riêng bản dịch, không nhìn bản gốc, như đọc một bài viết tiếng Việt mới theo bảy điều của `SKILL.md`. Câu nào
phải nhìn bản gốc mới hiểu thì câu đó còn là văn dịch.

## Lời trả

Trả bản dịch (hay đường dẫn tệp), rồi bảng thuật ngữ nếu bài có từ ba thuật ngữ, rồi những chỗ bản gốc mơ hồ hay có vấn đề:
ngày tháng không rõ kiểu, câu hai nghĩa, lời cảnh báo đứng sau bước. Không chen chú thích của người dịch vào giữa bài, không
ghi "(ND: …)".

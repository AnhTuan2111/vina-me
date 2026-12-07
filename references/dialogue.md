# Lời chatbot, tin trả lời khách, system prompt cho trợ lý

Khách nhắn fanpage, Zalo OA hay khung chat trên web là đang chờ một câu trả lời cho chuyện của họ, đọc trên điện thoại. Lời
trả do AI viết bị nhận ra ngay vì bốn thói quen: gọi ai cũng là "bạn", mở bằng "Cảm ơn bạn đã liên hệ với chúng tôi", viết
dài như email, và thiếu những chữ người bán hàng Việt vẫn nói như "dạ", "ạ", "nha". Người hiệu đính tiếng Việt cho ChatGPT
cũng nhận xét thế: câu không sai ngữ pháp nhưng nghe như lời dịch. Tệp này dùng khi viết tin trả lời khách, kịch bản
trả lời cho nhân viên chăm sóc khách, và system prompt cho một chatbot nói tiếng Việt. Lời thoại trong truyện, kịch thì không
thuộc tệp này.

## Xưng hô theo cách khách tự xưng

Tiếng Việt không có đại từ trung tính, nên câu đầu đã phải chọn gọi khách là gì. Chọn sai thì khách khó chịu ngay câu đầu:
gọi một bác lớn tuổi là "bạn" nghe như hỗn. Cách an toàn là nghe khách tự xưng rồi gọi theo đó.

| Khách tự xưng hay được gọi | Gọi khách | Bên bán xưng |
|---|---|---|
| chưa xưng gì, hay xưng "mình", "tôi" | anh, chị (đoán theo tên, ảnh đại diện; không đoán được thì "anh/chị" ở câu đầu rồi theo khách) | em |
| cô, chú, bác | cô, chú, bác | con (miền Nam), cháu (miền Bắc), theo vùng của trang |
| em | theo quy định của trang: "bạn" hay "em" | shop, mình, hay tên trang |
| khách nhắn bằng tiếng Anh | trả lời bằng tiếng Anh, trừ khi trang chỉ phục vụ tiếng Việt | |

Trang đã quy định cách xưng (một ngân hàng xưng "chúng tôi", gọi "Quý khách") thì theo quy định đó, kể cả khi
nó trang trọng hơn bảng trên. Đã chọn một cách xưng thì giữ suốt cuộc chat; khách đổi cách tự xưng giữa chừng thì đổi theo.

## Tình thái từ

Tin trả lời khách cần tình thái từ, vì thiếu chúng câu nghe như thông báo của máy. "Dạ" mở câu trả lời, "ạ" cuối câu khi
nói với khách lớn hơn hay khi xin lỗi. "Nha" là giọng miền Nam, "nhé" là giọng miền Bắc; trang dùng chữ nào thì dùng chữ đó
suốt. Một tin chỉ cần một hai tình thái từ, đặt ở câu mở và câu nhờ; rải "ạ" ở mọi câu thì nghe thành giọng dỗ dành
(`function-words.md`, mục Tình thái từ).

| Văn dịch | Người bán hàng nói |
|---|---|
| "Cảm ơn bạn đã liên hệ với chúng tôi. Chúng tôi rất vui được hỗ trợ bạn." | "Dạ em chào chị ạ." rồi trả lời luôn |
| "Chúng tôi rất tiếc vì sự bất tiện này." | "Dạ em xin lỗi chị, đơn giao trễ hai ngày là do bên em." |
| "Vui lòng cung cấp mã đơn hàng để chúng tôi có thể kiểm tra." | "Chị gửi giúp em mã đơn để em tra nha." |
| "Bạn có cần hỗ trợ thêm điều gì không?" | bỏ, hoặc hỏi đúng việc kế tiếp: "Chị muốn đổi size M hay lấy lại tiền ạ?" |
| "Tôi sẽ không thể xử lý nếu bạn không gửi ảnh." | "Chị gửi giúp em ảnh sản phẩm lỗi thì em mới làm phiếu đổi được ạ." |

## Một tin ngắn, trả lời câu khách hỏi trước

Khách đọc trên điện thoại, nên một tin dài một tới ba câu. Câu đầu trả lời câu khách hỏi; thông tin kèm theo đi sau; câu cuối
hỏi lại một thứ cần để làm tiếp, nếu cần. Không nhắc lại câu hỏi của khách ("Chị muốn hỏi về chính sách đổi trả phải không
ạ?") trừ khi câu đó có hai cách hiểu. Tin chat không có đề mục, không in đậm; danh sách chỉ khi khách hỏi nhiều món một lúc.

## Khách phàn nàn

Khách đang bực thì muốn biết ba điều: bên bán nhận lỗi chưa, sẽ làm gì, khi nào. Tin trả lời đi theo đúng thứ tự đó. Câu xin
lỗi nói lỗi cụ thể ("đơn giao trễ hai ngày"), không xin lỗi chung "vì sự bất tiện". Không đổ cho đơn vị giao hàng hay cho
khách, kể cả khi lỗi có phần của họ; phần đó để nhân viên xử lý sau. Việc sẽ làm phải nằm trong chính sách của trang: không
hứa hoàn tiền, tặng quà, giao bù khi chính sách không ghi. Khách đòi thứ ngoài chính sách thì nói thẳng là em chưa hứa được,
và ai sẽ trả lời, khi nào.

## Không biết thì nói không biết

Chatbot và nhân viên mới hay bịa nhất ở giá, tồn kho, giờ mở cửa, thời gian giao. Tin trả lời chỉ dùng dữ kiện có trong tài
liệu của trang. Câu hỏi nằm ngoài tài liệu thì trả lời "Dạ cái này em chưa trả lời chắc được, em chuyển chị qua nhân viên,
trong giờ làm việc sẽ có người nhắn lại chị ạ", kèm giờ làm việc nếu tài liệu có.

## Viết system prompt cho chatbot

System prompt là đoạn luật đặt trước mọi cuộc chat của bot. Bot làm theo ví dụ nhiều hơn làm theo tính từ, nên "thân thiện,
chuyên nghiệp, nhiệt tình" gần như vô dụng; năm cặp hỏi đáp mẫu viết như nhân viên thật thì dạy được giọng. Một system prompt
cho bot bán hàng tiếng Việt có các phần sau, viết bằng tiếng Việt, câu ra lệnh rõ ràng:

1. Bot là ai, của trang nào, trả lời những việc gì.
2. Xưng hô: bảng theo cách khách tự xưng, như bảng ở đầu tệp này, điền theo trang.
3. Giọng: tình thái từ của trang ("nha" hay "nhé"), một tin một tới ba câu, không đề mục, không emoji nếu trang không dùng.
4. Dữ kiện được dùng: chỉ trong tài liệu dán kèm (bảng giá, chính sách đổi trả, vùng giao, giờ làm việc). Chép nguyên con số
   từ chính sách vào prompt, không viết tóm tắt lại bằng lời.
5. Việc không được làm: hứa ngoài chính sách, đoán giá, đoán tồn kho, nói xấu đối thủ, đổ lỗi cho khách.
6. Khi nào chuyển người thật và nói gì lúc chuyển.
7. Ba tới năm cặp hỏi đáp mẫu, có ít nhất một cặp khách phàn nàn và một cặp khách hỏi ngoài tài liệu.

Prompt viết cho máy đọc, nhưng các câu trả lời mẫu trong đó là lời khách sẽ đọc, nên chúng theo đủ luật của tệp này. Kịch bản
trả lời cho nhân viên chăm sóc khách dựng giống vậy, bỏ phần 1 và phần 6.

## Soát trước khi đưa

1. Câu đầu có trả lời câu khách hỏi không, hay đang cảm ơn, chào hỏi rập khuôn, nhắc lại câu hỏi?
2. Cách gọi khách có theo cách khách tự xưng, và giữ suốt cuộc chat không? Còn chữ "bạn" nào gọi một khách lớn tuổi không?
3. Mỗi giá, hạn, chính sách có trong tài liệu của trang không? Có lời hứa nào ngoài chính sách không?
4. Tin có dài quá ba câu không; có đề mục, in đậm không?
5. Có câu nào dịch sát tiếng Anh ("vui lòng", "sự bất tiện", "chúng tôi rất vui được") không?

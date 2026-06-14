# PRD - Nông Trợ AI

## 1. Thông tin đề tài

### 1.1 Tên đề tài

**Thiết kế và xây dựng hệ thống web hỗ trợ quản lý canh tác cho hộ nông dân đa cây trồng**

### 1.2 Tên sản phẩm

**Nông Trợ AI**

### 1.3 Loại hệ thống

Hệ thống web hỗ trợ quản lý canh tác nông nghiệp cho hộ nông dân trồng nhiều loại cây khác nhau.

### 1.4 Bối cảnh thực hiện

Nhiều hộ nông dân hiện nay vẫn quản lý quá trình canh tác chủ yếu bằng kinh nghiệm cá nhân, ghi chép thủ công hoặc trí nhớ. Khi canh tác nhiều loại cây như mì/sắn, lúa, bắp, sầu riêng, mỗi loại cây lại có lịch chăm sóc, chi phí, sâu bệnh và thời điểm thu hoạch khác nhau.

Việc thiếu một công cụ quản lý tập trung khiến người nông dân gặp khó khăn trong việc theo dõi khu canh tác, ghi nhận hoạt động sản xuất, tổng hợp chi phí, đánh giá hiệu quả mùa vụ và đưa ra quyết định chăm sóc cây trồng kịp thời.

Vì vậy, đề tài xây dựng hệ thống web **Nông Trợ AI** nhằm hỗ trợ hộ nông dân quản lý quá trình canh tác từ lúc bắt đầu mùa vụ đến khi thu hoạch và tổng kết lời/lỗ.

---

## 2. Mục tiêu sản phẩm

### 2.1 Mục tiêu tổng quát

Xây dựng một hệ thống web giúp hộ nông dân đa cây trồng quản lý khu canh tác, mùa vụ, nhật ký canh tác, chi phí, thời tiết, sâu bệnh, thu hoạch và báo cáo hiệu quả kinh tế cuối vụ.

### 2.2 Mục tiêu cụ thể

Hệ thống cần đạt các mục tiêu sau:

* Hỗ trợ nông dân quản lý nhiều khu canh tác khác nhau.
* Hỗ trợ nhiều loại cây trồng như mì/sắn, lúa, bắp, sầu riêng và các cây trồng tương tự.
* Cho phép ghi nhật ký các hoạt động canh tác hằng ngày.
* Theo dõi chi phí phát sinh trong quá trình canh tác.
* Tích hợp dữ liệu thời tiết để đưa ra cảnh báo nông vụ cơ bản.
* Hỗ trợ chẩn đoán sâu bệnh cây trồng bằng AI dựa trên hình ảnh và mô tả triệu chứng.
* Ghi nhận thông tin thu hoạch.
* Tự động tính toán doanh thu, chi phí, lời/lỗ cuối vụ.
* Xuất báo cáo mùa vụ dưới dạng Excel hoặc PDF.
* Cung cấp dashboard thống kê giúp người dùng theo dõi tình hình canh tác.

---

## 3. Vấn đề cần giải quyết

### 3.1 Vấn đề của hộ nông dân

Người nông dân thường gặp các vấn đề sau:

* Không lưu trữ tập trung thông tin các khu đất, vườn, rẫy hoặc ruộng.
* Khó nhớ chính xác ngày bón phân, phun thuốc, tưới nước, làm cỏ hoặc thu hoạch.
* Không theo dõi chi tiết chi phí theo từng mùa vụ.
* Không biết rõ cuối vụ lời hay lỗ bao nhiêu.
* Khó so sánh hiệu quả giữa các loại cây trồng khác nhau.
* Không có lịch sử sâu bệnh để rút kinh nghiệm cho vụ sau.
* Không có cảnh báo kịp thời khi thời tiết ảnh hưởng đến hoạt động canh tác.
* Khi cây có dấu hiệu bệnh, người nông dân thiếu công cụ hỗ trợ nhận định ban đầu.

### 3.2 Hướng giải quyết của hệ thống

Hệ thống Nông Trợ AI giải quyết các vấn đề trên bằng cách:

* Số hóa thông tin khu canh tác và mùa vụ.
* Cho phép ghi nhật ký canh tác theo từng ngày.
* Gắn chi phí với từng hoạt động hoặc mùa vụ.
* Tích hợp thông tin thời tiết để tạo cảnh báo nông vụ.
* Dùng AI hỗ trợ phân tích hình ảnh và triệu chứng sâu bệnh.
* Tính toán tự động tổng chi phí, doanh thu và lợi nhuận.
* Tạo báo cáo cuối vụ để người dùng lưu trữ hoặc in ra.
* Hiển thị dashboard trực quan, dễ hiểu.

---

## 4. Đối tượng người dùng

### 4.1 Nông dân

Đây là nhóm người dùng chính của hệ thống.

Nông dân có thể:

* Đăng ký và đăng nhập tài khoản.
* Tạo và quản lý khu canh tác.
* Tạo mùa vụ cho từng khu canh tác.
* Ghi nhật ký canh tác.
* Nhập chi phí mùa vụ.
* Xem cảnh báo thời tiết.
* Upload hình ảnh cây trồng để AI hỗ trợ chẩn đoán sâu bệnh.
* Ghi nhận thu hoạch.
* Xem báo cáo lời/lỗ cuối vụ.
* Xuất báo cáo Excel/PDF.

### 4.2 Quản trị viên

Quản trị viên có nhiệm vụ quản lý dữ liệu và người dùng trong hệ thống.

Quản trị viên có thể:

* Quản lý tài khoản người dùng.
* Xem thống kê tổng quan hệ thống.
* Quản lý danh mục cây trồng cơ bản.
* Quản lý danh mục loại hoạt động canh tác.
* Quản lý danh mục loại chi phí.
* Kiểm tra dữ liệu phát sinh trong hệ thống.

---

## 5. Phạm vi hệ thống

### 5.1 Phạm vi trong phiên bản đầu tiên

Phiên bản đầu tiên của hệ thống tập trung vào các module sau:

1. Đăng ký, đăng nhập và phân quyền.
2. Quản lý khu canh tác.
3. Quản lý mùa vụ.
4. Ghi nhật ký canh tác.
5. Quản lý chi phí mùa vụ.
6. Cảnh báo nông vụ theo thời tiết.
7. AI hỗ trợ chẩn đoán sâu bệnh cây trồng.
8. Quản lý thu hoạch.
9. Tính toán lời/lỗ cuối vụ.
10. Xuất báo cáo mùa vụ.
11. Dashboard thống kê.
12. Quản trị hệ thống cơ bản.

### 5.2 Phạm vi không thực hiện trong phiên bản đầu tiên

Các chức năng sau không thuộc phạm vi MVP:

* Chợ nông sản.
* Giỏ hàng.
* Thanh toán online.
* Giao hàng.
* Mạng xã hội nông dân.
* Chat giữa nông dân và người mua.
* Ứng dụng mobile.
* Tích hợp cảm biến IoT thực tế.
* Phân tích ảnh vệ tinh.
* Blockchain truy xuất nguồn gốc.
* Bản đồ GPS phức tạp.
* Huấn luyện mô hình AI riêng từ đầu.

Các chức năng này có thể được đề xuất trong phần hướng phát triển tương lai.

---

## 6. Chức năng chính

### 6.1 Authentication and Authorization

#### Mô tả

Hệ thống cho phép người dùng đăng ký, đăng nhập và sử dụng các chức năng theo vai trò.

#### Yêu cầu

* Người dùng có thể đăng ký tài khoản.
* Người dùng có thể đăng nhập bằng email và mật khẩu.
* Mật khẩu phải được mã hóa trước khi lưu.
* Hệ thống sử dụng JWT để xác thực.
* Có phân quyền cơ bản giữa nông dân và quản trị viên.
* Các API riêng tư phải yêu cầu đăng nhập.
* API admin chỉ cho phép tài khoản có vai trò admin truy cập.

---

### 6.2 Quản lý khu canh tác

#### Mô tả

Cho phép nông dân tạo và quản lý các khu canh tác như ruộng lúa, rẫy mì, rẫy bắp, vườn sầu riêng.

#### Dữ liệu chính

* Tên khu canh tác.
* Loại cây trồng.
* Diện tích hoặc số cây.
* Đơn vị diện tích.
* Địa điểm.
* Ngày bắt đầu quản lý.
* Giai đoạn hiện tại.
* Ghi chú.
* Người sở hữu.

#### Yêu cầu

* Nông dân chỉ xem và quản lý khu canh tác của chính mình.
* Có thể thêm, sửa, xóa, xem chi tiết khu canh tác.
* Có trạng thái hoạt động hoặc ngừng theo dõi.
* Có thể lọc theo loại cây trồng.

---

### 6.3 Quản lý mùa vụ

#### Mô tả

Một khu canh tác có thể có nhiều mùa vụ khác nhau. Mỗi mùa vụ dùng để gom nhật ký, chi phí, thu hoạch và báo cáo.

#### Dữ liệu chính

* Tên mùa vụ.
* Khu canh tác.
* Loại cây trồng.
* Ngày bắt đầu.
* Ngày kết thúc dự kiến.
* Ngày kết thúc thực tế.
* Trạng thái mùa vụ.
* Ghi chú.

#### Trạng thái mùa vụ

* Đang chuẩn bị.
* Đang canh tác.
* Đã thu hoạch.
* Đã kết thúc.

#### Yêu cầu

* Người dùng có thể tạo mùa vụ cho khu canh tác.
* Một mùa vụ liên kết với một khu canh tác.
* Nhật ký, chi phí và thu hoạch phải gắn với mùa vụ cụ thể.
* Mùa vụ đã kết thúc có thể dùng để tạo báo cáo cuối vụ.

---

### 6.4 Nhật ký canh tác

#### Mô tả

Cho phép người dùng ghi lại các hoạt động canh tác hằng ngày.

#### Loại hoạt động

* Tưới nước.
* Bón phân.
* Phun thuốc.
* Làm cỏ.
* Kiểm tra sâu bệnh.
* Thu hoạch.
* Khác.

#### Dữ liệu chính

* Mùa vụ.
* Khu canh tác.
* Loại hoạt động.
* Ngày thực hiện.
* Mô tả.
* Chi phí liên quan nếu có.
* Hình ảnh minh chứng nếu có.
* Ghi chú.

#### Yêu cầu

* Có thể thêm, sửa, xóa nhật ký.
* Có thể xem nhật ký theo khu canh tác hoặc mùa vụ.
* Có thể lọc theo loại hoạt động.
* Có thể gắn chi phí vào nhật ký.
* Có thể upload hình ảnh minh chứng.

---

### 6.5 Quản lý chi phí mùa vụ

#### Mô tả

Hệ thống cho phép ghi nhận chi phí phát sinh trong quá trình canh tác.

#### Nhóm chi phí

* Giống cây hoặc hạt giống.
* Phân bón.
* Thuốc bảo vệ thực vật.
* Nhân công.
* Máy móc.
* Tưới tiêu.
* Vận chuyển.
* Chi phí khác.

#### Dữ liệu chính

* Mùa vụ.
* Nhóm chi phí.
* Số tiền.
* Ngày phát sinh.
* Mô tả.
* Ghi chú.

#### Yêu cầu

* Chi phí phải là số không âm.
* Tổng chi phí được tính theo mùa vụ.
* Có thể xem biểu đồ phân bổ chi phí theo nhóm.
* Chi phí có thể được nhập trực tiếp hoặc thông qua nhật ký canh tác.

---

### 6.6 Cảnh báo nông vụ theo thời tiết

#### Mô tả

Hệ thống tích hợp dữ liệu thời tiết để đưa ra cảnh báo phục vụ quyết định canh tác.

#### Dữ liệu thời tiết có thể sử dụng

* Nhiệt độ.
* Độ ẩm.
* Khả năng mưa.
* Tốc độ gió.
* Tình trạng thời tiết.
* Dự báo trong các ngày tới.

#### Quy tắc cảnh báo cơ bản

* Nếu khả năng mưa cao, cảnh báo không nên phun thuốc.
* Nếu gió mạnh, cảnh báo hạn chế phun thuốc.
* Nếu nắng nóng kéo dài, cảnh báo kiểm tra thiếu nước.
* Nếu độ ẩm cao và mưa nhiều, cảnh báo nguy cơ nấm bệnh.
* Nếu mưa lớn, cảnh báo kiểm tra ngập úng hoặc thoát nước.

#### Yêu cầu

* Thời tiết phải gắn với địa điểm khu canh tác.
* Cảnh báo phải có nội dung dễ hiểu.
* Cảnh báo cần liên quan đến hoạt động canh tác, không chỉ hiển thị số liệu thời tiết.
* Hệ thống không đưa ra khuyến cáo chuyên môn quá chắc chắn nếu không đủ dữ liệu.

---

### 6.7 AI hỗ trợ chẩn đoán sâu bệnh cây trồng

#### Mô tả

Người dùng có thể upload hình ảnh cây trồng bị bệnh và nhập mô tả triệu chứng. Hệ thống sử dụng AI để đưa ra kết quả hỗ trợ chẩn đoán ban đầu.

#### Dữ liệu đầu vào

* Hình ảnh cây trồng.
* Loại cây trồng.
* Mô tả triệu chứng.
* Khu canh tác hoặc mùa vụ liên quan nếu có.

#### Kết quả đầu ra

* Vấn đề nghi ngờ.
* Mức độ nghiêm trọng.
* Nguyên nhân có thể.
* Hành động khuyến nghị.
* Mức độ tin cậy nếu có.
* Cảnh báo tham khảo.

#### Yêu cầu bắt buộc

Mọi kết quả AI phải hiển thị cảnh báo:

**"Kết quả chẩn đoán từ AI chỉ mang tính tham khảo, không thay thế tư vấn từ chuyên gia nông nghiệp."**

#### Giới hạn

* AI không được khẳng định kết quả là chính xác tuyệt đối.
* AI không thay thế chuyên gia nông nghiệp.
* Người dùng cần kiểm tra thực tế hoặc hỏi kỹ thuật viên khi tình trạng nghiêm trọng.

---

### 6.8 Quản lý thu hoạch

#### Mô tả

Cho phép ghi nhận thông tin thu hoạch của từng mùa vụ.

#### Dữ liệu chính

* Mùa vụ.
* Ngày thu hoạch.
* Sản lượng.
* Đơn vị sản lượng.
* Giá bán.
* Doanh thu.
* Ghi chú.

#### Yêu cầu

* Sản lượng phải là số không âm.
* Giá bán phải là số không âm.
* Doanh thu có thể được tính tự động từ sản lượng và giá bán.
* Một mùa vụ có thể có nhiều lần thu hoạch nếu phù hợp thực tế.

---

### 6.9 Tính toán lời/lỗ cuối vụ

#### Mô tả

Sau khi mùa vụ kết thúc, hệ thống tự động tổng hợp chi phí, doanh thu và tính toán kết quả tài chính.

#### Công thức

```txt
Lợi nhuận = Tổng doanh thu - Tổng chi phí
```

#### Kết quả cần hiển thị

* Tổng chi phí.
* Tổng doanh thu.
* Lợi nhuận hoặc lỗ.
* Tỷ lệ lợi nhuận nếu có.
* Chi phí theo nhóm.
* Doanh thu theo lần thu hoạch.
* Nhận xét tổng quan.

#### Yêu cầu

* Nếu lợi nhuận lớn hơn 0, hiển thị kết quả có lời.
* Nếu lợi nhuận nhỏ hơn 0, hiển thị kết quả bị lỗ.
* Nếu lợi nhuận bằng 0, hiển thị hòa vốn.
* Kết quả phải dễ hiểu với người nông dân.

---

### 6.10 Xuất báo cáo mùa vụ

#### Mô tả

Hệ thống cho phép xuất báo cáo cuối vụ dưới dạng Excel hoặc PDF.

#### Nội dung báo cáo

* Thông tin khu canh tác.
* Thông tin mùa vụ.
* Danh sách nhật ký canh tác.
* Tổng chi phí.
* Chi phí theo nhóm.
* Danh sách thu hoạch.
* Tổng doanh thu.
* Lợi nhuận hoặc lỗ.
* Nhận xét tổng quan.

#### Định dạng xuất

* Excel `.xlsx`.
* PDF `.pdf`.

#### Yêu cầu

* Báo cáo phải có cấu trúc rõ ràng.
* File xuất phải có tên dễ nhận biết.
* Báo cáo phục vụ lưu trữ, in ấn hoặc trình bày.

---

### 6.11 Dashboard thống kê

#### Mô tả

Dashboard giúp người dùng xem nhanh tình trạng canh tác và hiệu quả mùa vụ.

#### Dashboard cho nông dân

Hiển thị:

* Tổng số khu canh tác.
* Tổng số mùa vụ đang theo dõi.
* Tổng chi phí hiện tại.
* Cảnh báo thời tiết gần đây.
* Nhật ký mới nhất.
* Số lần ghi nhận sâu bệnh.
* Doanh thu và lợi nhuận gần nhất.
* Biểu đồ chi phí theo nhóm.
* Biểu đồ so sánh lời/lỗ theo mùa vụ.

#### Dashboard cho admin

Hiển thị:

* Tổng số người dùng.
* Tổng số khu canh tác.
* Tổng số mùa vụ.
* Tổng số lượt chẩn đoán AI.
* Thống kê dữ liệu hệ thống cơ bản.

---

## 7. Vai trò người dùng và quyền hạn

### 7.1 Farmer

Vai trò farmer là người dùng chính.

Quyền hạn:

* Quản lý dữ liệu cá nhân.
* Quản lý khu canh tác của chính mình.
* Quản lý mùa vụ của chính mình.
* Ghi nhật ký canh tác.
* Ghi chi phí.
* Xem cảnh báo thời tiết.
* Sử dụng AI hỗ trợ chẩn đoán.
* Ghi nhận thu hoạch.
* Xem báo cáo và dashboard của chính mình.

### 7.2 Admin

Vai trò admin dùng để quản lý hệ thống.

Quyền hạn:

* Xem danh sách người dùng.
* Khóa hoặc mở tài khoản nếu cần.
* Xem thống kê tổng quan hệ thống.
* Quản lý danh mục cây trồng, loại hoạt động và loại chi phí.
* Kiểm tra dữ liệu hệ thống ở mức quản trị.

---

## 8. Luồng sử dụng chính

### 8.1 Luồng đăng ký và đăng nhập

1. Người dùng truy cập hệ thống.
2. Người dùng đăng ký tài khoản.
3. Người dùng đăng nhập.
4. Hệ thống cấp JWT token.
5. Người dùng truy cập dashboard.

### 8.2 Luồng quản lý canh tác

1. Người dùng tạo khu canh tác.
2. Người dùng tạo mùa vụ cho khu canh tác.
3. Người dùng ghi nhật ký trong quá trình chăm sóc.
4. Người dùng ghi chi phí phát sinh.
5. Hệ thống hiển thị dashboard theo dữ liệu đã nhập.

### 8.3 Luồng cảnh báo thời tiết

1. Người dùng nhập địa điểm cho khu canh tác.
2. Hệ thống lấy dữ liệu thời tiết từ dịch vụ bên ngoài.
3. Hệ thống kiểm tra các điều kiện cảnh báo.
4. Người dùng xem cảnh báo và khuyến nghị nông vụ.

### 8.4 Luồng chẩn đoán AI

1. Người dùng chọn loại cây trồng.
2. Người dùng upload hình ảnh cây trồng.
3. Người dùng nhập triệu chứng.
4. Hệ thống gửi dữ liệu đến AI API.
5. Hệ thống hiển thị kết quả hỗ trợ chẩn đoán.
6. Hệ thống lưu lịch sử chẩn đoán nếu người dùng xác nhận.

### 8.5 Luồng tổng kết cuối vụ

1. Người dùng nhập thông tin thu hoạch.
2. Hệ thống tổng hợp chi phí.
3. Hệ thống tổng hợp doanh thu.
4. Hệ thống tính lời/lỗ.
5. Người dùng xem báo cáo.
6. Người dùng xuất Excel hoặc PDF.

---

## 9. Yêu cầu phi chức năng

### 9.1 Dễ sử dụng

* Giao diện phải rõ ràng, dễ hiểu.
* Nhãn và thông báo nên dùng tiếng Việt.
* Không dùng quá nhiều thuật ngữ kỹ thuật trên giao diện.

### 9.2 Bảo mật

* Mật khẩu phải được mã hóa.
* Dữ liệu cá nhân phải được bảo vệ.
* Người dùng chỉ được truy cập dữ liệu của chính mình.
* Admin API phải được phân quyền.
* Không lưu API key trực tiếp trong source code.

### 9.3 Hiệu năng

* Danh sách dữ liệu nên có phân trang khi cần.
* API trả dữ liệu ở mức vừa đủ.
* Dashboard không nên tải quá nhiều dữ liệu không cần thiết.

### 9.4 Khả năng bảo trì

* Code phải chia module rõ ràng.
* Tài liệu phải được cập nhật khi có thay đổi.
* API và database phải có quy ước thống nhất.
* Commit Git phải rõ ràng.

### 9.5 Khả năng mở rộng

Hệ thống cần có khả năng mở rộng trong tương lai như:

* Thêm loại cây trồng mới.
* Thêm quy tắc cảnh báo thời tiết.
* Thêm báo cáo nâng cao.
* Thêm mobile app.
* Thêm truy xuất nguồn gốc.
* Thêm tư vấn chuyên gia.

---

## 10. Tiêu chí thành công

Hệ thống được xem là đạt yêu cầu khi:

* Người dùng có thể đăng ký, đăng nhập và sử dụng hệ thống.
* Người dùng có thể quản lý khu canh tác đa cây trồng.
* Người dùng có thể tạo mùa vụ và ghi nhật ký canh tác.
* Người dùng có thể nhập và theo dõi chi phí mùa vụ.
* Hệ thống hiển thị cảnh báo nông vụ dựa trên thời tiết.
* Người dùng có thể upload ảnh và nhận hỗ trợ chẩn đoán từ AI.
* Người dùng có thể nhập thông tin thu hoạch.
* Hệ thống tính được tổng chi phí, tổng doanh thu và lời/lỗ.
* Hệ thống xuất được báo cáo mùa vụ.
* Dashboard hiển thị các thống kê chính.
* Dữ liệu của người dùng được bảo vệ theo tài khoản.
* Code và tài liệu đủ rõ để trình bày trong khóa luận.

---

## 11. Rủi ro và giới hạn

### 11.1 Rủi ro kỹ thuật

* API thời tiết có thể giới hạn lượt gọi.
* AI API có thể trả kết quả chưa chính xác.
* Upload ảnh có thể gặp lỗi dung lượng hoặc định dạng.
* Xuất PDF có thể cần xử lý giao diện báo cáo riêng.
* Dữ liệu nhập thiếu chính xác sẽ làm báo cáo tài chính sai.

### 11.2 Giới hạn của hệ thống

* Hệ thống không thay thế chuyên gia nông nghiệp.
* Hệ thống không tự động điều khiển thiết bị ngoài đời.
* Hệ thống không huấn luyện mô hình AI riêng.
* Hệ thống không đảm bảo dự báo thời tiết chính xác tuyệt đối.
* Kết quả lời/lỗ phụ thuộc vào dữ liệu người dùng nhập.

---

## 12. Hướng phát triển tương lai

Trong tương lai, hệ thống có thể mở rộng:

* Ứng dụng mobile cho nông dân.
* Truy xuất nguồn gốc bằng QR.
* Kết nối chuyên gia nông nghiệp.
* Chợ nông sản.
* Tích hợp cảm biến IoT.
* Phân tích năng suất theo mùa vụ.
* Gợi ý lịch chăm sóc nâng cao theo từng cây trồng.
* Thống kê so sánh nhiều năm.
* Hệ thống thông báo qua Zalo, SMS hoặc email.

---

## 13. Ghi chú

Tài liệu này là nền tảng yêu cầu sản phẩm cho đồ án tốt nghiệp. Khi thêm, sửa hoặc loại bỏ chức năng, cần cập nhật PRD để đảm bảo hệ thống phát triển đúng phạm vi.

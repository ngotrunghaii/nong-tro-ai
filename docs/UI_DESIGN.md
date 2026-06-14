# UI DESIGN - Nông Trợ AI

## 1. Tổng quan giao diện

### 1.1 Tên hệ thống

**Nông Trợ AI**

### 1.2 Tên đề tài

**Thiết kế và xây dựng hệ thống web hỗ trợ quản lý canh tác cho hộ nông dân đa cây trồng**

### 1.3 Mục tiêu thiết kế giao diện

Giao diện của hệ thống Nông Trợ AI được thiết kế nhằm hỗ trợ hộ nông dân quản lý quá trình canh tác một cách rõ ràng, dễ thao tác và dễ hiểu.

Mục tiêu chính của giao diện:

* Giúp người dùng xem nhanh tình trạng canh tác.
* Giúp người dùng nhập dữ liệu nông nghiệp dễ dàng.
* Giúp người dùng theo dõi chi phí, thu hoạch và lời/lỗ.
* Giúp người dùng nhận cảnh báo thời tiết dễ hiểu.
* Giúp người dùng sử dụng AI chẩn đoán sâu bệnh một cách có kiểm soát.
* Đảm bảo giao diện đủ hiện đại, chuyên nghiệp để trình bày trong đồ án tốt nghiệp.
* Tránh thiết kế rườm rà, khó dùng hoặc lệch khỏi mục tiêu quản lý canh tác.

---

## 2. Đối tượng sử dụng giao diện

### 2.1 Nông dân

Đây là nhóm người dùng chính.

Đặc điểm cần lưu ý:

* Có thể không quen với giao diện kỹ thuật phức tạp.
* Cần thao tác nhanh, rõ ràng.
* Cần thông tin thực tế như chi phí, ngày chăm sóc, cảnh báo thời tiết, thu hoạch.
* Ưu tiên tiếng Việt dễ hiểu.
* Không nên dùng quá nhiều thuật ngữ kỹ thuật.

### 2.2 Quản trị viên

Quản trị viên dùng hệ thống để:

* Quản lý tài khoản người dùng.
* Theo dõi thống kê tổng quan.
* Quản lý danh mục cơ bản.
* Kiểm tra dữ liệu phát sinh trong hệ thống.

Giao diện admin có thể nhiều bảng dữ liệu hơn, nhưng vẫn cần rõ ràng và nhất quán.

---

## 3. Nguyên tắc thiết kế chính

### 3.1 Rõ ràng trước, đẹp sau

Giao diện cần đẹp nhưng không được hy sinh tính dễ dùng.

Ưu tiên:

* Thông tin rõ ràng.
* Nút hành động dễ thấy.
* Form dễ nhập.
* Bảng dữ liệu dễ đọc.
* Dashboard có ý nghĩa thực tế.

Không ưu tiên:

* Hiệu ứng phức tạp.
* Animation quá nhiều.
* Màu sắc quá nổi.
* Giao diện giống landing page bán hàng.
* Dashboard chỉ để trang trí.

---

### 3.2 Phù hợp với bối cảnh nông nghiệp

Giao diện cần tạo cảm giác gần với nông nghiệp, quản lý mùa vụ và sản xuất.

Hướng phù hợp:

* Màu xanh lá, xanh emerald, trắng, xám nhạt.
* Icon liên quan đến ruộng, cây trồng, thời tiết, chi phí, báo cáo.
* Từ ngữ liên quan đến canh tác.
* Dashboard hiển thị dữ liệu mùa vụ thật.

Không nên biến giao diện thành:

* Sàn thương mại điện tử.
* Website bán hàng.
* App mạng xã hội.
* Giao diện AI quá màu mè.
* Giao diện tài chính quá phức tạp.

---

### 3.3 Dùng tiếng Việt cho giao diện người dùng

Toàn bộ nhãn hiển thị cho người dùng nên dùng tiếng Việt.

Ví dụ tốt:

* Tên khu canh tác
* Loại cây trồng
* Diện tích
* Ngày bắt đầu
* Giai đoạn hiện tại
* Tổng chi phí
* Tổng doanh thu
* Lợi nhuận
* Tạo nhật ký
* Lưu thông tin

Không hiển thị trực tiếp các tên kỹ thuật như:

* ownerId
* cropType
* seasonId
* payload
* request body
* token
* API error

Tên kỹ thuật chỉ dùng trong code và tài liệu kỹ thuật.

---

## 4. Phong cách hình ảnh tổng thể

### 4.1 Tông màu chính

Giao diện nên dùng tông màu nông nghiệp hiện đại.

Màu đề xuất:

| Mục đích      | Gợi ý màu               |
| ------------- | ----------------------- |
| Màu chính     | Xanh lá / emerald       |
| Nền chính     | Trắng hoặc xám rất nhạt |
| Nền phụ       | Xanh lá rất nhạt        |
| Thành công    | Xanh lá                 |
| Cảnh báo      | Vàng / cam              |
| Nguy hiểm     | Đỏ                      |
| Văn bản chính | Xám đậm                 |
| Văn bản phụ   | Xám trung tính          |
| Đường viền    | Xám nhạt                |

### 4.2 Hướng Tailwind tham khảo

Có thể dùng các nhóm màu Tailwind sau:

```txt
emerald-50
emerald-100
emerald-500
emerald-600
emerald-700

green-50
green-100
green-600

slate-50
slate-100
slate-200
slate-500
slate-700
slate-900

amber-500
red-500
blue-500
```

### 4.3 Màu không nên lạm dụng

Không nên dùng quá nhiều:

* Tím gradient.
* Xanh neon.
* Đen toàn màn hình.
* Đỏ cho các thành phần không nguy hiểm.
* Quá nhiều màu khác nhau trong một dashboard.

---

## 5. Typography

### 5.1 Nguyên tắc chữ

Giao diện cần dễ đọc.

Yêu cầu:

* Font rõ ràng, hiện đại.
* Cỡ chữ không quá nhỏ.
* Tiêu đề phân cấp rõ.
* Nội dung bảng dễ nhìn.
* Form label dễ đọc.

### 5.2 Cỡ chữ đề xuất

| Thành phần      | Cỡ chữ gợi ý |
| --------------- | ------------ |
| Tiêu đề trang   | 24px - 32px  |
| Tiêu đề section | 18px - 22px  |
| Nội dung thường | 14px - 16px  |
| Chữ phụ         | 12px - 14px  |
| Nút bấm         | 14px - 16px  |

### 5.3 Nguyên tắc nội dung chữ

* Câu ngắn, dễ hiểu.
* Tránh đoạn quá dài trong giao diện.
* Thông báo lỗi cần nói rõ người dùng phải làm gì.
* Không dùng từ kỹ thuật khó hiểu khi không cần thiết.

Ví dụ tốt:

```txt
Vui lòng nhập tên khu canh tác.
```

Không nên:

```txt
Validation failed for field name.
```

---

## 6. Layout tổng thể

### 6.1 Layout sau khi đăng nhập

Giao diện sau khi đăng nhập nên dùng layout quản trị đơn giản:

```txt
Sidebar bên trái
Header phía trên
Nội dung chính ở giữa
```

Cấu trúc:

```txt
MainLayout
├── Sidebar
├── Topbar
└── MainContent
```

### 6.2 Sidebar

Sidebar dùng để điều hướng các module chính.

Menu farmer đề xuất:

```txt
Tổng quan
Khu canh tác
Mùa vụ
Nhật ký
Chi phí
Thời tiết
Chẩn đoán AI
Thu hoạch
Báo cáo
Cài đặt
```

Menu admin đề xuất:

```txt
Tổng quan admin
Người dùng
Danh mục
Thống kê hệ thống
Cài đặt
```

### 6.3 Header / Topbar

Header nên hiển thị:

* Tên trang hiện tại.
* Tên người dùng.
* Avatar nếu có.
* Nút đăng xuất.
* Thông báo/cảnh báo nếu có.

Không nên đặt quá nhiều nút trong header.

---

## 7. Responsive design

### 7.1 Desktop ưu tiên

Vì đồ án web thường demo trên laptop, ưu tiên thiết kế desktop trước.

Desktop cần:

* Sidebar cố định.
* Nội dung rộng, dễ nhìn.
* Dashboard dạng grid.
* Bảng dữ liệu rõ ràng.

### 7.2 Tablet và mobile

Giao diện vẫn nên responsive cơ bản.

Trên màn hình nhỏ:

* Sidebar có thể thu gọn.
* Card xếp dọc.
* Bảng có thể scroll ngang.
* Form hiển thị một cột.
* Nút bấm đủ lớn để chạm.

---

## 8. Component chung

### 8.1 Danh sách component nên có

Các component dùng lại nên có:

```txt
Button
Input
Select
Textarea
Card
Badge
Alert
Modal
Table
PageHeader
StatCard
EmptyState
LoadingSpinner
ConfirmDialog
FormField
```

### 8.2 Nguyên tắc component

* Chỉ tạo component dùng chung khi thật sự cần.
* Không tạo design system quá phức tạp ngay từ đầu.
* Component phải dễ hiểu, dễ sửa.
* Tên component dùng tiếng Anh theo convention code.
* Text hiển thị bên trong component dùng tiếng Việt.

---

## 9. Button design

### 9.1 Loại nút

Nên có các loại nút:

| Loại nút  | Mục đích                     |
| --------- | ---------------------------- |
| Primary   | Hành động chính              |
| Secondary | Hành động phụ                |
| Danger    | Xóa hoặc hành động nguy hiểm |
| Ghost     | Hành động nhẹ                |
| Outline   | Hành động phụ có viền        |

### 9.2 Ví dụ text nút

Nút nên dùng từ rõ ràng:

```txt
Thêm khu canh tác
Tạo mùa vụ
Lưu thông tin
Cập nhật
Xóa
Hủy
Xem báo cáo
Xuất Excel
Xuất PDF
Chẩn đoán bằng AI
```

Tránh nút mơ hồ:

```txt
OK
Submit
Click here
Action
```

---

## 10. Form design

### 10.1 Nguyên tắc form

Form là phần rất quan trọng vì người dùng nhập dữ liệu canh tác thật.

Form cần có:

* Tiêu đề rõ ràng.
* Mô tả ngắn nếu cần.
* Label tiếng Việt.
* Placeholder gợi ý.
* Dấu hiệu field bắt buộc.
* Validate trước khi gửi nếu có thể.
* Thông báo lỗi rõ ràng.
* Nút lưu và nút hủy/quay lại.

### 10.2 Form khu canh tác

Các field nên hiển thị:

```txt
Tên khu canh tác
Loại cây trồng
Diện tích
Đơn vị diện tích
Số cây
Tỉnh/thành
Huyện/quận
Xã/phường
Địa chỉ cụ thể
Giai đoạn hiện tại
Loại đất
Ghi chú
```

### 10.3 Form mùa vụ

Các field nên hiển thị:

```txt
Khu canh tác
Tên mùa vụ
Loại cây trồng
Ngày bắt đầu
Ngày kết thúc dự kiến
Mục tiêu mùa vụ
Ghi chú
```

### 10.4 Form nhật ký canh tác

Các field nên hiển thị:

```txt
Mùa vụ
Loại hoạt động
Ngày thực hiện
Tiêu đề
Mô tả hoạt động
Chi phí liên quan
Hình ảnh minh chứng
Ghi chú
```

### 10.5 Form chi phí

Các field nên hiển thị:

```txt
Mùa vụ
Nhóm chi phí
Số tiền
Ngày phát sinh
Mô tả
Hình thức thanh toán
Ghi chú
```

### 10.6 Form thu hoạch

Các field nên hiển thị:

```txt
Mùa vụ
Ngày thu hoạch
Sản lượng
Đơn vị sản lượng
Giá bán
Người mua
Ghi chú
```

### 10.7 Form chẩn đoán AI

Các field nên hiển thị:

```txt
Loại cây trồng
Khu canh tác
Mùa vụ
Hình ảnh cây trồng
Mô tả triệu chứng
```

Bắt buộc hiển thị cảnh báo:

```txt
Kết quả chẩn đoán từ AI chỉ mang tính tham khảo, không thay thế tư vấn từ chuyên gia nông nghiệp.
```

---

## 11. Table và danh sách dữ liệu

### 11.1 Nguyên tắc bảng

Bảng dùng cho:

* Danh sách khu canh tác.
* Danh sách mùa vụ.
* Nhật ký canh tác.
* Chi phí.
* Thu hoạch.
* Người dùng admin.

Bảng cần có:

* Cột quan trọng.
* Tìm kiếm nếu cần.
* Lọc theo trạng thái hoặc loại cây.
* Nút hành động rõ ràng.
* Phân trang khi dữ liệu nhiều.
* Empty state khi chưa có dữ liệu.

### 11.2 Hành động trong bảng

Các hành động thường dùng:

```txt
Xem
Sửa
Xóa
```

Với hành động xóa:

* Phải có xác nhận trước khi xóa.
* Text xác nhận phải rõ ràng.

Ví dụ:

```txt
Bạn có chắc muốn xóa khu canh tác này không?
```

---

## 12. UI states

Mỗi trang gọi API phải có đầy đủ trạng thái.

### 12.1 Loading state

Hiển thị khi đang tải dữ liệu.

Ví dụ:

```txt
Đang tải dữ liệu...
```

### 12.2 Empty state

Hiển thị khi chưa có dữ liệu.

Ví dụ khu canh tác:

```txt
Chưa có khu canh tác nào. Hãy tạo khu đầu tiên để bắt đầu quản lý mùa vụ.
```

Ví dụ nhật ký:

```txt
Chưa có nhật ký canh tác nào cho mùa vụ này.
```

### 12.3 Error state

Hiển thị khi API lỗi.

Ví dụ:

```txt
Không thể tải dữ liệu. Vui lòng thử lại.
```

### 12.4 Success state

Hiển thị khi thao tác thành công.

Ví dụ:

```txt
Lưu thông tin thành công.
```

### 12.5 Validation state

Hiển thị khi người dùng nhập thiếu hoặc sai.

Ví dụ:

```txt
Vui lòng nhập số tiền hợp lệ.
```

---

## 13. Dashboard farmer

### 13.1 Mục tiêu dashboard

Dashboard của nông dân phải giúp người dùng xem nhanh tình hình canh tác.

Không nên chỉ hiển thị card đẹp nhưng không có ý nghĩa.

### 13.2 Các chỉ số chính

Dashboard farmer nên có:

```txt
Tổng khu canh tác
Mùa vụ đang theo dõi
Tổng chi phí hiện tại
Cảnh báo thời tiết mới
Số lượt chẩn đoán AI
Doanh thu gần nhất
Lợi nhuận gần nhất
```

### 13.3 Khu vực nội dung

Dashboard nên chia thành các khối:

1. Thống kê nhanh.
2. Cảnh báo thời tiết gần đây.
3. Nhật ký canh tác mới nhất.
4. Biểu đồ chi phí theo nhóm.
5. Biểu đồ lời/lỗ theo mùa vụ.
6. Gợi ý việc cần chú ý.

### 13.4 Ví dụ card thống kê

Card nên có:

* Icon nhỏ.
* Tiêu đề.
* Giá trị chính.
* Mô tả phụ.

Ví dụ:

```txt
Tổng chi phí hiện tại
25.000.000đ
Tính trên các mùa vụ đang theo dõi
```

---

## 14. Dashboard admin

### 14.1 Mục tiêu

Dashboard admin giúp quản trị viên xem tổng quan hoạt động hệ thống.

### 14.2 Chỉ số đề xuất

```txt
Tổng người dùng
Tổng khu canh tác
Tổng mùa vụ
Tổng lượt chẩn đoán AI
Tài khoản đang hoạt động
```

### 14.3 Nguyên tắc

* Không hiển thị dữ liệu cá nhân nhạy cảm không cần thiết.
* Không làm admin dashboard quá phức tạp trong MVP.
* Tập trung vào thống kê tổng quan.

---

## 15. Giao diện từng module

### 15.1 Trang đăng nhập

Cần có:

* Logo hoặc tên Nông Trợ AI.
* Email.
* Mật khẩu.
* Nút đăng nhập.
* Link đăng ký.
* Thông báo lỗi khi đăng nhập thất bại.

Text gợi ý:

```txt
Đăng nhập Nông Trợ AI
Quản lý canh tác, chi phí và mùa vụ dễ dàng hơn.
```

---

### 15.2 Trang đăng ký

Cần có:

* Họ tên.
* Email.
* Số điện thoại.
* Mật khẩu.
* Xác nhận mật khẩu nếu cần.
* Nút đăng ký.
* Link quay lại đăng nhập.

---

### 15.3 Trang khu canh tác

Cần có:

* Nút thêm khu canh tác.
* Danh sách khu canh tác.
* Bộ lọc theo loại cây trồng.
* Trạng thái hoạt động/ngừng theo dõi.
* Hành động xem/sửa/xóa.
* Empty state khi chưa có dữ liệu.

Mỗi card hoặc dòng dữ liệu nên hiển thị:

```txt
Tên khu canh tác
Loại cây trồng
Diện tích hoặc số cây
Địa điểm
Giai đoạn hiện tại
Trạng thái
```

---

### 15.4 Trang mùa vụ

Cần có:

* Danh sách mùa vụ.
* Lọc theo khu canh tác.
* Lọc theo trạng thái.
* Ngày bắt đầu.
* Ngày kết thúc dự kiến.
* Trạng thái mùa vụ.
* Nút tạo mùa vụ.

Trạng thái mùa vụ nên hiển thị bằng badge:

```txt
Đang chuẩn bị
Đang canh tác
Đã thu hoạch
Đã kết thúc
Đã hủy
```

---

### 15.5 Trang nhật ký canh tác

Cần có:

* Danh sách nhật ký.
* Bộ lọc theo mùa vụ.
* Bộ lọc theo loại hoạt động.
* Bộ lọc theo ngày.
* Nút thêm nhật ký.
* Hỗ trợ hình ảnh nếu có.

Loại hoạt động hiển thị bằng tiếng Việt:

```txt
Tưới nước
Bón phân
Phun thuốc
Làm cỏ
Kiểm tra sâu bệnh
Thu hoạch
Khác
```

---

### 15.6 Trang chi phí

Cần có:

* Tổng chi phí.
* Danh sách chi phí.
* Biểu đồ chi phí theo nhóm.
* Lọc theo mùa vụ.
* Lọc theo nhóm chi phí.
* Nút thêm chi phí.

Nhóm chi phí hiển thị bằng tiếng Việt:

```txt
Giống cây / hạt giống
Phân bón
Thuốc bảo vệ thực vật
Nhân công
Máy móc
Tưới tiêu
Vận chuyển
Chi phí khác
```

---

### 15.7 Trang thời tiết và cảnh báo

Trang này không chỉ hiển thị số liệu thời tiết.

Cần hiển thị:

```txt
Nhiệt độ
Độ ẩm
Khả năng mưa
Tốc độ gió
Tình trạng thời tiết
Cảnh báo nông vụ
Gợi ý hành động
```

Ví dụ cảnh báo:

```txt
Khả năng mưa cao, không nên phun thuốc trong hôm nay.
```

```txt
Độ ẩm cao, cần theo dõi nguy cơ nấm bệnh.
```

```txt
Gió mạnh, hạn chế phun thuốc để tránh thuốc bị bay lệch.
```

---

### 15.8 Trang chẩn đoán AI

Cần có:

* Khu vực upload ảnh.
* Chọn loại cây trồng.
* Chọn khu canh tác/mùa vụ nếu có.
* Nhập mô tả triệu chứng.
* Nút chẩn đoán.
* Kết quả chẩn đoán.
* Lịch sử chẩn đoán.
* Disclaimer bắt buộc.

Kết quả nên hiển thị:

```txt
Vấn đề nghi ngờ
Mức độ nghiêm trọng
Nguyên nhân có thể
Hành động khuyến nghị
Mức độ tin cậy nếu có
```

Disclaimer bắt buộc:

```txt
Kết quả chẩn đoán từ AI chỉ mang tính tham khảo, không thay thế tư vấn từ chuyên gia nông nghiệp.
```

Không nên hiển thị AI như một kết luận chắc chắn tuyệt đối.

---

### 15.9 Trang thu hoạch

Cần có:

* Nút thêm thu hoạch.
* Danh sách lần thu hoạch.
* Tổng sản lượng.
* Tổng doanh thu.
* Giá bán trung bình.
* Lọc theo mùa vụ.

Mỗi dòng thu hoạch nên có:

```txt
Ngày thu hoạch
Sản lượng
Đơn vị
Giá bán
Doanh thu
Ghi chú
```

---

### 15.10 Trang báo cáo mùa vụ

Cần có:

* Chọn mùa vụ.
* Tổng chi phí.
* Tổng doanh thu.
* Lợi nhuận hoặc lỗ.
* Biểu đồ chi phí theo nhóm.
* Danh sách thu hoạch.
* Nút xuất Excel.
* Nút xuất PDF.

Kết quả lời/lỗ nên rõ ràng:

```txt
Có lời
Bị lỗ
Hòa vốn
```

Công thức hiển thị trong phần báo cáo:

```txt
Lợi nhuận = Tổng doanh thu - Tổng chi phí
```

---

## 16. Modal và confirm dialog

### 16.1 Modal

Modal dùng cho:

* Tạo nhanh dữ liệu.
* Sửa dữ liệu.
* Xem chi tiết ngắn.
* Xác nhận thao tác.

Modal không nên quá dài. Với form lớn, nên dùng trang riêng thay vì modal.

### 16.2 Confirm dialog

Dùng cho hành động nguy hiểm:

* Xóa khu canh tác.
* Xóa mùa vụ.
* Xóa nhật ký.
* Xóa chi phí.
* Xóa thu hoạch.

Ví dụ nội dung:

```txt
Bạn có chắc muốn xóa dữ liệu này không? Hành động này không thể hoàn tác.
```

---

## 17. Toast và thông báo

### 17.1 Success toast

Ví dụ:

```txt
Tạo khu canh tác thành công.
Cập nhật thông tin thành công.
Xóa dữ liệu thành công.
```

### 17.2 Error toast

Ví dụ:

```txt
Không thể lưu dữ liệu. Vui lòng thử lại.
Bạn không có quyền thực hiện thao tác này.
Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.
```

### 17.3 Warning toast

Ví dụ:

```txt
Vui lòng kiểm tra lại thông tin trước khi lưu.
```

---

## 18. Biểu đồ

### 18.1 Thư viện

Dùng:

```txt
Recharts
```

### 18.2 Biểu đồ nên có

Dashboard và báo cáo có thể dùng:

* Bar chart cho chi phí theo nhóm.
* Line chart cho doanh thu/lợi nhuận theo mùa vụ.
* Pie chart hoặc donut chart cho phân bổ chi phí.
* Simple statistic cards cho số liệu chính.

### 18.3 Nguyên tắc biểu đồ

* Biểu đồ phải có nhãn rõ ràng.
* Không dùng quá nhiều biểu đồ trong một trang.
* Không dùng màu gây khó đọc.
* Biểu đồ phải giải thích được khi bảo vệ.
* Không hiển thị biểu đồ nếu chưa có dữ liệu; dùng empty state.

---

## 19. Accessibility và usability

### 19.1 Dễ thao tác

* Nút đủ lớn.
* Khoảng cách giữa các thành phần hợp lý.
* Không dùng icon làm hành động duy nhất nếu người dùng khó hiểu.
* Có text đi kèm icon quan trọng.

### 19.2 Dễ đọc

* Độ tương phản tốt.
* Font không quá nhỏ.
* Không dùng đoạn văn quá dài trong card.
* Bảng có khoảng cách dòng hợp lý.

### 19.3 Dễ hiểu

* Thông báo lỗi phải nói rõ vấn đề.
* Empty state nên hướng dẫn bước tiếp theo.
* Form nên chia nhóm field nếu nhiều thông tin.
* Không dùng thuật ngữ kỹ thuật với người dùng cuối.

---

## 20. Quy tắc frontend implementation

### 20.1 Công nghệ

Frontend sử dụng:

```txt
ReactJS
Vite
Tailwind CSS
React Router
Axios
Recharts
```

### 20.2 Cấu trúc thư mục frontend

Cấu trúc đề xuất:

```txt
frontend/
├── src/
│   ├── assets/
│   ├── components/
│   │   ├── common/
│   │   ├── forms/
│   │   ├── layout/
│   │   └── dashboard/
│   ├── features/
│   ├── hooks/
│   ├── layouts/
│   ├── pages/
│   ├── routes/
│   ├── services/
│   ├── utils/
│   ├── App.jsx
│   ├── main.jsx
│   └── index.css
```

### 20.3 Nguyên tắc code frontend

* Dùng React functional components.
* Dùng Tailwind CSS thống nhất.
* API call nên đặt trong `services/`.
* Logic dùng lại nên đặt trong `hooks/` hoặc `utils/`.
* Component không nên quá dài.
* Không hardcode API base URL trực tiếp trong nhiều file.
* Không lưu token hoặc dữ liệu nhạy cảm bừa bãi.
* Không để UI bị crash khi API lỗi.

---

## 21. Quy tắc nội dung tiếng Việt

### 21.1 Text nên dùng

Một số text chuẩn:

```txt
Đang tải dữ liệu...
Chưa có dữ liệu.
Không thể tải dữ liệu. Vui lòng thử lại.
Lưu thông tin thành công.
Tạo mới thành công.
Cập nhật thành công.
Xóa thành công.
Bạn không có quyền truy cập dữ liệu này.
Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.
```

### 21.2 Label nên dùng

```txt
Tên khu canh tác
Loại cây trồng
Diện tích
Đơn vị diện tích
Số cây
Địa điểm
Ngày bắt đầu
Ngày kết thúc
Trạng thái
Ghi chú
Số tiền
Sản lượng
Giá bán
Tổng doanh thu
Tổng chi phí
Lợi nhuận
```

---

## 22. Những điều không nên làm

Không nên:

* Biến giao diện thành website bán hàng.
* Thêm giỏ hàng, thanh toán, giao hàng.
* Dùng quá nhiều gradient.
* Dùng quá nhiều animation.
* Dùng text tiếng Anh cho người dùng cuối.
* Hiển thị field kỹ thuật như `ownerId`, `cropSeasonId`.
* Tạo dashboard không liên quan nông nghiệp.
* Tạo form quá dài mà không chia nhóm.
* Xóa dữ liệu mà không xác nhận.
* Bỏ qua trạng thái loading/empty/error.
* Hiển thị kết quả AI như kết luận tuyệt đối.

---

## 23. Tiêu chí đánh giá giao diện đạt yêu cầu

Giao diện được xem là đạt khi:

* Người dùng dễ hiểu chức năng chính.
* Các module quản lý canh tác hiển thị rõ ràng.
* Form nhập liệu dễ dùng.
* Dashboard có số liệu thực tế.
* Có loading, empty, error, success state.
* Text hiển thị bằng tiếng Việt.
* Không có chức năng ngoài phạm vi đề tài.
* Giao diện đủ hiện đại để demo đồ án.
* Người làm đồ án có thể giải thích từng màn hình khi bảo vệ.

---

## 24. Ghi chú cập nhật

Khi thay đổi giao diện hoặc thêm màn hình mới, cần cập nhật tài liệu này nếu thay đổi ảnh hưởng đến:

* Layout chính.
* Menu điều hướng.
* Component dùng chung.
* Dashboard.
* Form nhập liệu.
* Cách hiển thị dữ liệu.
* Trạng thái UI.
* Quy tắc màu sắc hoặc nội dung.

Tài liệu này là cơ sở để Antigravity triển khai frontend đúng hướng và nhất quán với phạm vi đồ án.

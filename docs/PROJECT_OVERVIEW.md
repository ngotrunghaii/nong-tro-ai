# Tổng quan Dự án (Project Overview)

## 1. Thông tin chung
- **Tên dự án**: Nông Trợ AI
- **Tên đề tài đầy đủ**: Thiết kế và xây dựng hệ thống website hỗ trợ quản lý canh tác cho hộ nông dân đa cây trồng.

## 2. Mục tiêu dự án
Xây dựng một hệ thống phần mềm quản lý nông nghiệp dễ sử dụng, cung cấp các công cụ giúp hộ nông dân số hóa quy trình canh tác, quản lý hiệu quả chi phí, tối ưu hóa năng suất và ứng dụng trí tuệ nhân tạo (AI) trong chẩn đoán sâu bệnh.

## 3. Vấn đề thực tế cần giải quyết
- Nông dân thường ghi chép sổ sách thủ công, dễ thất lạc và khó thống kê lỗ lãi cuối vụ.
- Khó khăn trong việc theo dõi thời tiết chính xác tại vị trí vườn để sắp xếp công việc canh tác (như tránh phun thuốc trước khi mưa).
- Thiếu công cụ hỗ trợ nhận diện sâu bệnh nhanh chóng ngay tại vườn, dẫn đến xử lý chậm trễ hoặc dùng sai thuốc.

## 4. Đối tượng người dùng
- Hộ nông dân sản xuất nhỏ và vừa.
- Người quản lý trang trại hoặc người trực tiếp canh tác đa cây trồng (Lúa, Mì/Sắn, Bắp, Sầu riêng,...).

## 5. Phạm vi hệ thống
Hệ thống tập trung vào việc quản lý canh tác nội bộ (nhật ký, chi phí, thu hoạch, thời tiết, chẩn đoán AI) từ lúc xuống giống đến lúc thu hoạch để xuất báo cáo tài chính.

### Các module chính:
1. **Đăng ký/đăng nhập**: Xác thực và quản lý tài khoản người dùng bảo mật.
2. **Tổng quan (Dashboard)**: Xem nhanh KPI, tình trạng khu canh tác, cảnh báo thời tiết và các hoạt động gần đây.
3. **Khu canh tác**: Quản lý vị trí (tọa độ), diện tích, loại cây trồng.
4. **Chi phí & Thu hoạch**: Ghi nhận chi phí vật tư, nhân công và doanh thu bán nông sản.
5. **Nhật ký canh tác**: Ghi chép các hoạt động chăm sóc hằng ngày (bón phân, làm cỏ, tưới nước, phun thuốc).
6. **Thời tiết**: Xem dự báo thời tiết theo tọa độ khu canh tác và nhận cảnh báo/gợi ý hành động.
7. **Chẩn đoán AI**: Ứng dụng AI Vision (Gemini) để nhận diện sâu bệnh qua ảnh chụp, đưa ra gợi ý xử lý tạm thời.
8. **Báo cáo**: Tổng hợp hiệu quả mùa vụ, doanh thu, lợi nhuận, xuất file PDF báo cáo quản lý.
9. **Hướng dẫn sử dụng**: Cung cấp tài liệu HDSD tích hợp trực tiếp trên web.
10. **Chatbot trợ lý**: Cửa sổ chat trả lời nhanh các thao tác sử dụng hệ thống.

### Những chức năng KHÔNG thuộc phạm vi hiện tại (Out of Scope):
- Admin nâng cao phân quyền phức tạp (Role-based access cho nhiều cấp độ nhân viên).
- Thanh toán trực tuyến (Online Payment).
- Sàn thương mại điện tử (Marketplace) hay Quản lý kho, chuỗi cung ứng.
- Khẳng định y khoa/khoa học thay thế hoàn toàn cho chuyên gia/kỹ sư nông nghiệp.

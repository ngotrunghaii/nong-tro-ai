# API Specification (Đặc tả API)

Tài liệu này mô tả cấu trúc chung và các RESTful API chính của dự án Nông Trợ AI. (Lưu ý: Xem source code tại `backend/src/routes` và `controllers` để biết tham số chính xác nhất).

## 1. Response Format Chung
Hệ thống sử dụng cấu trúc JSON trả về thống nhất cho mọi API:

### Thành công
```json
{
  "success": true,
  "message": "Mô tả hành động thành công",
  "data": { ... } // Chứa object hoặc mảng dữ liệu (items, pagination)
}
```

### Lỗi
```json
{
  "success": false,
  "message": "Mô tả lỗi thân thiện với người dùng",
  "errors": [ ... ] // (Optional) Mảng chi tiết lỗi cho mục đích debug/validate
}
```

## 2. Quy tắc Xác thực (Authentication)
- Các API không công khai yêu cầu phải có Header: `Authorization: Bearer <JWT_TOKEN>`.
- Token lấy được từ API Login.
- API sẽ trả về lỗi `401 Unauthorized` nếu không có token hoặc token sai/hết hạn.

## 3. Danh sách API chính

### 3.1. Auth APIs
- `POST /api/auth/register`: Đăng ký tài khoản mới.
- `POST /api/auth/login`: Xác thực và lấy JWT Token.
- `GET /api/auth/me`: Lấy thông tin user hiện tại (Dùng token).

### 3.2. Dashboard & Overview APIs
- `GET /api/dashboard/overview`: Lấy thống kê tổng hợp (KPI, cảnh báo, hoạt động gần đây) cho trang chủ Tổng quan.

### 3.3. Cultivation Area APIs (Khu canh tác)
- `GET /api/cultivation-areas`: Lấy danh sách khu canh tác của user.
- `POST /api/cultivation-areas`: Tạo khu canh tác mới (có truyền vĩ độ, kinh độ).
- `GET /api/cultivation-areas/:id`: Lấy chi tiết một khu.
- `PUT /api/cultivation-areas/:id`: Cập nhật thông tin khu.
- `DELETE /api/cultivation-areas/:id`: Xóa (soft-delete) khu canh tác.

### 3.4. Expense & Harvest APIs (Chi phí và Thu hoạch)
*Được thiết kế dưới dạng Sub-resource của Cultivation Area.*
- `GET /api/cultivation-areas/:id/expenses`: Lấy danh sách chi phí của 1 khu.
- `POST /api/cultivation-areas/:id/expenses`: Tạo ghi nhận chi phí.
- `PUT` / `PATCH .../archive`: Sửa hoặc xóa mềm chi phí.
- `GET /api/cultivation-areas/:id/harvests`: Lấy danh sách thu hoạch của 1 khu.
- `POST /api/cultivation-areas/:id/harvests`: Tạo ghi nhận thu hoạch.
- `PUT` / `PATCH .../archive`: Sửa hoặc xóa mềm thu hoạch.

### 3.5. Farming Log APIs (Nhật ký canh tác)
- `GET /api/cultivation-areas/:id/farming-logs`: Lấy danh sách nhật ký.
- `POST /api/cultivation-areas/:id/farming-logs`: Tạo nhật ký (hỗ trợ multipart/form-data để upload ảnh lên Cloudinary).
- `PUT` / `PATCH .../archive`: Sửa hoặc xóa mềm nhật ký.

### 3.6. Weather APIs (Thời tiết & Khuyến cáo canh tác)
- `GET /api/weather/forecast`: Lấy dự báo thời tiết chi tiết (thời tiết hiện tại, dự báo 5–7 ngày, chuỗi 24 giờ, chỉ số rủi ro tổng hợp `riskLevel` và danh sách khuyến cáo canh tác thông minh). Hỗ trợ query params: `cultivationAreaId`, `lat`, `lng` (từ GPS), `q`, `location`, `province`, `district`. Có cơ chế Fallback Mock data thông minh khi thiếu API key hoặc API bên ngoài lỗi, và trả về thông báo 404 thân thiện khi không tìm thấy địa danh.
- `GET /api/weather/popular-locations`: Lấy danh mục các tỉnh thành và trung tâm nông nghiệp gợi ý.
- `GET /api/weather/overview`: (Tương thích ngược) Lấy dữ liệu thời tiết tổng quan.
- `GET /api/weather/area/:areaId`: (Tương thích ngược) Lấy dữ liệu thời tiết theo khu canh tác cụ thể.

### 3.7. AI Diagnosis APIs (Chẩn đoán sâu bệnh)
- `GET /api/ai-diagnosis`: Lấy lịch sử chẩn đoán của user.
- `POST /api/ai-diagnosis`: Gửi tối đa 3 ảnh và mô tả triệu chứng. Backend sẽ gọi Cloudinary lưu ảnh, sau đó gọi Gemini AI phân tích bệnh. Trả về kết quả chẩn đoán, tỉ lệ tin cậy và gợi ý xử lý.
- `GET /api/ai-diagnosis/health`: Endpoint kiểm tra trạng thái khả dụng của Gemini AI.
- `PATCH /api/ai-diagnosis/:id/archive`: Xóa mềm lịch sử chẩn đoán.

### 3.8. Report APIs (Báo cáo)
- `GET /api/reports/overview`: Lấy dữ liệu thống kê tài chính chi tiết (doanh thu, chi phí, lợi nhuận) cho trang báo cáo theo thời gian và khu vực.

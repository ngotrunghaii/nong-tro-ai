# Database Schema (Thiết kế Cơ sở Dữ liệu)

Dự án Nông Trợ AI sử dụng MongoDB (NoSQL) và Mongoose ODM.
Tài liệu này tổng hợp cấu trúc các Collection chính và các quy tắc quan trọng.

## 1. Quy tắc chung
- Tất cả các collection (ngoại trừ User) đều có field `user` (ObjectId) tham chiếu tới bảng User. Việc này phục vụ truy vấn User-Owned Data (User chỉ được thao tác trên dữ liệu do chính họ tạo ra).
- Hệ thống ưu tiên **Soft Delete** (Xóa mềm) bằng cách sử dụng trường `archivedAt` (kiểu Date). Truy vấn danh sách mặc định luôn có điều kiện `archivedAt: null`.
- Các Collection đều có `timestamps: true` (tự sinh `createdAt`, `updatedAt`).

## 2. Các Model chính

### 2.1. User
Lưu trữ thông tin người dùng và định danh đăng nhập.
- `fullName` (String)
- `email` (String, unique)
- `password` (String, bcrypt hashed)
- `role` (String, enum: user/admin)

### 2.2. CultivationArea (Khu canh tác)
Đại diện cho mảnh vườn, mảnh ruộng. Là trung tâm để gắn kết chi phí, nhật ký.
- `user` (ObjectId, ref: User)
- `name` (String): Tên khu
- `cropType` (String, enum: rice, cassava, corn, durian...): Loại cây trồng
- `areaSize` (Number): Diện tích
- `location` (String): Địa chỉ mô tả
- `latitude`, `longitude` (Number): Tọa độ phục vụ tra cứu thời tiết

### 2.3. Expense (Chi phí)
Ghi nhận các khoản chi (tiền ra).
- `user` (ObjectId)
- `cultivationArea` (ObjectId)
- `expenseDate` (Date)
- `expenseType` (String, enum: seed, fertilizer, pesticide, labor, equipment, other)
- `amount` (Number): Tổng tiền
- `quantity`, `unit`, `note` (String/Number)

### 2.4. Harvest (Thu hoạch)
Ghi nhận doanh thu (tiền vào).
- `user` (ObjectId)
- `cultivationArea` (ObjectId)
- `harvestDate` (Date)
- `quantity` (Number): Sản lượng
- `unit` (String)
- `pricePerUnit` (Number): Đơn giá
- `totalRevenue` (Number): Tổng thu (Thường tự tính toán)
- `quality`, `buyer`, `note` (String)

### 2.5. FarmingLog (Nhật ký canh tác)
Ghi chép hoạt động hằng ngày.
- `user` (ObjectId)
- `cultivationArea` (ObjectId)
- `activityType` (String, enum: watering, fertilizing, weeding, pest_control, harvesting, observation, other)
- `activityDate` (Date)
- `content` (String): Chi tiết công việc
- `images`: Mảng Object lưu metadata ảnh (publicId, secureUrl từ Cloudinary).

### 2.6. AiDiagnosis (Chẩn đoán AI)
Lưu lịch sử chẩn đoán sâu bệnh từ hệ thống AI Vision.
- `user` (ObjectId)
- `cultivationArea` (ObjectId, optional)
- `images` (Array): URL và publicId ảnh chụp cây trồng.
- `symptoms` (String): Ghi chú triệu chứng của nông dân.
- `mainDiagnosis` (Object): Tên bệnh, độ tin cậy (`confidence`), mức độ nghiêm trọng (`severity`).
- `diseaseCandidates` (Array): Các khả năng dự đoán khác.
- `recommendations` (Array): Gợi ý xử lý.
- `source` (String, enum: ai-vision, ai-unavailable).

## 3. Quản lý Ảnh (Cloudinary + MongoDB)
- **MongoDB** KHÔNG lưu file ảnh trực tiếp dưới dạng Base64 hay Binary.
- MongoDB chỉ lưu siêu dữ liệu (`publicId`, `url/secureUrl`) được trả về từ dịch vụ **Cloudinary**.
- Khi tạo nhật ký hoặc chẩn đoán AI, Backend nhận file qua `multer`, upload lên Cloudinary, và ghi URL vào Database. Khi xóa bản ghi, cần xóa file ảnh trên Cloudinary qua `publicId`.

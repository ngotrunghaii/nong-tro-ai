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

### 2.3. Season (Mùa vụ canh tác)
Đại diện cho một mùa vụ cụ thể của một khu canh tác.
- `user` (ObjectId, ref: User)
- `cultivationArea` (ObjectId, ref: CultivationArea)
- `name` (String): Tên mùa vụ (ví dụ: Mùa vụ Đông Xuân 2026)
- `cropType` (String): Loại cây trồng trong vụ
- `seasonCode` (String, optional): Mã mùa vụ
- `startDate` (Date): Ngày bắt đầu vụ
- `expectedEndDate` (Date): Ngày dự kiến kết thúc vụ
- `actualEndDate` (Date, optional): Ngày kết thúc thực tế
- `status` (String, enum: planned, active, completed, cancelled)
- `expectedYield` (Number): Sản lượng kỳ vọng
- `yieldUnit` (String, default: kg)
- `estimatedBudget` (Number): Dự toán ngân sách vụ
- `note` (String): Ghi chú

### 2.4. Expense (Chi phí)
Ghi nhận các khoản chi (tiền ra).
- `user` (ObjectId, ref: User)
- `cultivationArea` (ObjectId, ref: CultivationArea)
- `season` (ObjectId, ref: Season, optional): Liên kết mùa vụ
- `title` (String): Tiêu đề chi phí
- `category` (String, enum: fertilizer, pesticide, seed, labor, irrigation, fuel, equipment, rent, maintenance, transport, other)
- `amount` (Number): Số tiền chi (VND)
- `expenseDate` (Date): Ngày chi
- `paymentStatus` (String, enum: paid, pending)
- `paymentMethod` (String, enum: cash, bank_transfer, other)
- `supplier` (String): Nhà cung cấp / người nhận
- `note` (String): Ghi chú

### 2.5. Harvest (Thu hoạch)
Ghi nhận doanh thu (tiền vào).
- `user` (ObjectId, ref: User)
- `cultivationArea` (ObjectId, ref: CultivationArea)
- `season` (ObjectId, ref: Season, optional): Liên kết mùa vụ
- `title` (String): Tiêu đề đợt thu hoạch
- `harvestDate` (Date): Ngày thu hoạch
- `quantity` (Number): Sản lượng thu hoạch
- `unit` (String, enum: kg, ton, quintal, bag, piece, other): Đơn vị tính
- `unitPrice` (Number): Đơn giá bán
- `totalRevenue` (Number): Tổng doanh thu (`quantity * unitPrice`)
- `buyer` (String): Thương lái / người mua
- `quality` (String, enum: excellent, good, average, poor, unknown)
- `paymentStatus` (String, enum: paid, pending)
- `note` (String): Ghi chú

### 2.6. FarmingLog (Nhật ký canh tác)
Ghi chép hoạt động hằng ngày.
- `user` (ObjectId, ref: User)
- `cultivationArea` (ObjectId, ref: CultivationArea)
- `season` (ObjectId, ref: Season, optional): Liên kết mùa vụ
- `activityType` (String, enum: fertilizer, watering, pesticide, pest_check, weeding, harvest, note, other)
- `activityDate` (Date): Ngày thực hiện
- `content` (String): Chi tiết công việc
- `performer` (String): Người thực hiện
- `images`: Mảng Object lưu metadata ảnh (`publicId`, `url`, `secureUrl`, `width`, `height`, `format` từ Cloudinary).
- `note` (String): Ghi chú

### 2.7. AiDiagnosis (Chẩn đoán AI)
Lưu lịch sử chẩn đoán sâu bệnh từ hệ thống AI Vision.
- `user` (ObjectId)
- `cultivationArea` (ObjectId, optional)
- `images` (Array): URL và publicId ảnh chụp cây trồng.
- `symptoms` (String): Ghi chú triệu chứng của nông dân.
- `mainDiagnosis` (Object): Tên bệnh, độ tin cậy (`confidence`), mức độ nghiêm trọng (`severity`).
- `diseaseCandidates` (Array): Các khả năng dự đoán khác.
- `recommendations` (Array): Gợi ý xử lý.
- `source` (String, enum: ai-vision, ai-unavailable).

### 2.8. Feedback (Phản hồi) – trạng thái thông báo
Thông báo được suy ra từ chính bản ghi phản hồi, không có collection riêng. Ba trường sau chỉ dùng nội bộ, không xuất ra API:
- `seenByAdmins` (Array ObjectId): các admin đã đọc phản hồi. Bản ghi cũ không có trường này nên không tạo thông báo; không cần migration.
- `repliedAt` (Date): lần trả lời gần nhất của admin.
- `replySeenAt` (Date): lúc người gửi đọc lần trả lời đó; `null` là chưa đọc.
- Chỉ mục: `{ user: 1, repliedAt: -1 }` và `{ createdAt: -1 }`.

## 3. Quản lý Ảnh (Cloudinary + MongoDB)
- **MongoDB** KHÔNG lưu file ảnh trực tiếp dưới dạng Base64 hay Binary.
- MongoDB chỉ lưu siêu dữ liệu (`publicId`, `url/secureUrl`) được trả về từ dịch vụ **Cloudinary**.
- Khi tạo nhật ký hoặc chẩn đoán AI, Backend nhận file qua `multer`, upload lên Cloudinary, và ghi URL vào Database. Khi xóa bản ghi, cần xóa file ảnh trên Cloudinary qua `publicId`.

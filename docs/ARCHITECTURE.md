# ARCHITECTURE - Nông Trợ AI

## 1. Tổng quan kiến trúc

### 1.1 Tên hệ thống

**Nông Trợ AI**

### 1.2 Tên đề tài

**Thiết kế và xây dựng hệ thống web hỗ trợ quản lý canh tác cho hộ nông dân đa cây trồng**

### 1.3 Mục tiêu kiến trúc

Hệ thống được thiết kế theo kiến trúc web client-server, tách biệt giữa frontend, backend và database nhằm đảm bảo dễ phát triển, dễ bảo trì và phù hợp với phạm vi đồ án tốt nghiệp.

Kiến trúc cần đáp ứng các yêu cầu:

* Dễ hiểu và dễ giải thích khi bảo vệ khóa luận.
* Phù hợp với hệ thống web fullstack.
* Hỗ trợ mở rộng thêm module trong tương lai.
* Tách rõ giao diện, xử lý nghiệp vụ và lưu trữ dữ liệu.
* Bảo vệ dữ liệu người dùng theo tài khoản.
* Hỗ trợ tích hợp dịch vụ bên ngoài như AI, thời tiết và lưu ảnh.

---

## 2. Mô hình kiến trúc tổng thể

Hệ thống sử dụng mô hình 3 lớp chính:

```txt
Client / Frontend
        ↓
Backend REST API
        ↓
Database / External Services
```

### 2.1 Frontend

Frontend là phần giao diện người dùng, chạy trên trình duyệt.

Công nghệ sử dụng:

* ReactJS
* Vite
* Tailwind CSS
* React Router
* Axios
* Recharts

Nhiệm vụ chính:

* Hiển thị giao diện cho nông dân và quản trị viên.
* Gửi request đến backend API.
* Nhận dữ liệu từ backend và hiển thị cho người dùng.
* Xử lý form nhập liệu.
* Hiển thị dashboard, biểu đồ, cảnh báo và báo cáo.
* Quản lý trạng thái đăng nhập ở phía client.

---

### 2.2 Backend

Backend là phần xử lý nghiệp vụ và cung cấp REST API cho frontend.

Công nghệ sử dụng:

* Node.js
* Express.js
* MongoDB
* Mongoose
* JWT
* Multer
* Bcrypt
* Cloudinary SDK
* ExcelJS
* PDFKit hoặc Puppeteer

Nhiệm vụ chính:

* Xử lý đăng ký, đăng nhập và phân quyền.
* Cung cấp API cho các module quản lý canh tác.
* Xử lý logic nghiệp vụ như tính chi phí, doanh thu, lời/lỗ.
* Kiểm tra quyền sở hữu dữ liệu của người dùng.
* Tích hợp AI API để hỗ trợ chẩn đoán sâu bệnh.
* Tích hợp Weather API để lấy dữ liệu thời tiết.
* Tích hợp Cloudinary để lưu hình ảnh.
* Tạo báo cáo Excel/PDF.
* Trả dữ liệu cho frontend theo định dạng thống nhất.

---

### 2.3 Database

Database dùng để lưu trữ dữ liệu chính của hệ thống.

Công nghệ sử dụng:

* MongoDB
* Mongoose ODM

Dữ liệu chính bao gồm:

* Người dùng
* Khu canh tác
* Mùa vụ
* Nhật ký canh tác
* Chi phí
* Chẩn đoán sâu bệnh
* Thời tiết/cảnh báo
* Thu hoạch
* Báo cáo mùa vụ
* Dữ liệu quản trị cơ bản

---

### 2.4 External Services

Hệ thống có thể tích hợp các dịch vụ bên ngoài:

| Dịch vụ                         | Mục đích                                                |
| ------------------------------- | ------------------------------------------------------- |
| Cloudinary                      | Lưu trữ hình ảnh nhật ký và hình ảnh chẩn đoán sâu bệnh |
| Gemini API hoặc OpenAI API      | Hỗ trợ phân tích hình ảnh và triệu chứng cây trồng      |
| OpenWeather API hoặc WeatherAPI | Lấy dữ liệu thời tiết theo địa điểm khu canh tác        |
| MongoDB Atlas                   | Lưu trữ database trên cloud                             |
| Vercel                          | Deploy frontend                                         |
| Render                          | Deploy backend                                          |

---

## 3. Công nghệ sử dụng

### 3.1 Frontend Stack

```txt
ReactJS + Vite + Tailwind CSS
```

Lý do lựa chọn:

* ReactJS phù hợp xây dựng giao diện web hiện đại.
* Vite giúp khởi tạo và chạy project nhanh.
* Tailwind CSS giúp thiết kế giao diện nhanh, nhất quán.
* React Router hỗ trợ điều hướng nhiều trang.
* Axios hỗ trợ gọi API.
* Recharts hỗ trợ biểu đồ thống kê trong dashboard.

---

### 3.2 Backend Stack

```txt
Node.js + Express.js + MongoDB
```

Lý do lựa chọn:

* Node.js phù hợp với hệ sinh thái JavaScript fullstack.
* Express.js đơn giản, dễ học, phù hợp đồ án tốt nghiệp.
* MongoDB linh hoạt với dữ liệu nhiều module.
* Mongoose hỗ trợ định nghĩa schema và thao tác dữ liệu rõ ràng.
* JWT phù hợp xác thực API.
* Bcrypt dùng để mã hóa mật khẩu.

---

### 3.3 External Integration Stack

```txt
Cloudinary + AI API + Weather API
```

Lý do lựa chọn:

* Cloudinary giúp lưu ảnh an toàn hơn so với lưu trực tiếp trong source code.
* AI API giúp xây dựng tính năng hỗ trợ chẩn đoán sâu bệnh.
* Weather API giúp tạo cảnh báo nông vụ theo thời tiết.
* Các API bên ngoài được gọi từ backend để bảo vệ API key.

---

## 4. Kiến trúc thư mục dự án

Cấu trúc thư mục tổng thể:

```txt
nong-tro-ai/
├── .agents/
│   ├── rules/
│   │   └── GEMINI.md
│   └── skills/
│       ├── write-docs/
│       ├── plan-feature/
│       ├── build-feature/
│       ├── api-design/
│       ├── frontend-ui/
│       └── code-review/
│
├── docs/
│   ├── PRD.md
│   ├── ARCHITECTURE.md
│   ├── DATABASE.md
│   ├── API_SPEC.md
│   ├── UI_DESIGN.md
│   └── CHANGELOG.md
│
├── frontend/
│   └── ...
│
├── backend/
│   └── ...
│
├── .gitignore
├── .env.example
└── README.md
```

---

## 5. Kiến trúc frontend

### 5.1 Cấu trúc thư mục frontend đề xuất

```txt
frontend/
├── public/
│
├── src/
│   ├── assets/
│   ├── components/
│   │   ├── common/
│   │   ├── forms/
│   │   ├── layout/
│   │   └── dashboard/
│   │
│   ├── features/
│   │   ├── auth/
│   │   ├── cultivation-areas/
│   │   ├── crop-seasons/
│   │   ├── farming-diaries/
│   │   ├── costs/
│   │   ├── weather-alerts/
│   │   ├── diagnoses/
│   │   ├── harvests/
│   │   ├── reports/
│   │   └── admin/
│   │
│   ├── hooks/
│   ├── layouts/
│   ├── pages/
│   ├── routes/
│   ├── services/
│   ├── utils/
│   ├── App.jsx
│   ├── main.jsx
│   └── index.css
│
├── package.json
├── vite.config.js
└── tailwind.config.js
```

---

### 5.2 Vai trò các thư mục frontend

| Thư mục              | Vai trò                                    |
| -------------------- | ------------------------------------------ |
| `assets/`            | Lưu hình ảnh, icon, tài nguyên tĩnh        |
| `components/common/` | Component dùng lại như Button, Card, Modal |
| `components/forms/`  | Component liên quan đến form               |
| `components/layout/` | Header, Sidebar, MainLayout                |
| `features/`          | Code theo từng module nghiệp vụ            |
| `hooks/`             | Custom hooks dùng lại                      |
| `layouts/`           | Layout chính cho farmer/admin              |
| `pages/`             | Các trang route-level                      |
| `routes/`            | Cấu hình route                             |
| `services/`          | Hàm gọi API bằng Axios                     |
| `utils/`             | Hàm tiện ích như format tiền, format ngày  |

---

### 5.3 Nguyên tắc frontend

* Giao diện dùng tiếng Việt cho người dùng cuối.
* Không hiển thị tên kỹ thuật như `ownerId`, `cropType`, `seasonId`.
* Mỗi trang phải có loading, empty, error và success state.
* Component nên nhỏ, dễ đọc, dễ tái sử dụng.
* Không tạo design system quá phức tạp ở giai đoạn đầu.
* UI phải phù hợp với nông dân, dễ nhìn và dễ thao tác.

---

## 6. Kiến trúc backend

### 6.1 Cấu trúc thư mục backend đề xuất

```txt
backend/
├── src/
│   ├── config/
│   │   ├── db.js
│   │   ├── cloudinary.js
│   │   └── env.js
│   │
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── cultivationAreaController.js
│   │   ├── cropSeasonController.js
│   │   ├── farmingDiaryController.js
│   │   ├── costController.js
│   │   ├── weatherController.js
│   │   ├── diagnosisController.js
│   │   ├── harvestController.js
│   │   ├── reportController.js
│   │   └── adminController.js
│   │
│   ├── middleware/
│   │   ├── authMiddleware.js
│   │   ├── adminMiddleware.js
│   │   ├── errorMiddleware.js
│   │   └── uploadMiddleware.js
│   │
│   ├── models/
│   │   ├── User.js
│   │   ├── CultivationArea.js
│   │   ├── CropSeason.js
│   │   ├── FarmingDiary.js
│   │   ├── FarmingCost.js
│   │   ├── WeatherAlert.js
│   │   ├── Diagnosis.js
│   │   ├── Harvest.js
│   │   └── SeasonReport.js
│   │
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── cultivationAreaRoutes.js
│   │   ├── cropSeasonRoutes.js
│   │   ├── farmingDiaryRoutes.js
│   │   ├── costRoutes.js
│   │   ├── weatherRoutes.js
│   │   ├── diagnosisRoutes.js
│   │   ├── harvestRoutes.js
│   │   ├── reportRoutes.js
│   │   └── adminRoutes.js
│   │
│   ├── services/
│   │   ├── weatherService.js
│   │   ├── aiDiagnosisService.js
│   │   ├── reportService.js
│   │   └── profitService.js
│   │
│   ├── utils/
│   │   ├── apiResponse.js
│   │   ├── asyncHandler.js
│   │   ├── generateToken.js
│   │   ├── formatDate.js
│   │   └── calculateProfit.js
│   │
│   ├── validations/
│   │   ├── authValidation.js
│   │   ├── cultivationAreaValidation.js
│   │   ├── farmingDiaryValidation.js
│   │   ├── costValidation.js
│   │   ├── diagnosisValidation.js
│   │   └── harvestValidation.js
│   │
│   ├── app.js
│   └── server.js
│
├── package.json
└── .env
```

---

### 6.2 Vai trò các thư mục backend

| Thư mục        | Vai trò                                       |
| -------------- | --------------------------------------------- |
| `config/`      | Kết nối database, Cloudinary, biến môi trường |
| `controllers/` | Nhận request, gọi service/model, trả response |
| `middleware/`  | Xác thực, phân quyền, xử lý lỗi, upload file  |
| `models/`      | Định nghĩa schema MongoDB                     |
| `routes/`      | Khai báo endpoint API                         |
| `services/`    | Xử lý nghiệp vụ phức tạp hoặc gọi API ngoài   |
| `utils/`       | Hàm tiện ích dùng chung                       |
| `validations/` | Kiểm tra dữ liệu đầu vào                      |
| `app.js`       | Cấu hình Express app                          |
| `server.js`    | Khởi động server                              |

---

### 6.3 Nguyên tắc backend

* Không viết toàn bộ logic trong route.
* Controller chỉ nên xử lý request/response.
* Business logic phức tạp nên đặt trong service.
* Mọi input từ client phải được validate.
* API riêng tư phải dùng middleware xác thực.
* Update/delete dữ liệu phải kiểm tra quyền sở hữu.
* Không trả stack trace cho client.
* Không hardcode API key hoặc secret.
* Dữ liệu trả về cần thống nhất định dạng.

---

## 7. Kiến trúc database

### 7.1 Database chính

Hệ thống sử dụng MongoDB.

Các collection chính:

```txt
users
cultivation_areas
crop_seasons
farming_diaries
farming_costs
weather_alerts
diagnoses
harvests
season_reports
```

---

### 7.2 Quan hệ dữ liệu tổng quan

```txt
User
 └── CultivationArea
      └── CropSeason
           ├── FarmingDiary
           ├── FarmingCost
           ├── Diagnosis
           ├── Harvest
           └── SeasonReport
```

Ý nghĩa:

* Một người dùng có nhiều khu canh tác.
* Một khu canh tác có nhiều mùa vụ.
* Một mùa vụ có nhiều nhật ký, chi phí, chẩn đoán, thu hoạch và báo cáo.
* Dữ liệu luôn gắn với người dùng để bảo vệ quyền riêng tư.

---

## 8. Kiến trúc API

### 8.1 API style

Backend cung cấp REST API.

Base URL khi chạy local:

```txt
http://localhost:5000/api
```

Ví dụ endpoint:

```txt
POST   /api/auth/register
POST   /api/auth/login

GET    /api/cultivation-areas
POST   /api/cultivation-areas
GET    /api/cultivation-areas/:id
PUT    /api/cultivation-areas/:id
DELETE /api/cultivation-areas/:id
```

---

### 8.2 Định dạng response chuẩn

#### Success response

```json
{
  "success": true,
  "message": "Operation completed successfully.",
  "data": {}
}
```

#### Error response

```json
{
  "success": false,
  "message": "Validation failed.",
  "errors": [
    {
      "field": "name",
      "message": "Name is required."
    }
  ]
}
```

---

### 8.3 Nguyên tắc API

* Dùng danh từ số nhiều cho resource.
* Không dùng endpoint kiểu `getAllData`, `createFarm`, `deleteItem`.
* API riêng tư phải yêu cầu JWT.
* API admin phải yêu cầu role admin.
* Danh sách dữ liệu nên có phân trang khi cần.
* Không trả dữ liệu nhạy cảm như password hash.
* Lỗi phải trả về message rõ ràng.

---

## 9. Luồng xử lý chính

### 9.1 Luồng đăng nhập

```txt
User nhập email/password
        ↓
Frontend gửi POST /api/auth/login
        ↓
Backend kiểm tra email/password
        ↓
Backend tạo JWT
        ↓
Frontend lưu token
        ↓
User truy cập dashboard
```

---

### 9.2 Luồng quản lý khu canh tác

```txt
User tạo khu canh tác
        ↓
Frontend gửi POST /api/cultivation-areas
        ↓
Backend xác thực JWT
        ↓
Backend validate dữ liệu
        ↓
Backend lưu vào MongoDB
        ↓
Frontend hiển thị khu canh tác mới
```

---

### 9.3 Luồng ghi nhật ký canh tác

```txt
User chọn mùa vụ
        ↓
User nhập hoạt động canh tác
        ↓
Frontend gửi dữ liệu lên backend
        ↓
Backend kiểm tra quyền sở hữu mùa vụ
        ↓
Backend lưu nhật ký
        ↓
Nếu có chi phí, backend ghi nhận chi phí liên quan
        ↓
Frontend cập nhật danh sách nhật ký
```

---

### 9.4 Luồng cảnh báo thời tiết

```txt
User mở trang thời tiết hoặc dashboard
        ↓
Frontend gọi API thời tiết nội bộ
        ↓
Backend lấy địa điểm khu canh tác
        ↓
Backend gọi Weather API
        ↓
Backend áp dụng quy tắc cảnh báo
        ↓
Frontend hiển thị cảnh báo nông vụ
```

---

### 9.5 Luồng chẩn đoán AI

```txt
User upload ảnh cây trồng và nhập triệu chứng
        ↓
Frontend gửi ảnh và thông tin lên backend
        ↓
Backend upload ảnh lên Cloudinary nếu cần
        ↓
Backend gửi dữ liệu đến AI API
        ↓
AI trả kết quả hỗ trợ chẩn đoán
        ↓
Backend lưu lịch sử chẩn đoán
        ↓
Frontend hiển thị kết quả và cảnh báo tham khảo
```

---

### 9.6 Luồng tính lời/lỗ cuối vụ

```txt
User nhập thông tin thu hoạch
        ↓
Backend tổng hợp chi phí theo mùa vụ
        ↓
Backend tổng hợp doanh thu theo thu hoạch
        ↓
Backend tính lợi nhuận
        ↓
Frontend hiển thị lời/lỗ
        ↓
User có thể xuất Excel/PDF
```

Công thức:

```txt
Lợi nhuận = Tổng doanh thu - Tổng chi phí
```

---

## 10. Xác thực và phân quyền

### 10.1 JWT Authentication

Hệ thống sử dụng JWT để xác thực người dùng.

Luồng cơ bản:

1. Người dùng đăng nhập.
2. Backend tạo JWT token.
3. Frontend gửi token trong header Authorization.
4. Backend kiểm tra token ở các API riêng tư.

Header mẫu:

```txt
Authorization: Bearer <token>
```

---

### 10.2 Role Authorization

Hệ thống có hai vai trò chính:

```txt
farmer
admin
```

Quy tắc:

* Farmer chỉ được quản lý dữ liệu của chính mình.
* Admin được truy cập các API quản trị.
* API admin phải có middleware kiểm tra role.

---

### 10.3 Ownership Check

Với các dữ liệu thuộc người dùng như khu canh tác, mùa vụ, nhật ký, chi phí, thu hoạch:

* Backend phải kiểm tra dữ liệu có thuộc về user hiện tại không.
* Không tin `ownerId` gửi từ frontend nếu có thể lấy từ JWT.
* Update/delete phải kiểm tra quyền sở hữu trước khi thực hiện.

---

## 11. Tích hợp dịch vụ bên ngoài

### 11.1 Cloudinary

Dùng để lưu:

* Ảnh nhật ký canh tác.
* Ảnh cây trồng khi chẩn đoán AI.

Quy tắc:

* API key lưu trong `.env`.
* Không commit thông tin Cloudinary lên GitHub.
* Kiểm tra định dạng và dung lượng file upload.

---

### 11.2 AI API

Dùng để hỗ trợ:

* Phân tích ảnh cây trồng.
* Phân tích mô tả triệu chứng.
* Gợi ý nguyên nhân và hành động xử lý ban đầu.

Quy tắc:

* Gọi AI API từ backend, không gọi trực tiếp từ frontend.
* API key lưu trong `.env`.
* Luôn hiển thị cảnh báo kết quả chỉ mang tính tham khảo.
* Không khẳng định AI đúng tuyệt đối.

---

### 11.3 Weather API

Dùng để lấy:

* Nhiệt độ.
* Độ ẩm.
* Khả năng mưa.
* Tốc độ gió.
* Dự báo thời tiết.

Quy tắc:

* Gọi Weather API từ backend.
* API key lưu trong `.env`.
* Chỉ dùng dữ liệu thời tiết để đưa ra cảnh báo tham khảo.
* Cảnh báo phải liên quan đến quyết định canh tác.

---

## 12. Biến môi trường

File `.env.example` cần có:

```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret

CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret

AI_API_KEY=your_ai_api_key
WEATHER_API_KEY=your_weather_api_key
```

File `.env` thật không được commit lên GitHub.

---

## 13. Chiến lược xử lý lỗi

### 13.1 Backend

Backend cần xử lý:

* Lỗi validate dữ liệu.
* Lỗi không đăng nhập.
* Lỗi không có quyền.
* Lỗi không tìm thấy dữ liệu.
* Lỗi upload ảnh.
* Lỗi gọi AI API.
* Lỗi gọi Weather API.
* Lỗi database.

Không trả stack trace cho frontend.

---

### 13.2 Frontend

Frontend cần hiển thị:

* Loading state.
* Empty state.
* Error state.
* Success state.
* Validation message.

Ví dụ:

```txt
Đang tải dữ liệu...
Chưa có dữ liệu.
Không thể tải dữ liệu. Vui lòng thử lại.
Lưu thông tin thành công.
Vui lòng nhập tên khu canh tác.
```

---

## 14. Chiến lược báo cáo

Hệ thống hỗ trợ xuất báo cáo mùa vụ.

### 14.1 Excel report

Dùng cho:

* Bảng chi phí.
* Danh sách nhật ký.
* Danh sách thu hoạch.
* Tổng hợp doanh thu và lợi nhuận.

Thư viện đề xuất:

```txt
ExcelJS
```

---

### 14.2 PDF report

Dùng cho:

* Báo cáo in ấn.
* Báo cáo tổng hợp đẹp hơn.
* Phục vụ trình bày hoặc lưu trữ.

Thư viện đề xuất:

```txt
PDFKit hoặc Puppeteer
```

---

## 15. Chiến lược deploy

### 15.1 Frontend

Deploy lên:

```txt
Vercel
```

### 15.2 Backend

Deploy lên:

```txt
Render
```

### 15.3 Database

Dùng:

```txt
MongoDB Atlas
```

### 15.4 Lưu ý deploy

* Không upload `.env` lên GitHub.
* Cấu hình biến môi trường trên Vercel/Render.
* CORS backend phải cho phép domain frontend.
* API base URL frontend phải dùng biến môi trường.

---

## 16. Nguyên tắc phát triển

Trong quá trình phát triển:

* Viết tài liệu trước khi code.
* Code từng feature nhỏ.
* Không làm nhiều module trong một lần.
* Review code trước khi commit.
* Commit message phải rõ ràng.
* Không commit `.env`, `node_modules`, file build.
* Cập nhật docs khi thay đổi API hoặc database.

---

## 17. Ghi chú

Tài liệu kiến trúc này là cơ sở kỹ thuật cho toàn bộ hệ thống. Khi thay đổi công nghệ, cấu trúc thư mục, database hoặc luồng xử lý chính, cần cập nhật lại tài liệu này.

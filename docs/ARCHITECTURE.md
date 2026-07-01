# Kiến trúc Hệ thống (Architecture)

Tài liệu này mô tả kiến trúc tổng thể, các công nghệ sử dụng và luồng dữ liệu của dự án Nông Trợ AI.

## 1. Kiến trúc tổng thể
Hệ thống sử dụng mô hình **Client-Server** truyền thống phân tách biệt giữa Frontend và Backend, giao tiếp thông qua RESTful API.
- **Frontend**: Single Page Application (SPA), render giao diện và quản lý state cục bộ.
- **Backend**: RESTful API Server, xử lý logic nghiệp vụ, giao tiếp với Database và các bên thứ ba (Third-party services).

## 2. Technology Stack
- **Frontend**: React.js + Vite, Tailwind CSS (cho giao diện responsive), React Router (cho định tuyến), Axios (cho HTTP client), Recharts (biểu đồ), jsPDF (xuất báo cáo).
- **Backend**: Node.js + Express.js.
- **Database**: MongoDB + Mongoose (ODM).
- **Authentication**: JSON Web Token (JWT).
- **Lưu trữ ảnh**: Cloudinary.
- **AI Vision**: Gemini API (`@google/genai`).
- **Thời tiết**: OpenWeatherMap API.

## 3. Luồng dữ liệu tổng quát (Data Flow)
1. **Client** gửi HTTP Request (kèm JWT Bearer Token trong Header nếu là private route) đến Backend.
2. **Express Router** tiếp nhận, chạy qua các Middleware: `cors`, `helmet` (bảo mật), `protect` (kiểm tra token JWT).
3. **Controller** nhận request, validate dữ liệu đầu vào. 
   - *Lưu ý*: Với các request có ảnh, Middleware Multer chặn lại trước, đẩy buffer vào bộ nhớ, sau đó Controller gọi Cloudinary API để upload ảnh lấy chuỗi URL.
4. **Service / Model (Mongoose)** thực thi logic, query lấy dữ liệu hoặc ghi vào MongoDB.
   - *Với API Thời tiết*: Backend gọi API OpenWeatherMap.
   - *Với API AI*: Backend gửi ảnh dạng Base64 cùng Prompt tiếng Việt sang Gemini API.
5. **Backend** trả về HTTP Response chuẩn hóa (`success`, `data`, `message`) cho Frontend.
6. **Frontend** phân tích kết quả, cập nhật React State và Re-render UI.

## 4. Nguyên tắc bảo mật API Key
- **Tuyệt đối KHÔNG** để Frontend gọi trực tiếp các dịch vụ như Cloudinary, Gemini AI hay OpenWeatherMap. Việc này sẽ làm lộ API Key/Secret Key trên trình duyệt của người dùng.
- Mọi yêu cầu liên quan đến bên thứ ba đều phải đi qua Backend (Server-side proxy). Backend giữ các Key này trong file `.env` không commit lên git.

## 5. Cấu trúc thư mục

### 5.1. Frontend (`/frontend`)
```text
src/
 ├── assets/          # Hình ảnh tĩnh, icon
 ├── components/      # Các UI component có thể tái sử dụng (chia theo module)
 ├── contexts/        # React Context (VD: AuthContext)
 ├── layouts/         # Các layout chính (MainLayout, AuthLayout)
 ├── pages/           # Các trang giao diện ứng dụng (Map 1-1 với route)
 ├── routes/          # Cấu hình định tuyến (ProtectedRoute)
 ├── services/        # Nơi chứa apiClient.js và các hàm gọi API
 ├── utils/           # Các hàm tiện ích (format Date, Currency, PDF export)
 └── App.jsx          # Component gốc, định nghĩa Routes
```

### 5.2. Backend (`/backend`)
```text
src/
 ├── config/          # Cấu hình DB, Cloudinary, Environment variables
 ├── controllers/     # Xử lý Request/Response cho từng endpoint
 ├── middlewares/     # Auth (protect), Error handler, Upload (Multer)
 ├── models/          # Mongoose Schemas định nghĩa cấu trúc DB
 ├── routes/          # Khai báo các API endpoints và gắn vào Controller
 ├── services/        # Logic nghiệp vụ nâng cao, gọi 3rd-party API (Gemini, Weather)
 ├── utils/           # Các hàm tiện ích dùng chung
 ├── app.js           # Khởi tạo Express app, gắn middlewares và routes
 └── server.js        # Entry point khởi động HTTP server
```

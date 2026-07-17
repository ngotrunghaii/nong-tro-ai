# Hướng dẫn Triển khai (Deployment Guide)

Tài liệu này hướng dẫn cách cấu hình và triển khai Nông Trợ AI lên môi trường production thật.

## 1. Yêu cầu trước khi deploy
- Tài khoản MongoDB Atlas (Database).
- Tài khoản Cloudinary (Upload ảnh).
- Tài khoản OpenWeather (Dữ liệu thời tiết).
- Tài khoản Google Gemini (Dịch vụ AI).
- Node.js version 18+ nếu chạy server riêng, hoặc tài khoản Render/Railway cho backend.
- Tài khoản Vercel/Netlify cho frontend.

## 2. Biến môi trường Backend cần khai báo
Trên nền tảng hosting của Backend (Render, Railway,...), cần thêm các biến môi trường sau:
```env
NODE_ENV=production
PORT=5000
MONGODB_URI=
JWT_SECRET=
JWT_EXPIRES_IN=30d
FRONTEND_URL=https://<domain-cua-frontend>
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
OPENWEATHER_API_KEY=
GEMINI_API_KEY=
EMAIL_HOST=
EMAIL_PORT=
EMAIL_USER=
EMAIL_PASS=
EMAIL_FROM=
```

## 3. Biến môi trường Frontend cần khai báo
Trên nền tảng hosting của Frontend (Vercel, Netlify,...), cần thêm biến môi trường:
```env
VITE_API_BASE_URL=https://<domain-cua-backend>/api
```

## 4. Build command Frontend
Khi deploy frontend, sử dụng các lệnh sau:
- **Build Command:** `npm run build`
- **Output Directory:** `dist`

## 5. Start command Backend
Khi deploy backend, sử dụng lệnh sau:
- **Build Command:** `npm install`
- **Start Command:** `npm start` (tương đương `node src/server.js`)

## 6. Cách kiểm tra `/api/health`
Sau khi backend deploy thành công, hãy truy cập đường dẫn:
`https://<domain-cua-backend>/api/health`
Nếu cấu hình đúng, kết quả trả về sẽ là chuỗi JSON báo trạng thái thành công.

## 7. Cách cấu hình CORS
Backend đã được cấu hình tự động cho phép request từ `FRONTEND_URL` nếu `NODE_ENV=production`.
**Lưu ý quan trọng:** Bạn BẮT BUỘC phải đặt đúng biến `FRONTEND_URL` ở Backend, nếu không mọi request từ Frontend sẽ bị chặn bởi chính sách CORS.

## 8. Cách kiểm tra reset password
Thử chức năng quên mật khẩu trên Frontend (đã deploy). Kiểm tra hòm thư email của bạn. Đường link đặt lại mật khẩu trong email phải trỏ về tên miền của Frontend, ví dụ: `https://<domain-cua-frontend>/reset-password/<token>`. Nếu link trỏ về `localhost`, nghĩa là `FRONTEND_URL` trong Backend chưa được cấu hình đúng.

## 9. Cách kiểm tra upload ảnh
Đăng nhập, vào trang Cập nhật hồ sơ và tải lên avatar mới. Nếu tải lên thành công và ảnh hiển thị đúng, Cloudinary đã hoạt động bình thường.

## 10. Checklist sau deploy
- [ ] Truy cập trang chủ Frontend bằng HTTPS, không có lỗi màn hình trắng.
- [ ] Console của trình duyệt không có lỗi màu đỏ (như 404, CORS).
- [ ] `/api/health` trả về kết quả OK.
- [ ] Đăng ký / Đăng nhập hoạt động bình thường.
- [ ] Lấy dữ liệu thời tiết (Weather API) hoạt động bình thường.
- [ ] Chẩn đoán AI (Gemini API) phản hồi bình thường, không báo lỗi.
- [ ] Cập nhật hồ sơ và avatar (Cloudinary) thành công.
- [ ] Gửi yêu cầu quên mật khẩu, nhận được email, và đường link trỏ đúng về trang Frontend.
- [ ] Tải lại trang (F5/Reload) ở các route như `/overview` hoặc `/reports` không bị lỗi 404 (đã xử lý bằng `vercel.json`).
- [ ] Cài đặt thử PWA trên điện thoại / máy tính thành công.

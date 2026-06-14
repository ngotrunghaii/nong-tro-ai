# Nông Trợ AI

## 1. Giới thiệu

**Nông Trợ AI** là hệ thống web hỗ trợ quản lý canh tác cho hộ nông dân đa cây trồng.

Tên đề tài:

**Thiết kế và xây dựng hệ thống web hỗ trợ quản lý canh tác cho hộ nông dân đa cây trồng**

Hệ thống hướng đến việc hỗ trợ nông dân quản lý khu canh tác, mùa vụ, nhật ký canh tác, chi phí, cảnh báo thời tiết, chẩn đoán sâu bệnh bằng AI, thu hoạch và báo cáo lời/lỗ cuối vụ.

---

## 2. Mục tiêu hệ thống

Hệ thống được xây dựng nhằm:

* Quản lý nhiều khu canh tác của hộ nông dân.
* Theo dõi nhiều loại cây trồng như mì/sắn, lúa, bắp, sầu riêng.
* Ghi nhật ký hoạt động canh tác hằng ngày.
* Theo dõi chi phí phát sinh theo từng mùa vụ.
* Hỗ trợ cảnh báo nông vụ dựa trên thời tiết.
* Hỗ trợ chẩn đoán sâu bệnh cây trồng bằng AI.
* Ghi nhận thu hoạch và doanh thu.
* Tính toán lời/lỗ cuối vụ.
* Xuất báo cáo mùa vụ.
* Cung cấp dashboard thống kê trực quan.

---

## 3. Phạm vi phiên bản đầu tiên

Các module chính:

1. Đăng ký, đăng nhập và phân quyền.
2. Quản lý khu canh tác.
3. Quản lý mùa vụ.
4. Nhật ký canh tác.
5. Quản lý chi phí.
6. Cảnh báo nông vụ theo thời tiết.
7. AI hỗ trợ chẩn đoán sâu bệnh.
8. Quản lý thu hoạch.
9. Tính toán lời/lỗ.
10. Xuất báo cáo Excel/PDF.
11. Dashboard thống kê.
12. Quản trị hệ thống cơ bản.

Các chức năng chưa thuộc phạm vi phiên bản đầu tiên:

* Marketplace.
* Giỏ hàng.
* Thanh toán online.
* Giao hàng.
* Mạng xã hội.
* Ứng dụng mobile.
* IoT thực tế.
* Blockchain.
* Phân tích ảnh vệ tinh.

---

## 4. Công nghệ sử dụng

### Frontend

* ReactJS
* Vite
* Tailwind CSS
* React Router
* Axios
* Recharts

### Backend

* Node.js
* Express.js
* MongoDB
* Mongoose
* JWT
* Bcrypt
* Multer

### Dịch vụ bên ngoài

* Cloudinary
* Gemini API hoặc OpenAI API
* OpenWeather API hoặc WeatherAPI
* MongoDB Atlas

### Deploy dự kiến

* Frontend: Vercel
* Backend: Render
* Database: MongoDB Atlas

---

## 5. Cấu trúc thư mục dự kiến

```txt
nong-tro-ai/
├── .agents/
│   ├── rules/
│   └── skills/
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

## 6. Tài liệu dự án

Các tài liệu chính nằm trong thư mục `docs/`:

| File              | Mục đích                 |
| ----------------- | ------------------------ |
| `PRD.md`          | Mô tả yêu cầu sản phẩm   |
| `ARCHITECTURE.md` | Mô tả kiến trúc hệ thống |
| `DATABASE.md`     | Thiết kế cơ sở dữ liệu   |
| `API_SPEC.md`     | Đặc tả API backend       |
| `UI_DESIGN.md`    | Định hướng giao diện     |
| `CHANGELOG.md`    | Ghi lịch sử thay đổi     |

---

## 7. AI rules và skills

Dự án sử dụng thư mục `.agents/` để định hướng AI coding agent.

Mục đích:

* Giữ AI làm đúng phạm vi đồ án.
* Tránh sinh chức năng ngoài yêu cầu.
* Bắt buộc đọc tài liệu trước khi code.
* Chia feature thành task nhỏ.
* Review code trước khi commit.

Các skill hiện có:

* `write-docs`
* `plan-feature`
* `build-feature`
* `api-design`
* `frontend-ui`
* `code-review`

---

## 8. Cách chạy project

Phần này sẽ được cập nhật sau khi khởi tạo frontend và backend.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

### Backend

```bash
cd backend
npm install
npm run dev
```

---

## 9. Biến môi trường

Project sử dụng file `.env` để lưu biến môi trường khi chạy local.

Không commit file `.env` lên GitHub.

File mẫu:

```txt
.env.example
```

Cách tạo file `.env` local:

```bash
cp .env.example .env
```

Trên Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Sau đó thay các giá trị mẫu bằng thông tin thật.

---

## 10. Quy tắc bảo mật

* Không commit `.env`.
* Không commit API key.
* Không commit database password.
* Không commit JWT secret.
* Không commit `node_modules`.
* Không gọi AI API hoặc Weather API trực tiếp từ frontend.
* API riêng tư phải yêu cầu JWT.
* Dữ liệu của farmer phải được kiểm tra quyền sở hữu trước khi xem, sửa hoặc xóa.

---

## 11. Quy tắc Git

Trước khi commit:

```bash
git status
```

Khi commit tài liệu:

```bash
git add docs/file-name.md
git commit -m "docs: update document name"
git push
```

Khi commit tính năng:

```bash
git add selected-files
git commit -m "feat: add feature name"
git push
```

Không nên dùng commit message mơ hồ như:

```txt
update
fix
done
abc
```

---

## 12. Trạng thái hiện tại

Dự án đang ở giai đoạn chuẩn bị nền tảng:

* Đã xác định đề tài.
* Đã xác định phạm vi hệ thống.
* Đã tạo tài liệu nền.
* Đã tạo rules và skills cho AI coding agent.
* Chuẩn bị khởi tạo frontend và backend.

---

## 13. Ghi chú

Dự án này được xây dựng phục vụ đồ án tốt nghiệp. Vì vậy, code và tài liệu cần ưu tiên tính rõ ràng, dễ bảo trì và dễ giải thích khi bảo vệ.

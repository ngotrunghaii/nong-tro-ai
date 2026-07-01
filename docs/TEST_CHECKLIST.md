# Checklist Kiểm thử Hệ thống (Pre-Demo Checklist)

Tài liệu này cung cấp danh sách các bước kiểm tra thủ công cần thiết trước khi chốt và trình bày demo đồ án Nông Trợ AI trước hội đồng bảo vệ.

## 1. Môi trường & Hệ thống (Pre-Presentation)
Trước khi bắt đầu buổi demo, hãy đảm bảo các mục sau đã được tick xanh:
- [ ] **Backend Server**: Đang chạy (`npm run dev`) ở port `5000` không có lỗi crash trong console.
- [ ] **Frontend Server**: Đang chạy (`npm run dev`) ở port `5173` và truy cập bình thường trên Chrome/Edge.
- [ ] **MongoDB**: Chuỗi kết nối hợp lệ, Database đang hoạt động (có thể xem qua MongoDB Compass).
- [ ] **Dữ liệu Demo**: Đã chạy script `npm run seed:demo` để có đủ dữ liệu mẫu (Khu canh tác, Nhật ký, Thu chi) tránh màn hình trống trơn.
- [ ] **Đăng nhập**: Test thử đăng nhập bằng tài khoản demo (`nongdan@example.com` / `123456`).
- [ ] **API Thời tiết**: Mở thử trang Thời tiết, đảm bảo API OpenWeatherMap phản hồi dữ liệu (không quay loading vô tận).
- [ ] **AI Diagnosis Fallback**: Đảm bảo nếu Gemini hết quota hoặc lỗi mạng, hệ thống vẫn hiển thị lỗi thân thiện (AI tạm thời không khả dụng) thay vì sập trắng trang.
- [ ] **Không hiển thị lỗi thô**: Lướt qua các trang, đảm bảo không có chữ `undefined`, `null`, `NaN` hiện trên UI.
- [ ] **Xuất báo cáo PDF**: Bấm thử tải PDF ở trang Báo cáo xem file có được tải xuống không.

## 2. Checklist kiểm thử theo Module (Test Cases)

### 2.1. Đăng ký & Đăng nhập
| Hành động | Dữ liệu nhập | Kết quả mong đợi |
| :--- | :--- | :--- |
| Đăng nhập sai | Email/Pass sai | Báo lỗi "Thông tin đăng nhập không hợp lệ". Không crash web. |
| Đăng nhập đúng | Account demo | Chuyển hướng thành công vào `/overview`. Hiện tên user trên topbar. |

### 2.2. Tổng quan (Dashboard)
| Hành động | Dữ liệu nhập | Kết quả mong đợi |
| :--- | :--- | :--- |
| Xem KPI | N/A | Hiện đúng số lượng khu canh tác, tổng thu hoạch, tổng chi phí. |
| Xem hoạt động | N/A | Hoạt động gần nhất phải hiển thị tiếng Việt (Bón phân, Làm cỏ...). |

### 2.3. Khu canh tác
| Hành động | Dữ liệu nhập | Kết quả mong đợi |
| :--- | :--- | :--- |
| Thêm mới khu | Tên: "Vườn Táo", Diện tích: 1000 | Báo thành công, hiện trên danh sách bảng. |
| Để trống tọa độ | Tạo khu không có tọa độ | Vẫn tạo được, báo "Chưa có vị trí" an toàn ở trang chi tiết. |

### 2.4. Chi phí & Thu hoạch
| Hành động | Dữ liệu nhập | Kết quả mong đợi |
| :--- | :--- | :--- |
| Thêm chi phí | Chọn khu, loại Phân bón, số tiền | Tổng chi phí cập nhật lại ngay lập tức. |
| Thêm thu hoạch | Nhập số lượng, đơn giá | Tổng thu tự tính ra (số lượng * đơn giá). |
| Xóa chi phí | Click Xóa (Soft delete) | Bản ghi biến mất khỏi UI, số tổng giảm xuống. |

### 2.5. Nhật ký canh tác
| Hành động | Dữ liệu nhập | Kết quả mong đợi |
| :--- | :--- | :--- |
| Lọc theo loại | Chọn loại "Tưới nước" | Bảng chỉ hiện nhật ký tưới nước. |
| Thêm hoạt động | Chọn ngày, ghi chú | Tạo thành công, badge màu sắc hoạt động hiển thị đúng. |

### 2.6. Thời tiết
| Hành động | Dữ liệu nhập | Kết quả mong đợi |
| :--- | :--- | :--- |
| Xem dự báo | Thay đổi Khu canh tác trên dropdown | Thời tiết (nhiệt độ, dự báo 5 ngày) load lại số liệu mới. |
| Nhận diện cảnh báo| N/A | Nếu độ ẩm/mưa cao, phải có cảnh báo như "Nguy cơ nấm bệnh". |

### 2.7. Chẩn đoán AI
| Hành động | Dữ liệu nhập | Kết quả mong đợi |
| :--- | :--- | :--- |
| Upload ảnh hỏng | Chọn file không phải ảnh / > 5MB | Form chặn lại không cho gửi, báo lỗi thân thiện. |
| Phân tích ảnh | Chọn ảnh lá sâu bệnh thật | Vòng tròn spinner quay tối đa 10-15s, ra kết quả 3 ứng viên. |
| Xem lịch sử | Nhấn "Xem chi tiết" | Popup hiện đầy đủ thông tin cũ, phần trăm tin cậy. |

### 2.8. Báo cáo & FAQ
| Hành động | Dữ liệu nhập | Kết quả mong đợi |
| :--- | :--- | :--- |
| Xem biểu đồ | Đổi bộ lọc năm/tháng | Biểu đồ Recharts re-render không bị lỗi console. |
| Xem Chatbot/Help | Bấm góc phải / Menu | Chatbot bung ra, các FAQ ở HelpPage mở đóng được bình thường. |

## 3. Các rủi ro / Lỗi cần tránh khi Demo
1. **Lộ API Key**: Tuyệt đối không mở các file `.env` lên màn hình máy chiếu hoặc quay video thấy API key của Google/OpenWeatherMap.
2. **Quên bật Backend**: Lỗi kinh điển khiến Frontend cứ báo "Network Error" đỏ rực. Luôn check tab Terminal.
3. **Mạng chập chờn**: Việc gọi Gemini AI và Weather phụ thuộc mạng Internet của phòng bảo vệ đồ án. Nếu nghi ngờ mạng yếu, hãy mở sẵn một vài tab lịch sử AI để chứng minh tính năng vẫn chạy được với dữ liệu đã lưu.
4. **Click quá nhanh (Double Click)**: Tránh bấm liên tục vào nút "Phân tích AI" hoặc "Tạo khu" vì có thể gây ra spam dữ liệu hoặc lỗi trùng lặp (nếu UI chưa block triệt để state loading). Cứ bấm 1 lần và bình tĩnh chờ.

## 4. Danh sách API cần test nhanh (Ping Test)
Sử dụng Postman hoặc Network Tab trên trình duyệt:
- `GET /api/health` -> 200 OK (Backend sống)
- `GET /api/ai-diagnosis/health` -> 200 OK (Cổng AI Google đang thông suốt)
- `GET /api/weather/overview?lat=10&lon=106` -> 200 OK (OpenWeatherMap không bị chặn rate limit)

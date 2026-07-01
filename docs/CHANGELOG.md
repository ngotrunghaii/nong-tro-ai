# CHANGELOG - Nông Trợ AI

## 1. Thông tin tài liệu

### Tên hệ thống

**Nông Trợ AI**

### Tên đề tài

**Thiết kế và xây dựng hệ thống web hỗ trợ quản lý canh tác cho hộ nông dân đa cây trồng**

### Mục đích

Tài liệu này dùng để ghi lại lịch sử thay đổi của dự án trong quá trình phát triển.

Mỗi thay đổi quan trọng về tài liệu, kiến trúc, database, API, giao diện, backend, frontend, kiểm thử hoặc triển khai đều cần được ghi nhận tại đây.

---

## 2. Quy ước ghi changelog

Mỗi lần cập nhật nên ghi theo mẫu:

```md
## [Ngày] - Tên thay đổi

### Added
- Nội dung mới được thêm.

### Changed
- Nội dung đã được thay đổi.

### Fixed
- Lỗi đã được sửa.

### Removed
- Nội dung đã bị loại bỏ.

### Notes
- Ghi chú thêm nếu có.
```

Không bắt buộc mục nào cũng phải có. Chỉ ghi mục phù hợp với thay đổi thực tế.

---

## 3. Ý nghĩa các nhóm thay đổi

### Added

Dùng khi thêm mới:

* Tài liệu mới.
* Module mới.
* API mới.
* Database model mới.
* Trang giao diện mới.
* Component mới.
* Tính năng mới.

### Changed

Dùng khi chỉnh sửa:

* Cập nhật yêu cầu.
* Đổi cấu trúc API.
* Đổi field database.
* Đổi layout UI.
* Cải tiến logic.
* Điều chỉnh nội dung tài liệu.

### Fixed

Dùng khi sửa lỗi:

* Lỗi frontend.
* Lỗi backend.
* Lỗi validate.
* Lỗi tính toán.
* Lỗi phân quyền.
* Lỗi giao diện.
* Lỗi tài liệu sai thông tin.

### Removed

Dùng khi loại bỏ:

* Chức năng không còn dùng.
* Field không cần thiết.
* API cũ.
* Code dư.
* Tài liệu hoặc nội dung không đúng phạm vi.

### Security

Dùng khi liên quan đến bảo mật:

* Sửa lỗi phân quyền.
* Ẩn dữ liệu nhạy cảm.

* Không commit file `.env`.
* Thêm middleware xác thực.
* Thêm kiểm tra quyền sở hữu dữ liệu.

---

## [2026-07-01] - Cập nhật Bộ tài liệu nền (Documentation)

### Added
- Thêm bộ tài liệu nền cho dự án Nông Trợ AI gồm tổng quan, kiến trúc, API, database, UI/UX và kịch bản demo.
- Thêm checklist kiểm thử tổng thể phục vụ demo và bảo vệ đồ án (`TEST_CHECKLIST.md`).
- Thêm script seed dữ liệu demo (`seedDemoData.js`) để hoàn chỉnh dữ liệu (3 khu canh tác, chi phí, thu hoạch, nhật ký, AI) phục vụ demo đồ án.
- Hoàn thiện tìm kiếm nhanh trên topbar (thêm dropdown gợi ý điều hướng trang).
- Tinh chỉnh trang Tổng quan: format tiền tròn số, Việt hóa hiển thị dữ liệu (cây trồng, phân bón...), hiển thị đúng diện tích, và làm thân thiện tiêu đề các hoạt động gần đây.
- Thêm trang Hồ sơ cá nhân (`/profile`) và sửa điều hướng từ Topbar.
- Tinh chỉnh nội dung và bố cục trang Hồ sơ cá nhân để giao diện tự nhiên hơn khi demo.
- Chốt giao diện bản demo: tinh chỉnh padding Tổng quan, làm mềm active state của Sidebar, ẩn số liệu giả của tình hình cây trồng và chốt format tròn số cho toàn hệ thống trước khi đóng băng sản phẩm.
- Tinh chỉnh nhận diện thương hiệu: nâng cấp giao diện logo, topbar, thanh tìm kiếm, thông báo, user area và sidebar footer để giao diện tinh tế, chuyên nghiệp và bớt cảm giác template.
- Cập nhật brand sidebar bằng logo NTH, bỏ chữ Nông Trợ AI trên sidebar và tinh chỉnh khoảng cách phần nhận diện thương hiệu. Thay logo trang Đăng nhập và Đăng ký.
- Điều chỉnh logo NTH hiển thị lớn rõ (170×60px) ở vùng brand header, căn trái, không bị crop hoặc ép nhỏ như icon.
- Thay logo banner ngang bằng logo NTH rút gọn (logo-nth-icon.png) phù hợp sidebar (48px trong khung bo góc) và trang đăng nhập/đăng ký (90px).
- Thay logo banner ngang bằng logo NTH rút gọn (logo-nth-icon.png) phù hợp sidebar (48px trong khung bo góc) và trang đăng nhập/đăng ký (90px).
- Tinh chỉnh kích thước và khoảng cách logo sidebar: tăng gap 10px, căn dọc chuẩn, chỉnh font-weight và màu sắc chữ thương hiệu.
- Tinh chỉnh header/topbar (h=70px), brand sidebar (logo 50px), search 460px bo tròn 14px, cụm tài khoản gom gọn và spacing cân đối để hoàn thiện giao diện bản demo.
- Tinh chỉnh giao diện tổng thể bản demo: đồng bộ topbar/sidebar 72px, làm nhẹ hero banner overlay, tinh chỉnh KPI card (shadow mềm, border tinh tế, font nhỏ hơn), giảm spacing nội dung.
- Tăng kích thước hiển thị UI tổng thể (sidebar, topbar, cards, hero banner, timeline) để giao diện dễ đọc, rõ ràng và phù hợp demo khóa luận hơn.

---

## [2026-07-01] - Thêm trang Hướng dẫn sử dụng

### Added
- Thêm trang Hướng dẫn sử dụng giúp người dùng mới nắm quy trình quản lý canh tác và sử dụng các module chính.

### Changed
- Tinh chỉnh giao diện trang Hướng dẫn sử dụng, sửa spacing/header và cải thiện layout card.

---

## [2026-06-30] - Thêm script seed dữ liệu demo

### Added
- Backend: Thêm script `seedDemoData.js` để seed dữ liệu demo thực tế (khu canh tác, chi phí, thu hoạch, nhật ký, AI) phục vụ kiểm thử và trình bày đồ án.
- Backend: Thêm lệnh `npm run seed:demo` vào `package.json`.

---

## [2026-06-30] - Thêm lại Chatbot trợ lý Nông Trợ AI

### Added
- Frontend: Thêm lại Chatbot trợ lý Nông Trợ AI dạng floating widget với phản hồi mẫu ở góc phải dưới.
- Frontend: Bổ sung component `FloatingChatbot` và helper `chatbotResponses` hỗ trợ trả lời theo từ khóa.

---

## [2026-06-30] - Polish tổng thể hệ thống trước demo

### Fixed & Improved
- **Chuẩn hóa hiển thị dữ liệu**: Loại bỏ hoàn toàn các trường hợp hiển thị `undefined`, `null`, `NaN` trên frontend tất cả trang.
- **Việt hóa nội dung**: Chuẩn hóa loại hoạt động (fertilizer → Bón phân, weeding → Làm cỏ,...) và loại cây trồng (rice → Lúa, cassava → Mì / Sắn,...) trên tất cả các trang.
- **Trang Khu canh tác (Chi tiết)**: Sửa hiển thị `areaSize`, `location`, `cropType`, `currentStage` khi thiếu dữ liệu — hiển thị `---` hoặc `Chưa cập nhật vị trí` thay vì undefined.
- **Card Khu canh tác**: Sửa `location`, `area`, `cropType` hiển thị fallback rõ ràng khi null.
- **Trang Chi phí & Thu hoạch**: Sửa `h.quantity.toLocaleString()` có thể crash khi null — thêm guard `(h.quantity || 0)`.
- **Trang Chẩn đoán AI**: Sửa `cropType` hiển thị `—` khi null thay vì để trống. Chuẩn hóa hiển thị `AI tạm thời không khả dụng` khi `source === 'ai-unavailable'`.
- **Trang Thời tiết**: Sửa `updatedAt` từ ISO string thô thành giờ đọc được (`HH:mm`).
- **OverviewCropStatus**: Sửa lỗi `areaText` — tránh gọi `.toLocaleString()` trên string.
- **Backend Dashboard**: Thêm `totalHarvestQuantity` vào response API `/api/dashboard/overview` để card "Tổng thu hoạch" hiển thị đúng sản lượng thực tế (kg/tấn).
- **Sidebar**: Xác nhận active menu dùng `bg-emerald-50 text-emerald-800 border border-emerald-100` — không có viền đen, không cần thay đổi.

---

## [2026-06-30] - Sửa lỗi hiển thị trang Tổng quan và Việt hóa

### Fixed
- Frontend: Sửa card "Tổng thu hoạch" trên trang Tổng quan để hiển thị đúng sản lượng (kg hoặc tấn) thay vì doanh thu. Đưa doanh thu xuống phần mô tả phụ.
- Frontend: Việt hóa toàn bộ loại hoạt động (Bón phân, Làm cỏ, Tưới nước,...) trong phần "Hoạt động gần đây".
- Frontend: Việt hóa loại cây trồng (Lúa, Mì / Sắn, Bắp,...) và xử lý hiển thị chuẩn cho "Tình hình cây trồng" (diện tích, vị trí).
- Frontend: Thêm component "Chẩn đoán AI gần đây" để hiển thị trực quan các kết quả AI mới nhất, kèm ảnh placeholder khi không có ảnh thực tế hoặc khi AI không khả dụng.

---

## [2026-06-30] - Khôi phục giao diện Tổng quan

### Changed
- Frontend: Khôi phục lại giao diện cũ trang Tổng quan (`OverviewPage.jsx`) bao gồm các component `OverviewHero`, `OverviewStatCard`, `OverviewActivityTimeline`, `OverviewTaskPanel`, `OverviewCropStatus`, `OverviewQuickActions`.
- Frontend: Gắn và nối dữ liệu thật từ API `GET /api/dashboard/overview` vào các component layout cũ để đảm bảo vẫn dùng số liệu thực mà không phá vỡ UI nguyên bản đẹp mắt.
- Frontend: Xử lý fallback an toàn (dữ liệu mock) nếu thiếu dữ liệu từ API trên các thẻ và danh sách.

---

## [2026-06-29] - Nâng cấp trang Tổng quan với dữ liệu thật

### Added
- Backend: Tạo controller `dashboardController.js` và API `GET /api/dashboard/overview` để tổng hợp số liệu tổng quan (Khu canh tác, chi phí, thu hoạch, hoạt động gần đây, chẩn đoán AI và các cảnh báo) cho trang Dashboard.
- Frontend: Cập nhật toàn diện trang Tổng quan (`OverviewPage.jsx`) sử dụng dữ liệu thực tế thay cho dữ liệu mẫu. 
- Frontend: Trình bày giao diện trực quan và chuyên nghiệp với các khối chức năng: Các chỉ số KPI chính, Thời tiết hôm nay, Các khu canh tác cần theo dõi, Lịch sử hoạt động canh tác/thu chi và Chẩn đoán AI mới nhất. Xử lý trạng thái Loading, Lỗi và Dữ liệu trống thân thiện.

### Fixed
- Backend: Sửa lỗi API `/api/dashboard/overview` trả về 404 do thiếu đăng ký route trong `app.js`. Đã bổ sung `app.use('/api/dashboard', dashboardRoutes)`.
- Frontend: Sửa lỗi trang Tổng quan bị treo loading vô hạn do lỗi destructuring state và API thời tiết không phản hồi.
- Frontend: Thêm global timeout 10 giây cho `apiClient` để ngăn các request bị treo. Bổ sung fallback an toàn cho tất cả số liệu trên Dashboard.

## [2026-06-29] - Cải tiến chức năng Xuất báo cáo PDF

### Changed
- Frontend: Làm lại chức năng xuất báo cáo theo mẫu HTML Print để giữ tiếng Việt và cải thiện bố cục báo cáo (giống báo cáo quản lý thực tế hơn).
- Frontend: Thay thế bản PDF tạo bằng jsPDF/autotable thô cứng bằng phương pháp tạo CSS Print Template, render sang window print ẩn. Cải thiện thẩm mỹ, màu sắc báo cáo chuyên nghiệp.
- Frontend: Tinh chỉnh mẫu in báo cáo theo phong cách văn bản quản lý/hành chính, loại bỏ hoàn toàn các thành phần giao diện web (card, badge, nền xanh lớn). Bổ sung các bảng thông tin tổng hợp rõ ràng và phần ký nhận cuối trang, tự động lấy tên người dùng từ hệ thống.

## [2026-06-28] - Sửa lỗi Xuất PDF Báo cáo

### Fixed
- Frontend: Sửa lỗi crash khi xuất báo cáo PDF do cấu trúc dữ liệu mảng trả về rỗng (empty array). Bổ sung hàm phòng hờ `Array.isArray` và render các dòng hiển thị "Chưa có dữ liệu" an toàn.
- Frontend: Cập nhật thư viện `jspdf-autotable` theo cú pháp import ổn định `import autoTable from 'jspdf-autotable'` và gọi hàm độc lập để tránh lỗi undefined method trên object `doc` của jsPDF. Bổ sung bắt lỗi Console chi tiết.

---

## [2026-06-28] - Tích hợp API Báo cáo Tổng quan

### Added
- Backend: Tạo API `GET /api/reports/overview` tổng hợp số liệu từ các collections `CultivationArea`, `Expense`, `Harvest`, `FarmingLog`, `AiDiagnosis`.
- Backend: Tạo thư mục `reportRoutes`, `reportController`, và `reportService` xử lý logic gom nhóm doanh thu, chi phí, và đưa ra nhận định AI tự động.
- Frontend: Cập nhật trang `/reports` kết nối với API thực tế qua `axios`. Thay thế toàn bộ dữ liệu tĩnh (mock data) bằng dữ liệu động theo thời gian, loại cây, và khu vực.
- Frontend: Tối ưu hoá PDF xuất ra sử dụng chính xác dữ liệu từ bộ lọc đang hiển thị thay vì xuất dữ liệu mẫu. Xử lý trạng thái Empty, Loading Skeleton mượt mà.

---

## [2026-06-28] - Chức năng xuất PDF Báo cáo Canh tác

### Added
- Frontend: Tích hợp thư viện `jspdf` và `jspdf-autotable` để xuất báo cáo PDF chuyên nghiệp.
- Frontend: Thêm tiện ích xuất báo cáo (`exportReportPdf.js`), tổ chức lại dữ liệu trong `ReportsPage.jsx` thành object `reportData` thống nhất.
- Frontend: PDF xuất ra có đầy đủ Header hệ thống, Điều kiện báo cáo, Tóm tắt, Bảng tổng quan, Bảng khu canh tác, Cơ cấu chi phí và Nhận định quản lý. Text trên PDF được xử lý loại bỏ dấu tiếng Việt để tương thích chuẩn với JS PDF.

---

## [2026-06-28] - Báo cáo Tổng quan Canh tác

### Added
- Frontend: Tạo trang Báo cáo tổng quan (`/reports`) với dữ liệu mẫu tĩnh.
- Frontend: Tích hợp thư viện `recharts` để vẽ biểu đồ chi phí/doanh thu (BarChart) và cơ cấu chi phí (PieChart).
- Frontend: Xây dựng giao diện thẻ thống kê tổng quan, bảng hiệu quả từng khu canh tác, và khối nhận định/cảnh báo từ hệ thống.
- Frontend: Cập nhật Sidebar navigation và App router cho trang báo cáo.
- Frontend: Tinh chỉnh giao diện trang Báo cáo để chuyên nghiệp, thực tế và đồng bộ hơn với hệ thống Nông Trợ AI (bớt màu mè, layout thực tế, giảm bo góc quá đà).
- Frontend: Sửa lại thiết kế Sidebar active menu để hiển thị tinh tế hơn.

---

## [2026-06-28] - Hoàn thiện Lịch sử Chẩn đoán AI

### Added
- Frontend: Cập nhật giao diện modal Xem chi tiết cho lịch sử chẩn đoán, hỗ trợ xem thông tin bệnh, lưới hình ảnh, mức độ nghiêm trọng và gợi ý.
- Frontend: Hỗ trợ hiển thị riêng biệt giữa kết quả chẩn đoán thật (`ai-vision`) và trạng thái lỗi/không khả dụng (`ai-unavailable`).
- Frontend & Backend: Cung cấp tính năng xóa mềm (archivedAt) lịch sử chẩn đoán ngay từ bảng danh sách hoặc trong modal chi tiết.

---

## [2026-06-28] - Hỗ trợ phân tích nhiều ảnh cho Chẩn đoán AI

### Added
- Backend: Nâng cấp API `POST /api/ai-diagnosis` để nhận tối đa 3 ảnh (field `images`) trong một lần gửi.
- Backend: Cập nhật prompt Gemini để AI hiểu và so sánh nhiều ảnh của cùng một cây.
- Backend: Cập nhật schema `AiDiagnosis` thêm trường `images` (mảng) lưu nhiều ảnh.
- Frontend: Cải tiến giao diện chọn ảnh, hỗ trợ chọn nhiều ảnh (tối đa 3), hiển thị grid preview cho từng ảnh.
- Frontend: Gửi `formData` với nhiều field `images`. Thêm hiển thị thông báo "Đã phân tích X ảnh" trong trang kết quả và danh sách lịch sử.

---

## [2026-06-28] - Cải thiện giám sát và tối ưu mô hình Chẩn đoán AI

### Added
- Backend: Thêm API `GET /api/ai-diagnosis/health` để kiểm tra trạng thái khả dụng của AI Vision.
- Frontend: Tích hợp gọi API health check, hiển thị badge trạng thái AI ở góc trang và cảnh báo trước khi người dùng tải ảnh lên. Thêm nút "Kiểm tra lại AI".

### Changed
- Backend: Loại bỏ `gemini-2.0-flash` khỏi hệ thống vì lỗi thời. Sử dụng `gemini-2.5-flash` làm model chính và `gemini-3.5-flash` làm model dự phòng.
- Backend: Cấu hình `maxOutputTokens: 1000` và tắt `thinkingBudget` để tối ưu latency, tổng thời gian chờ timeout tăng nhẹ lên 15s.

---

## [2026-06-28] - Sửa lỗi lưu dữ liệu khi AI Vision quá tải

### Fixed
- Backend: Thêm giá trị `ai-unavailable` vào enum `source` của model `AiDiagnosis` để không bị lỗi 500 Validation Error.
- Backend: Cập nhật API trả về `success: true` cùng message "AI Vision tạm thời không khả dụng, vui lòng thử lại sau" khi rơi vào trường hợp fallback.

---

## [2026-06-28] - Nâng cấp độ tin cậy Chẩn đoán AI, xử lý minh bạch khi AI Vision không khả dụng.

### Changed
- Backend: Hủy bỏ `ruleBasedFallback`, thay bằng `aiUnavailableFallback`. Trả về `source = "ai-unavailable"`, `confidence = 0` thay vì cố tình đoán bừa.
- Backend: Cải tiến Prompt nghiêm ngặt hơn — yêu cầu AI trả về "Không đủ dữ liệu để kết luận" nếu ảnh mờ/không rõ, không đoán bệnh bừa bãi.
- Backend: Bắt buộc `diseaseCandidates` và `observations` phải có nội dung nếu AI trả kết quả thành công, nếu không sẽ chuyển sang fallback không khả dụng.
- Backend: Giảm `confidence` xuống tối đa 40% nếu kích thước file ảnh quá nhỏ (< 10KB).
- Frontend: Thay đổi giao diện khi `source === 'ai-unavailable'` — hiển thị badge "AI tạm thời không khả dụng", không hiển thị Confidence Ring, đổi nội dung History thành "Chưa chẩn đoán".
- Frontend: Thêm nhắc nhở nhẹ nếu người dùng không nhập Mô tả triệu chứng, và thêm lời khuyên "Để kết quả chính xác hơn, nên tải 2-3 ảnh rõ" dưới nút Phân tích.
- Frontend: Tăng thời gian chờ cảnh báo chậm lên 10 giây.

---

## [2026-06-28] - Tối ưu tốc độ Chẩn đoán AI, chuyển model nhanh khi Gemini quá tải.

### Changed
- Backend: Đổi chiến lược retry — mỗi model chỉ thử **1 lần**, chuyển model tiếp theo ngay khi gặp lỗi 429/500/503/504 (không delay, không retry cùng model).
- Backend: Thêm **timeout tổng 12 giây** — nếu quá 12s tự động fallback mà không treo server.
- Backend: Tối ưu prompt — gọn hơn, giới hạn output: recommendations≤4, diseaseCandidates≤3, observations≤4, preventionTips≤3.
- Backend: Bật `thinkingBudget: 0` để tắt thinking cho flash models, giảm latency.
- Backend: Log ngắn gọn: ghi model đang gọi, model nào lỗi, chuyển model nào, khi nào fallback.
- Frontend: Timer 8s — nếu API chưa trả sau 8s, đổi text phụ thành cảnh báo "AI đang xử lý hơi lâu...".
- Frontend: `finally` dọn timer, tắt loading và `analyzingTooLong` chắc chắn.

---

## [2026-06-28] - Sửa loading Chẩn đoán AI, thêm retry Gemini và hiển thị fallback rõ ràng.


### Fixed
- Frontend: Sửa lỗi loading quay hoài sau khi API trả kết quả — nguyên nhân do đọc sai cấu trúc response (`res.data.data` thay vì `res.data`).
- Frontend: Đảm bảo `setIsAnalyzing(false)` luôn chạy trong `finally` dù thành công hay lỗi.

### Added
- Backend: Retry Gemini tối đa 2 lần (chờ 1.8s mỗi lần) khi gặp lỗi 429/500/503.
- Backend: Hỗ trợ `GEMINI_FALLBACK_MODEL` — thử model dự phòng sau khi model chính thất bại.
- Backend: Cải thiện `ruleBasedFallback` khi không có mô tả triệu chứng — message rõ hơn về tình trạng AI quá tải.
- Frontend: Cảnh báo fallback chi tiết hơn: "Gemini AI đang quá tải... Hãy thử lại sau vài phút."
- Backend: Cập nhật `.env.example` với biến `GEMINI_FALLBACK_MODEL=gemini-2.0-flash`.

---

## [2026-06-28] - Nối trang Chẩn đoán AI với API thật.


### Added
- Frontend: Tạo `aiDiagnosisService.js` với `createAiDiagnosis`, `getAiDiagnoses`, `getAiDiagnosisById`, `deleteAiDiagnosis` — dùng `apiClient` hiện có.
- Frontend: Upload ảnh thật với preview `URL.createObjectURL`, validate định dạng (JPG/PNG/WEBP) và dung lượng (≤ 5MB), có nút X xóa ảnh.
- Frontend: Dropdown khu canh tác lấy từ `GET /api/cultivation-areas` thật. Hiển thị "Chưa có khu canh tác" nếu danh sách rỗng.
- Frontend: Gọi `POST /api/ai-diagnosis` khi bấm "Phân tích bằng AI", hiển thị kết quả AI thật (mainDiagnosis, diseaseCandidates, observations, recommendations, preventionTips, whenToAskExpert, disclaimer).
- Frontend: Badge "✦ AI Vision" hoặc "⚡ Dự phòng" theo `source`, cảnh báo khi fallback.
- Frontend: Phần "3 khả năng nghi ngờ" với thanh confidence bar.
- Frontend: Phần "Phòng ngừa" và "Khi nào cần hỏi chuyên gia" hiển thị nếu có dữ liệu.
- Frontend: Lịch sử chẩn đoán lấy từ `GET /api/ai-diagnosis` thật, hiển thị ảnh thumbnail, ngày giờ, kết quả, mức độ. Nút "Xem chi tiết" scroll lên và load lại kết quả.
- Frontend: Loading skeleton khi tải lịch sử, loading spinner khi phân tích, error message thân thiện.

---

## [2026-06-28] - Nâng cấp backend Chẩn đoán AI Vision với Gemini.


### Added
- Backend: Nâng cấp model `AiDiagnosis` với schema đầy đủ: `mainDiagnosis`, `diseaseCandidates`, `preventionTips`, `whenToAskExpert`, `aiProvider`, `aiModel`, `source` enum (`ai-vision` / `rule-based-fallback`), `rawAiResponse`.
- Backend: Tạo `aiDiagnosisService.js` tích hợp Gemini Vision API (`@google/genai`) — tải ảnh từ Cloudinary, gửi ảnh base64 + prompt tiếng Việt sang Gemini để chẩn đoán sâu bệnh cây trồng.
- Backend: Cơ chế fallback rule-based tự động khi `GEMINI_API_KEY` chưa set hoặc Gemini gọi thất bại — backend không crash.
- Backend: Cập nhật `aiDiagnosisController.js` sử dụng Gemini Vision service, `successResponse`/`errorResponse` chuẩn project, phân trang cho GET danh sách.
- Backend: Cài đặt package `@google/genai` (Gemini SDK chính thức của Google).
- Backend: Cập nhật `.env.example` với biến `GEMINI_API_KEY` và `GEMINI_MODEL`.
- Backend: Sửa bug `express.StepRouter` trong `aiDiagnosisRoutes.js`.

---


## [2026-06-24] - Tạo giao diện trang Chẩn đoán AI theo mockup đã chốt.

### Added
- Frontend: Tạo trang `/ai-diagnosis` (component `AIDiagnosisPage.jsx`) với đầy đủ các section:
  - Header banner có badge "CHẨN ĐOÁN", tiêu đề, mô tả, minh họa icon AI, nút "Lịch sử chẩn đoán".
  - Card upload ảnh: vùng kéo thả nét đứt, nút "Chọn ảnh", preview ảnh mẫu với trạng thái "Đã phân tích xong".
  - Form thông tin bổ sung: dropdown khu canh tác, loại cây, textarea mô tả triệu chứng (đếm ký tự 0/300), nút "Phân tích bằng AI".
  - Kết quả chẩn đoán mẫu: box tóm tắt nền vàng nhạt (trạng thái, mức độ, độ tin cậy 82%), khối "Nhận định", khối "Gợi ý xử lý" với icon check xanh, cảnh báo tham khảo.
  - Bảng "Lịch sử chẩn đoán gần đây" với 3 dòng dữ liệu mẫu, badge mức độ theo màu (Cao/Trung bình/Thấp), nút "Xem chi tiết", link "Xem tất cả lịch sử".
- Frontend: Cập nhật route `/ai-diagnosis` trong `App.jsx`.
- Frontend: Cập nhật `Sidebar.jsx` để nối liên kết "Chẩn đoán AI" tới trang `/ai-diagnosis`.
- Tất cả dữ liệu là mock/local, không gọi API thật, không upload ảnh thật.

---

## [2026-06-24] - Thêm quản lý tọa độ vĩ độ/kinh độ cho khu canh tác phục vụ xem thời tiết theo khu.

### Changed
- Frontend: Cập nhật form tạo và sửa khu canh tác (`CultivationAreaForm`), thay thế trường tọa độ chuỗi thành 2 input Vĩ độ (latitude) và Kinh độ (longitude) riêng biệt.
- Frontend: Cập nhật `CultivationAreaCreatePage` và `CultivationAreaEditPage` để thêm validation giá trị tọa độ (-90 đến 90 cho vĩ độ, -180 đến 180 cho kinh độ) và tự động trích xuất / append tọa độ vào `FormData` gửi lên API.
- Frontend: Cập nhật `CultivationAreaDetailPage` để hiển thị tọa độ Vĩ độ, Kinh độ rõ ràng. Nếu chưa có tọa độ sẽ hiển thị "Chưa có tọa độ".

---

## [2026-06-24] - Liên kết trang Thời tiết với khu canh tác thật và hỗ trợ tọa độ.

### Changed
- Backend: Cập nhật model `CultivationArea` thêm `latitude` và `longitude`.
- Backend: Cập nhật API tạo/sửa khu canh tác cho phép lưu tọa độ.
- Backend: Cập nhật API `GET /api/weather/overview` lấy tọa độ thật theo `cultivationAreaId`, kiểm tra quyền sở hữu, hỗ trợ fallback mặc định nếu khu chưa có tọa độ kèm thông báo warning. Bổ sung `protect` middleware cho route.
- Frontend: Cập nhật trang `WeatherPage` load danh sách khu canh tác thật từ API.
- Frontend: Gửi `cultivationAreaId` khi fetch thời tiết và hiển thị warning nếu dùng tọa độ mặc định.

---

## [2026-06-24] - Cập nhật hiển thị Nguy cơ mưa hôm nay trên trang Thời tiết.

### Changed
- Frontend: Cập nhật biến `rainChanceToday` lấy giá trị lớn nhất giữa xác suất mưa hiện tại và dự báo mưa lớn nhất trong ngày để hiển thị thông tin chính xác.
- Frontend: Đổi label card chỉ số từ "Khả năng mưa" thành "Nguy cơ mưa hôm nay" để người nông dân dễ hiểu và không thấy mâu thuẫn với thông số dự báo mưa.

---

## [2026-06-24] - Cập nhật logic khuyến nghị và cảnh báo thời tiết.

### Changed
- Backend: Sửa logic khuyến nghị thời tiết để xét cả dự báo mưa trong ngày (lấy giá trị lớn nhất giữa hiện tại và dự báo lượng mưa cao nhất trong ngày).
- Backend: Cập nhật các mức cảnh báo và gợi ý canh tác chi tiết hơn dựa trên rủi ro mưa, độ ẩm, nhiệt độ và sức gió theo đúng nghiệp vụ nông nghiệp (tránh phun thuốc, theo dõi nấm bệnh, tưới đúng giờ, v.v.).
- Backend: Parse dữ liệu dự báo 5 ngày trước khi tạo khuyến nghị để lấy được thông tin bao quát hơn về ngày hôm nay.

---

## [2026-06-24] - Nối giao diện trang Thời tiết với API backend thật.

### Changed
- Frontend: Tạo `weatherService.js` để gọi API lấy thời tiết.
- Frontend: Cập nhật `WeatherPage.jsx` để gọi API `GET /api/weather/overview` thông qua `weatherService` thay vì dùng dữ liệu mock.
- Frontend: Thay thế dữ liệu mẫu bằng dữ liệu thật từ API OpenWeather, bao gồm thời tiết hiện tại, dự báo 5 ngày, cảnh báo và gợi ý canh tác.
- Frontend: Hiển thị trạng thái loading khi đang lấy dữ liệu và trạng thái lỗi (kèm dữ liệu mẫu fallback) nếu API gọi thất bại.
- Frontend: Gắn sự kiện `Cập nhật` để tải lại dữ liệu thời tiết thực tế.

---

## [2026-06-24] - Sửa lỗi backend weather API và xử lý dữ liệu OpenWeather an toàn hơn.

### Fixed
- Backend: Sửa `weatherService.js` để xử lý lỗi API forecast một cách an toàn mà không làm sập API current weather, thêm log lỗi chi tiết không chứa API key.
- Backend: Cập nhật `weatherController.js` với logic parse dữ liệu chặt chẽ hơn cho các thuộc tính `current` và `forecast` để tránh lỗi sập server khi OpenWeather trả thiếu dữ liệu.
- Backend: API `GET /api/weather/overview` giờ đây trả về thành công kèm theo current weather ngay cả khi forecast gặp lỗi.

---

## [2026-06-23] - Thêm backend API thời tiết tích hợp OpenWeatherMap.

### Added
- Backend: Thêm `weatherService.js` để gọi API lấy thời tiết hiện tại và dự báo 5 ngày từ OpenWeatherMap.
- Backend: Thêm `weatherController.js` với logic phân tích dữ liệu, tự động tạo khuyến nghị canh tác (dựa trên mưa, độ ẩm, nhiệt độ, gió) và cảnh báo.
- Backend: Thêm API `GET /api/weather/overview` lấy thông tin tổng quan, hỗ trợ param `lat`, `lon`, `locationName` (fallback mặc định Bến chò).
- Backend: Cập nhật `.env.example` với biến `OPENWEATHER_API_KEY`.
- Backend: Mount route `/api/weather` vào `app.js`.

---

## [2026-06-23] - Nâng cấp giao diện Thời tiết: Thân thiện, sinh động và nghiệp vụ hơn.

### Changed
- Frontend: Tinh chỉnh lại trang `/weather` để giao diện có điểm nhấn, bớt khô cứng nhưng vẫn giữ nét chuyên nghiệp của phần mềm quản trị.
- Frontend: Làm mềm các card bằng góc bo tròn mềm mại (`rounded-2xl`), shadow cực nhẹ, và nền pastel điểm xuyết.
- Frontend: Cập nhật Header nhỏ gọn, thêm dropdown số ngày dự báo và icon trực quan.
- Frontend: Trình bày "Dự báo 5 ngày" thành 5 card ngang (horizontal cards) với thiết kế hiện đại, làm nổi bật ngày hiện tại.
- Frontend: Trình bày "Gợi ý canh tác hôm nay" trực quan hơn với icon to rõ (giọt nước, lá cây, con bọ) nằm gọn trong các vòng tròn trắng.
- Frontend: Cảnh báo thời tiết thiết kế lại với card nền vàng nhạt `amber-50`, nội dung rõ ràng, dễ nhìn, không chói mắt.
- Frontend: Nâng cấp biểu đồ "Diễn biến thời tiết" thành các thanh bar đôi (nhiệt độ & lượng mưa) nằm ngang xếp ngay bên cạnh thứ ngày, tối giản hóa việc xem xu hướng.
- Frontend: Đồng bộ màu xanh dương nhạt (sky/blue) cho các thông số thời tiết và xanh lá (emerald) cho nông nghiệp.

---

## [2026-06-23] - Điều chỉnh trang Thời tiết theo hướng dashboard nông nghiệp thực tế.

### Changed
- Frontend: Chuyển đổi giao diện trang `/weather` để giảm cảm giác "AI-generated UI" và giống với phần mềm quản lý nông nghiệp thực tế hơn.
- Frontend: Bỏ các card nổi/gradient trang trí, thay bằng header gọn gàng giống trang "Nhật ký canh tác".
- Frontend: Cấu trúc lại khối Thời tiết hiện tại thành một card thông tin duy nhất với bảng chỉ số rõ ràng.
- Frontend: Thêm nhãn mức độ ưu tiên (Cao/Trung bình/Thấp) cho danh sách "Khuyến nghị canh tác".
- Frontend: Thay đổi "Dự báo 5 ngày" từ dạng card to sang bảng dữ liệu (table) gọn gàng có cột gợi ý đi kèm.
- Frontend: Cập nhật cảnh báo thời tiết thành list gọn nhẹ, loại bỏ các màu nền quá chói.
- Frontend: Thay thế biểu đồ cũ bằng bảng "Xu hướng nhiệt độ & lượng mưa" dạng thanh mảnh, mang tính dữ liệu quản lý.
- Frontend: Cập nhật `weatherMockData.js` với các từ vựng nghiệp vụ nông nghiệp sát thực tế (phun thuốc, nấm lá, bón phân vãi,...).

---

## [2026-06-23] - Tinh chỉnh giao diện trang Thời tiết.

### Changed
- Frontend: Thiết kế lại trang `/weather` gọn gàng và giống dashboard chuyên nghiệp hơn.
- Frontend: Thu nhỏ Hero header, di chuyển thanh lọc lên cùng dòng hoặc liền kề.
- Frontend: Chia layout 2 cột chính (7-5 hoặc 8-4): Cột trái rộng hiển thị Thời tiết hôm nay và Dự báo 5 ngày dạng lưới 5 ô; Cột phải hẹp hiển thị Cảnh báo thời tiết (dạng danh sách) và Gợi ý canh tác (dạng timeline).
- Frontend: Biểu đồ được thu gọn chiều cao xuống mức tối thiểu nhưng vẫn rõ ràng.
- Frontend: Chuẩn hóa font chữ, icon nhỏ vừa phải, màu sắc dịu nhẹ, tránh rối mắt. Cập nhật `weatherMockData.js` với danh sách cảnh báo nhiều dòng.

---

## [2026-06-23] - Tạo giao diện trang Thời tiết với dữ liệu mẫu.

### Added
- Frontend: Tạo trang `/weather` (component `WeatherPage.jsx`) với các phần: Hero header, 4 thẻ chỉ số nhanh, Bộ lọc, Thời tiết hôm nay, Dự báo 5 ngày, Gợi ý canh tác, Cảnh báo thời tiết, Biểu đồ.
- Frontend: Tạo file `weatherMockData.js` chứa dữ liệu tĩnh mẫu cho trang Thời tiết (chưa gọi API thật).
- Frontend: Cập nhật route `/weather` trong `App.jsx`.
- Frontend: Cập nhật `Sidebar.jsx` để nối liên kết "Thời tiết" tới trang `/weather`.

---

## [2026-06-23] - Thêm sửa và xóa mềm Nhật ký canh tác.

### Added
- Backend: Thêm API `PUT /api/cultivation-areas/:cultivationAreaId/farming-logs/:logId` để cập nhật nhật ký canh tác.
- Backend: Thêm API `PATCH /api/cultivation-areas/:cultivationAreaId/farming-logs/:logId/archive` để xóa mềm nhật ký canh tác.
- Frontend: Bảng Nhật ký canh tác hiển thị dữ liệu thật và nối nút Sửa/Xóa.
- Frontend: Nút Sửa tải dữ liệu lên form, đổi tiêu đề thành "Sửa nhật ký canh tác", tạm ẩn phần cập nhật ảnh và gửi PUT request khi lưu.
- Frontend: Nút Xóa hiện hộp thoại xác nhận thân thiện, gửi PATCH archive và tải lại dữ liệu.

---

## [2026-06-22] - Sửa lỗi upload ảnh Cloudinary cho nhật ký canh tác.

### Fixed
- `backend/src/services/cloudinaryService.js`: Sửa lỗi upload stream của Cloudinary bằng cách import module `stream` của Node.js và sử dụng `stream.Readable` để tạo luồng thay cho `stream.end(buffer)`, giúp upload buffer ổn định hơn từ memoryStorage của multer.

---

## [2026-06-22] - Sửa lỗi banner Cloudinary còn hiển thị sau khi tạo nhật ký canh tác thành công.

### Fixed
- `backend/src/controllers/farmingLog.controller.js`: Xóa điều kiện kiểm tra cứng `process.env.CLOUDINARY_CLOUD_NAME !== 'cloud_name_cua_ban'` để không chặn nếu file `.env` đã có đủ 3 biến cấu hình.
- `frontend/src/components/farming-logs/FarmingLogForm.jsx`: Đảm bảo gọi `setSubmitError('')` trong block xử lý thành công trước khi callback `onSave` để clear sạch state lỗi.

---

## [2026-06-22] - Sửa lỗi đọc cấu hình Cloudinary khi upload ảnh nhật ký canh tác.

### Fixed
- `backend/src/config/cloudinary.js`: Thêm import `env.js` ở đầu file để đảm bảo `dotenv.config()` luôn chạy trước khi cấu hình `cloudinary.config()`. Khắc phục lỗi `process.env` bị `undefined` khiến server báo thiếu cấu hình dù file `.env` đã có.
- `backend/src/server.js`: Đổi thứ tự import để `env.js` load trước `app.js`.

---

## [2026-06-22] - Thêm upload ảnh minh chứng khi tạo nhật ký canh tác.


### Added
- `backend/src/middlewares/uploadMiddleware.js`: Thêm `uploadFarmingLogImages` — multer `array('images', 5)`, cùng fileFilter và limit 5MB đã có, xử lý lỗi `LIMIT_FILE_SIZE` và `LIMIT_UNEXPECTED_FILE` tiếng Việt.
- `backend/src/controllers/farmingLog.controller.js`: Thêm import `uploadImageBuffer`, `deleteImageByPublicId`. `createFarmingLog` kiểm tra `req.files`, upload từng ảnh lên Cloudinary folder `nong-tro-ai/farming-logs`, rollback ảnh đã upload nếu tạo bản ghi lỗi.
- `backend/src/routes/farmingLog.routes.js`: Gắn `uploadFarmingLogImages` middleware trước `createFarmingLog` trên route `POST`.

### Changed
- `frontend/src/components/farming-logs/FarmingLogForm.jsx`:
  - Bỏ UI "Chưa hỗ trợ upload thật", thay bằng input file thật + drop zone.
  - Preview thumbnail ảnh đã chọn, nút X bỏ từng ảnh.
  - Validate định dạng (JPG/PNG/WEBP), kích thước (≤ 5MB), số lượng (≤ 5) trên frontend trước khi submit.
  - Gửi `FormData` khi có ảnh (multipart/form-data), gửi JSON khi không có ảnh — không set `Content-Type` thủ công.
  - Nút đổi text: "Đang tải ảnh..." khi có ảnh, "Đang lưu..." khi không có.
  - Revoke object URLs khi reset form hoặc hủy.
- `frontend/src/components/farming-logs/FarmingLogTable.jsx`:
  - Cột "Hình ảnh": hiển thị thumbnail nhỏ (32x32px) của ảnh đầu tiên từ `log._raw.images[0].secureUrl` nếu có.
  - Badge hiển thị số ảnh dạng "N ảnh" thay vì chỉ số.
  - Không có ảnh: hiển thị "—".

---

## [2026-06-22] - Nối form ghi nhật ký canh tác với API tạo dữ liệu thật.


### Changed
- Cập nhật `frontend/src/components/farming-logs/FarmingLogForm.jsx`:
  - Nhận prop `areas` (danh sách khu thật) và `defaultAreaId` từ page thay vì dùng SAMPLE_AREAS hardcode.
  - Thêm mapping `ACTIVITY_TYPE_ENUM` (label tiếng Việt → API enum) trước khi gửi.
  - `handleSubmit` gọi `POST /api/cultivation-areas/:cultivationAreaId/farming-logs` bằng `apiClient`.
  - Thêm `isSubmitting` state: disable toàn bộ inputs và đổi nút thành `Loader2 + "Đang lưu..."` trong khi chờ.
  - Thêm banner lỗi `submitError` dưới header form khi API trả lỗi.
  - Validate đủ 4 trường bắt buộc trước khi gửi; lỗi hiện ngay dưới từng field.
  - Sau khi API thành công: reset form, gọi `onSave()` để page reload bảng.
  - Upload ảnh giữ nguyên UI placeholder, chưa gửi `images`.
- Cập nhật `frontend/src/pages/FarmingLogsPage.jsx`:
  - `handleSave` (sau khi form thành công): hiện toast "Tạo nhật ký canh tác thành công.", đóng form, gọi `fetchLogs` để bảng cập nhật ngay mà không reload trang.
  - Truyền `areas` và `defaultAreaId={selectedAreaId}` xuống `FarmingLogForm`.

---

## [2026-06-22] - Nối trang Nhật ký canh tác với API lấy danh sách dữ liệu thật.


### Changed
- Cập nhật `frontend/src/pages/FarmingLogsPage.jsx`:
  - Gọi `GET /api/cultivation-areas` khi mount để lấy danh sách khu canh tác thật, tự chọn khu đầu tiên.
  - Gọi `GET /api/cultivation-areas/:cultivationAreaId/farming-logs` để lấy nhật ký thật từ MongoDB.
  - Bỏ toàn bộ dữ liệu mẫu hardcode (`SAMPLE_LOGS`), bảng hiển thị dữ liệu thật.
  - Filter Khu canh tác dùng danh sách thật từ API; Loại hoạt động, Từ ngày, Đến ngày gửi query đến backend khi bấm nút "Lọc".
  - Loading state: skeleton 3 dòng trong bảng khi đang tải.
  - Error state: banner đỏ thân thiện khi API lỗi.
  - Empty state 2 trường hợp: (1) không có khu canh tác, (2) có khu nhưng chưa có nhật ký.
  - Map `activityType` enum → tiếng Việt trước khi hiển thị.
  - Format `activityDate` ISO → "dd/mm/yyyy HH:mm" hoặc "dd/mm/yyyy".
  - Dùng `apiClient` có sẵn, không tạo axios mới.

### Notes
- Nút Sửa và Xóa trong bảng chưa gọi API — placeholder `console.log` và toast thông báo.
- Form ghi nhật ký bên phải chưa submit thật — sẽ nối API ở bước tiếp theo.

---

## [2026-06-22] - Thêm API lấy danh sách nhật ký canh tác.


### Added
- Thêm `getFarmingLogs` vào `backend/src/controllers/farmingLog.controller.js`.
  - Hỗ trợ phân trang (`page`, `limit`, tối đa 100 bản ghi/trang).
  - Lọc theo `activityType` (nếu đúng enum), khoảng ngày `dateFrom`/`dateTo` (tự động set end-of-day cho dateTo).
  - Tìm kiếm `keyword` theo regex không phân biệt hoa thường trên ba trường: `content`, `performer`, `note`.
  - Sắp xếp: `activityDate` giảm dần → `createdAt` giảm dần.
  - Chỉ trả bản ghi `archivedAt: null` (không xóa mềm).
- Thêm route `GET /api/cultivation-areas/:cultivationAreaId/farming-logs` vào `backend/src/routes/farmingLog.routes.js`.

---

## [2026-06-22] - Thêm backend API tạo nhật ký canh tác.


### Added
- Tạo model `FarmingLog` tại `backend/src/models/FarmingLog.js`, collection `farminglogs`.
  - Fields: `user`, `cultivationArea`, `activityType` (enum), `activityDate`, `content`, `performer`, `note`, `images` (metadata array), `archivedAt`.
  - 4 compound indexes đảm bảo truy vấn nhanh theo user + khu + ngày.
  - `toJSON` transform chuẩn: `_id → id`, `__v → version`.
- Tạo controller `createFarmingLog` tại `backend/src/controllers/farmingLog.controller.js`.
  - Validate `activityType` (bắt buộc, đúng enum), `activityDate` (bắt buộc, parse Date), `content` (min 2 ký tự).
  - `user` luôn lấy từ token JWT, `cultivationArea` từ URL params — không nhận từ body.
  - Kiểm tra khu canh tác tồn tại, thuộc user, không bị archived trước khi tạo.
  - Trả 404 rõ ràng tiếng Việt nếu không tìm thấy hoặc không có quyền.
- Tạo route `POST /api/cultivation-areas/:cultivationAreaId/farming-logs` tại `backend/src/routes/farmingLog.routes.js`.
- Mount route vào `backend/src/app.js`.

### Security
- Endpoint yêu cầu JWT (`protect` middleware).
- Kiểm tra quyền sở hữu khu canh tác trước khi ghi nhật ký.
- Client không thể tự set `user`, `cultivationArea`, `archivedAt`.

---

## [2026-06-22] - Polish nhẹ giao diện trang Nhật ký canh tác.


### Changed
- `FarmingLogTable.jsx`: Header bảng rõ hơn (nền `slate-100`, border đậm hơn), hover row dùng `emerald-50/40` nhẹ nhàng hơn.
- `FarmingLogTable.jsx`: Nút Sửa/Xóa luôn hiện màu nền + border (xanh/đỏ nhẹ), opacity từ 30% → 100% khi hover row — nhìn rõ là có thể bấm.
- `FarmingLogForm.jsx`: Thêm wrapper `Field` dùng chung để spacing giữa các field đồng đều (`space-y-4`).
- `FarmingLogForm.jsx`: Body form có `overflow-y-auto` để scroll độc lập khi màn hình nhỏ, footer nút Hủy/Lưu cố định (`shrink-0`) không bị đẩy ra ngoài màn hình.
- `FarmingLogForm.jsx`: Input nền trắng thay `slate-50`, viền rõ hơn khi focus.
- `FarmingLogForm.jsx`: Badge "Chưa hỗ trợ upload thật" tone xuống xám nhạt, ít gây chú ý.

---

## [2026-06-22] - Thêm giao diện trang Nhật ký canh tác bằng dữ liệu mẫu.


### Added
- Trang `/farming-logs` với đầy đủ giao diện nhật ký canh tác (dữ liệu mẫu, chưa nối API).
- Component `FarmingLogTable.jsx` tại `frontend/src/components/farming-logs/`: bảng hiển thị nhật ký với badge màu theo loại hoạt động, nút Sửa/Xóa hiện khi hover.
- Component `FarmingLogForm.jsx` tại `frontend/src/components/farming-logs/`: panel form bên phải gồm chọn khu canh tác, grid loại hoạt động dạng button màu, ngày thực hiện, nội dung, người thực hiện, khu upload ảnh placeholder, ghi chú.
- Bộ lọc 4 điều kiện: Khu canh tác, Loại hoạt động, Từ ngày, Đến ngày.
- Sidebar: Đổi "Nhật ký" thành "Nhật ký canh tác", path `#` → `/farming-logs`.
- Badge màu theo loại hoạt động: Bón phân (xanh lá), Tưới nước (xanh dương), Phun thuốc (cam), Kiểm tra sâu bệnh (đỏ), Làm cỏ (tím), Thu hoạch (emerald), Ghi chú/Khác (xám).
- Responsive: Desktop — bảng trái, form bên phải khi mở; màn hình nhỏ — form xuống dưới.

### Notes
- Chưa gọi API backend. Tất cả dữ liệu là mock/local.
- Upload ảnh chỉ là placeholder, chưa kết nối Cloudinary.
- Nút Sửa hiện tại chỉ log console, chờ nối API thật.

---

## [2026-06-22] - Thêm sửa và xóa mềm thu hoạch trên trang Chi phí & Thu hoạch.


### Added
- Backend: `PUT /api/cultivation-areas/:cultivationAreaId/harvests/:harvestId` — cập nhật thu hoạch.
- Backend: `PATCH /api/cultivation-areas/:cultivationAreaId/harvests/:harvestId/archive` — xóa mềm thu hoạch.
- Frontend: Bảng Thu hoạch có nút Sửa (bút chì) và Xóa (thùng rác) xuất hiện khi hover từng dòng.
- Nút Sửa mở lại `HarvestFormModal` với tiêu đề "Sửa thu hoạch", form điền sẵn dữ liệu cũ, nút Submit đổi thành "Cập nhật thu hoạch".
- Nút Xóa hiện hộp confirm thân thiện, gọi PATCH archive rồi reload bảng và stats.

---

## [2026-06-21] - Thêm sửa và xóa mềm chi phí trên trang Chi phí & Thu hoạch.

### Added
- Backend: `PUT /api/cultivation-areas/:cultivationAreaId/expenses/:expenseId` — cập nhật chi phí.
- Backend: `PATCH /api/cultivation-areas/:cultivationAreaId/expenses/:expenseId/archive` — xóa mềm chi phí.
- Frontend: Bảng Chi phí có nút Sửa (bút chì) và Xóa (thùng rác) xuất hiện khi hover từng dòng.
- Nút Sửa mở lại `ExpenseFormModal` với tiêu đề "Sửa chi phí", form điền sẵn dữ liệu cũ, nút Submit đổi thành "Cập nhật chi phí".
- Nút Xóa hiện hộp confirm, gọi PATCH archive rồi reload bảng và stats.

---

## [2026-06-21] - Thêm modal ghi thu hoạch mới trên trang Chi phí & Thu hoạch.

### Added
- Tạo component `HarvestFormModal.jsx` tại `frontend/src/components/costs/`.
- Nhấn nút "+ Ghi thu hoạch" mở modal nhập liệu gồm: tiêu đề, ngày, sản lượng, đơn giá, chất lượng, thương lái.
- Doanh thu tạm tính tự cập nhật real-time khi điền sản lượng/đơn giá.
- Modal gửi `POST /api/cultivation-areas/:cultivationAreaId/harvests`, cập nhật bảng thu hoạch và stats ngay sau khi lưu.

---

## [2026-06-21] - Thêm tạo khu canh tác nhanh trong modal ghi chi phí.

### Changed
- Cập nhật `ExpenseFormModal.jsx`: thêm panel tạo khu canh tác nhanh ngay bên trong modal.
- Sau khi tạo khu, dropdown tự chọn khu vừa tạo, không đóng modal ghi chi phí.
- Thêm prop `onAreasRefresh` để đồng bộ lại danh sách khu canh tác trên trang sau khi tạo.

---

## [2026-06-21] - Thêm modal ghi chi phí mới trên trang Chi phí & Thu hoạch.

### Added
- Tạo component `ExpenseFormModal.jsx` tại `frontend/src/components/costs/`.
- Nhấn nút "+ Ghi chi phí" trên trang /costs-harvests mở modal nhập liệu.
- Modal gửi `POST /api/cultivation-areas/:cultivationAreaId/expenses` với dữ liệu thực, cập nhật bảng chi phí và stats ngay sau khi lưu.

---

## [2026-06-21] - Sửa lỗi tải dữ liệu trên trang Chi phí & Thu hoạch.

### Fixed
- Sửa tính tổng thống kê trang Chi phí & Thu hoạch từ dữ liệu thật (tính trực tiếp từ danh sách items để tránh lỗi summary).
- Sửa lỗi sử dụng `apiClient.all` không hợp lệ (gây undefined function) thay bằng `Promise.all` khi tải dữ liệu chi phí và thu hoạch.
- Thêm `console.error` chi tiết khi có lỗi gọi API để dễ dàng debug.

---

## [2026-06-21] - Nối giao diện Chi phí & Thu hoạch với API thực.

### Changed
- Cập nhật `CostsHarvestsPage.jsx` để fetch dữ liệu thực từ API danh sách khu canh tác, chi phí và thu hoạch.
- Thay thế các giá trị tổng thống kê (chi phí, thu hoạch, doanh thu) bằng dữ liệu từ API.
- Hỗ trợ format tiền tệ và ngày tháng, xử lý state loading, error và empty list.

---

## [2026-06-21] - Thêm API lấy danh sách thu hoạch theo khu canh tác.

### Added
- Thêm API `GET /api/cultivation-areas/:cultivationAreaId/harvests` để lấy danh sách thu hoạch.
- Hỗ trợ phân trang, lọc, tìm kiếm và tính tổng (`totalQuantity`, `totalRevenue`).

---

## [2026-06-21] - Thêm API tạo thu hoạch liên kết với khu canh tác.

### Added
- Thêm model `Harvest` cho module thu hoạch.
- Thêm API `POST /api/cultivation-areas/:cultivationAreaId/harvests` để tạo thu hoạch.
- Thêm logic tự động tính `totalRevenue` và kiểm tra hợp lệ dữ liệu cơ bản.

---

## [2026-06-21] - Thêm API lấy danh sách chi phí theo khu canh tác.

### Added
- Thêm API `GET /api/cultivation-areas/:cultivationAreaId/expenses` để lấy danh sách chi phí.
- Hỗ trợ phân trang, lọc, tìm kiếm và tính tổng tiền (`totalAmount`).

---

## [2026-06-18] - Thêm backend tạo chi phí liên kết với khu canh tác.

### Added
- Thêm model `Expense` cho module chi phí.
- Thêm API `POST /api/cultivation-areas/:cultivationAreaId/expenses` để tạo chi phí.
- Thêm logic kiểm tra quyền và trạng thái khu canh tác trước khi tạo chi phí.

---

## [2026-06-15] - Thêm giao diện trang Chi phí & Thu hoạch với dữ liệu demo.

### Added
- Trang /costs-harvests với hero banner ảnh ruộng lúa thực tế.
- 4 card thống kê: Tổng chi phí, Sản lượng, Doanh thu tạm tính, Lợi nhuận dự kiến.
- Bộ lọc: tìm kiếm, lọc khu canh tác, loại giao dịch, tháng, trạng thái.
- Bảng chi phí gần đây và bảng thu hoạch gần đây với dữ liệu demo.
- Biểu đồ cột CSS chi phí vs doanh thu theo 6 tháng.
- Section hiệu quả theo 3 khu canh tác (doanh thu, chi phí, lợi nhuận, tỷ suất).

---


## [2026-06-15] - Cập nhật sidebar: thay Mùa vụ bằng Chi phí & Thu hoạch và thêm trang placeholder.

### Changed
- Gộp chức năng Mùa vụ, Chi phí, Thu hoạch lại thành một mục lớn Chi phí & Thu hoạch (đường dẫn /costs-harvests) trên Sidebar để tối giản thao tác, sử dụng icon Wallet.
- Xóa các đường dẫn rời rạc cũ trên Sidebar.

### Added
- Tạo trang UI placeholder CostsHarvestsPage.jsx cho chức năng quản lý chi phí và thu hoạch.

---


## [2026-06-15] - Nâng cấp UI thẻ mùa vụ trong section danh sách mùa vụ.

### Changed
- Thêm 3 nút chức năng (Xem chi tiết, Sửa, Lưu trữ) vào thẻ mùa vụ ở trang danh sách chi tiết (hiện đang gắn alert placeholder).
- Bổ sung logic tự động tính số ngày của khoảng thời gian mùa vụ dựa trên ngày bắt đầu và kết thúc dự kiến.

---


## [2026-06-15] - Thêm section danh sách mùa vụ vào trang chi tiết khu canh tác.

### Added
- Tạo component SeasonListSection dưới trang chi tiết để hiển thị danh sách mùa vụ từ API GET /api/cultivation-areas/:id/seasons.
- Xây dựng layout responsive cho Card mùa vụ, bao gồm filter tìm kiếm cơ bản, empty state.

---


## [2026-06-15] - Thêm API lấy danh sách mùa vụ theo khu canh tác.

### Added
- Endpoint GET /api/cultivation-areas/:cultivationAreaId/seasons với đầy đủ các tính năng: phân trang, sắp xếp, tìm kiếm theo tên/mã, và lọc theo trạng thái/cây trồng, áp dụng nghiêm ngặt bảo mật chủ sở hữu.

---


## [2026-06-15] - Thêm API tạo mùa vụ cho khu canh tác theo user đăng nhập.

### Added
- Endpoint POST /api/cultivation-areas/:cultivationAreaId/seasons cho phép tạo mùa vụ. Đã thêm đầy đủ validation thời gian, trạng thái và bảo mật quyền sở hữu khu canh tác.

---


## [2026-06-15] - Tạo model Season để chuẩn bị quản lý mùa vụ theo khu canh tác.

### Added
- Tạo Mongoose model Season trong file ackend/src/models/Season.js với đầy đủ schema, validation logic và index nhằm quản lý các chiến dịch canh tác.

---


## [2026-06-15] - Fix nút sửa trên card khu canh tác và thêm xóa mềm khu canh tác.

### Added
- API PATCH /api/cultivation-areas/:id/archive cho phép xóa mềm khu canh tác (chuyển status thành archived).

### Fixed
- Nút Sửa và Xóa trên card ở trang danh sách khu canh tác đã được gắn sự kiện chính xác, không bị đụng độ (click nhầm vào component cha) do đã thêm e.stopPropagation().
- Cập nhật luồng xóa mềm: Có hộp thoại confirm an toàn, nếu thành công sẽ loại bỏ item khỏi danh sách hiển thị.

---


## [2026-06-15] - Fix điều hướng và submit chỉnh sửa khu canh tác.

### Fixed
- Cập nhật nút Chỉnh sửa ở trang chi tiết ưu tiên sử dụng rea._id || area.id để navigate chính xác sang màn hình chỉnh sửa.
- Kiểm tra lại toàn bộ component và route, xác nhận luồng submit hoạt động trơn tru sau khi fix lỗi validation.

---


## [2026-06-15] - Fix trang chỉnh sửa khu canh tác gửi request PUT khi lưu.

### Fixed
- Cập nhật hàm alidate trong CultivationAreaEditPage.jsx để ép kiểu String trước khi gọi .trim(), ngăn chặn lỗi runtime Javascript văng ngầm (khiến request API không được gửi đi).
- Bọc luồng parse tọa độ coordinates vào khối 	ry...catch an toàn.
- Đảm bảo request gửi bằng form-data thành công.

---


## [2026-06-15] - Fix luồng chỉnh sửa khu canh tác từ frontend đến API cập nhật.

### Fixed
- Frontend: Sửa lỗi cấu hình Content-Type: multipart/form-data thủ công cho Axios khiến boundary của form bị mất, dẫn đến backend nhận dữ liệu bị rỗng khi gọi API Create/Update.
- Bỏ qua override headers trên request PUT và POST liên quan đến FormData trong CultivationAreaEditPage.jsx và CultivationAreaCreatePage.jsx.
- Frontend: Thêm cơ chế kiểm tra safety render cho ormData trước khi hiển thị form.

---


## [2026-06-15] - Thêm trang chỉnh sửa khu canh tác và nối API cập nhật.

### Added
- Frontend: Tạo trang CultivationAreaEditPage.jsx tại route /cultivation-areas/:id/edit.
- Frontend: Mở khóa nút chỉnh sửa tại trang chi tiết để điều hướng đến trang chỉnh sửa.
- Kết nối form tạo khu canh tác cũ (CultivationAreaForm) để đổ dữ liệu sửa từ API GET.
- Cập nhật hàm xử lý submit để nối dữ liệu (gồm cả upload thay ảnh) vào API PUT /api/cultivation-areas/:id.

---


## [2026-06-15] - Thêm API cập nhật khu canh tác với hỗ trợ thay ảnh Cloudinary.

### Added
- Backend: Thêm updateCultivationArea controller.
- Backend: Thêm route PUT /api/cultivation-areas/:id có auth và upload middleware.
- Upload ảnh mới, lưu metadata, tự động xóa ảnh cũ trên Cloudinary.
- Rollback xóa ảnh mới nếu lỗi DB.

---


## [2026-06-15] - Thêm trang chi tiết khu canh tác lấy dữ liệu từ API.

### Added
- Frontend: Tạo trang CultivationAreaDetailPage.jsx tại route /cultivation-areas/:id.
- Frontend: Gọi API GET /api/cultivation-areas/:id để lấy và hiển thị chi tiết thông tin mùa vụ.
- Frontend: Thêm các trạng thái loading, lỗi (401, 404, server error).
- Cập nhật App.jsx và CultivationAreaListPage.jsx để điều hướng khi nhấn vào thẻ khu canh tác.

---


## [2026-06-14] - Thêm API xem chi tiết khu canh tác theo user đăng nhập.

### Added
- Thêm `getCultivationAreaById` xử lý `GET /api/cultivation-areas/:id`.
- Bảo mật: Yêu cầu token, bắt buộc khu canh tác phải thuộc quyền sở hữu của user (`user: req.user._id`). Nếu không thuộc hoặc không tồn tại sẽ ẩn và trả lỗi 404.
- Kiểm tra hợp lệ MongoDB ObjectId cho param `:id`, trả về 400 nếu sai định dạng.

---

## [2026-06-14] - Nối trang danh sách khu canh tác với API backend.

### Changed
- Cập nhật `frontend/src/pages/CultivationAreaListPage.jsx` sử dụng hook `useEffect` và `apiClient` để fetch dữ liệu thay vì dùng `MOCK_AREAS`.
- Hiển thị đúng các trạng thái "Loading", báo lỗi (bao gồm lỗi 401 Session và lỗi Network), và màn hình Empty State thân thiện nếu chưa có khu canh tác.
- Tự động fallback ảnh nếu không có ảnh tải lên qua Cloudinary.
- Cập nhật `CultivationAreaCard.jsx` hiển thị đúng tiếng Việt cho Cây trồng, Giai đoạn hiện tại, và bổ sung dòng hiển thị thông tin nâng cao (Ngày bắt đầu, Thu hoạch dự kiến, Số lượng cây).

---

## [2026-06-14] - Thêm API lấy danh sách khu canh tác theo user đăng nhập.

### Added
- Thêm logic `getCultivationAreas` xử lý API `GET /api/cultivation-areas`.
- Hỗ trợ phân trang (`page`, `limit`), sắp xếp (`sort`), tìm kiếm theo tên hoặc địa điểm (`search`), lọc theo trạng thái (`status`, `cropType`, `currentStage`).
- Trả về format chuẩn bao gồm data `items` và `pagination`.
- Bảo mật trả về đúng data của người dùng thông qua Token (ẩn đi các bản ghi đã archived mặc định).

---

## [2026-06-14] - Sửa lỗi hiển thị tiếng Việt trên component Tóm tắt thông tin khu canh tác.

### Fixed
- Cập nhật `frontend/src/components/cultivation/CultivationFormSummary.jsx` sử dụng logic lookup `getOptionLabel` để hiển thị nhãn tiếng Việt đúng chuẩn từ mã value (ví dụ `durian` -> Sầu riêng) thay vì báo `Chưa chọn`.

---

## [2026-06-14] - Nối form tạo khu canh tác với API backend.

### Changed
- Cập nhật frontend options (`cropType`, `currentStage`, `waterSource`, `farmingMethod`) khớp chuẩn với cấu trúc backend enum trong file `CultivationAreaForm.jsx`.
- Nối API thực trong trang `CultivationAreaCreatePage.jsx`: gửi file qua `FormData` kèm thông tin khu canh tác tới POST `/api/cultivation-areas`.
- Hiển thị phản hồi loading state (disable nút) và xử lý hiển thị lỗi từ API chi tiết.

---

## [2026-06-14] - Thêm API tạo mới khu canh tác với hỗ trợ upload ảnh Cloudinary.

### Added
- Thêm controller `backend/src/controllers/cultivationArea.controller.js` với chức năng tạo khu canh tác.
- Thêm route `POST /api/cultivation-areas` vào `backend/src/routes/cultivationArea.routes.js` và mount vào `app.js`.
- Endpoint hỗ trợ nhận data `application/json` hoặc `multipart/form-data`.
- Upload ảnh qua Cloudinary nếu có file đính kèm, hỗ trợ xóa ảnh tạm nếu database lưu lỗi.
- Đảm bảo tính bảo mật (lấy User từ token JWT, ép cứng `status: active`, loại bỏ quyền thay đổi các field đặc biệt).

---

## [2026-06-14] - Cấu hình Cloudinary và Multer middleware để chuẩn bị upload ảnh khu canh tác.

### Added
- Cài đặt `cloudinary` và `multer`.
- Thêm cấu trúc config cho Cloudinary `backend/src/config/cloudinary.js`.
- Thêm upload middleware giới hạn ảnh 5MB, format JPG/PNG/WEBP tại `backend/src/middlewares/uploadMiddleware.js`.
- Thêm Cloudinary service tại `backend/src/services/cloudinaryService.js` để upload stream từ buffer và delete ảnh.

---

## [2026-06-14] - Tạo Mongoose model CultivationArea cho module Khu canh tác.

### Added
- Tạo model `CultivationArea` tại `backend/src/models/CultivationArea.js` với đầy đủ cấu trúc dữ liệu theo spec, schema methods và middlewares.

---

## [2026-06-14] - Thiết kế dữ liệu và API contract production-ready cho module Khu canh tác.

### Changed
- Cập nhật schema `cultivation_areas` trong `docs/DATABASE.md`: thêm `user` (ref User), chuẩn hóa diện tích `areaSizeM2`, `image` object để lưu metadata từ Cloudinary, `archivedAt`, `version`, và các index cần thiết.
- Cập nhật contract API Khu canh tác trong `docs/API_SPEC.md`: ràng buộc bắt buộc login, lấy `userId` từ token, kiểm tra quyền sở hữu (chỉ xem/sửa/xóa dữ liệu của mình), hỗ trợ `multipart/form-data` cho upload ảnh, và dùng soft-delete cho thao tác DELETE.

---

## [2026-06-14] - Khởi tạo tài liệu nền cho đồ án

### Added

* Thêm tài liệu yêu cầu sản phẩm `docs/PRD.md`.
* Thêm tài liệu kiến trúc hệ thống `docs/ARCHITECTURE.md`.
* Thêm tài liệu thiết kế cơ sở dữ liệu `docs/DATABASE.md`.
* Thêm tài liệu đặc tả API `docs/API_SPEC.md`.
* Thêm tài liệu định hướng giao diện `docs/UI_DESIGN.md`.
* Thêm tài liệu ghi lịch sử thay đổi `docs/CHANGELOG.md`.

### Notes

* Đây là bộ tài liệu nền trước khi bắt đầu code frontend và backend.
* Các tài liệu này giúp Antigravity và người phát triển giữ đúng phạm vi đề tài.
* Phạm vi hệ thống tập trung vào quản lý canh tác đa cây trồng, không mở rộng sang marketplace, thanh toán, giao hàng hoặc mạng xã hội.

---

## [2026-06-14] - Khởi tạo rules và skills cho AI coding agent

### Added

* Thêm workspace rules cho dự án tại `.agents/rules/GEMINI.md`.
* Thêm skill viết tài liệu tại `.agents/skills/write-docs/SKILL.md`.
* Thêm skill lập kế hoạch feature tại `.agents/skills/plan-feature/SKILL.md`.
* Thêm skill triển khai feature tại `.agents/skills/build-feature/SKILL.md`.
* Thêm skill thiết kế API tại `.agents/skills/api-design/SKILL.md`.
* Thêm skill định hướng frontend UI tại `.agents/skills/frontend-ui/SKILL.md`.
* Thêm skill review code tại `.agents/skills/code-review/SKILL.md`.

### Notes

* Các rules và skills giúp AI coding agent làm việc có kiểm soát.
* Mục tiêu là tránh việc AI tự thêm chức năng ngoài phạm vi đồ án.
* Mỗi feature sau này cần được lập kế hoạch, triển khai, review và commit rõ ràng.

---

## [2026-06-14] - Khởi tạo backend Express

### Added
- Khởi tạo thư mục `backend/` với Node.js và ES Modules.
- Cài đặt package cơ bản: express, mongoose, dotenv, cors, morgan, nodemon.
- Tổ chức cấu trúc thư mục backend: config, middleware, routes, utils.
- Thêm API `GET /api/health` tuân thủ format định sẵn.
- Thêm cơ chế cho phép backend chạy cảnh báo thay vì crash nếu thiếu `MONGODB_URI`.

---

## [2026-06-14] - Redesign giao diện Khu canh tác

### Changed
- Thiết kế lại toàn bộ trang `/cultivation-areas` theo phong cách hiện đại, đồng bộ với trang Tổng quan.
- Tạo `CultivationHero.jsx`: hero section dùng ảnh local `cultivation-hero-bg.png`, overlay gradient, 4 stat cards dạng kính mờ.
- Tạo `CultivationFilterBar.jsx`: thanh lọc có search, 3 dropdown filter, toggle view grid/list, nút bản đồ.
- Thiết kế lại `CultivationAreaCard.jsx`: thumbnail ảnh local từng loại cây, hover zoom, badge trạng thái, 3 nút action.
- Tạo `CultivationPagination.jsx`: phân trang, chọn số dòng / trang.
- Viết lại `CultivationAreaListPage.jsx`: tích hợp tất cả component, filter client-side, empty state.

---

## [2026-06-14] - Thêm giao diện form tạo khu canh tác

### Added
- Frontend: Tạo trang `CultivationAreaCreatePage.jsx` tại route `/cultivation-areas/create`.
- Frontend: Tạo component `CultivationAreaForm.jsx` với 2 card (Thông tin cơ bản, Thông tin bổ sung).
- Frontend: Tạo component `CultivationImageUpload.jsx` hỗ trợ preview ảnh local bằng `URL.createObjectURL`.
- Frontend: Tạo component `CultivationFormSummary.jsx` hiển thị tóm tắt thông tin realtime từ form state.
- Frontend: Layout 2 cột (form trái ~65%, panel phải ~35%), responsive mobile 1 cột.
- Frontend: Validation JS thuần (không thêm thư viện), hiển thị lỗi dưới từng field bắt buộc.
- Frontend: Mock submit `console.log` dữ liệu, alert thông báo hợp lệ. Chưa gọi API.
- Frontend: Form state đã thiết kế cấu trúc sẵn sàng nối backend CRUD.

### Changed
- Cập nhật `CultivationHero.jsx`: nút "Thêm khu canh tác mới" dùng `useNavigate` thay vì prop callback.
- Cập nhật `CultivationAreaListPage.jsx`: nút "Thêm khu canh tác mới" và empty state điều hướng sang `/cultivation-areas/create`.
- Cập nhật `Sidebar.jsx`: active state dùng `startsWith` để highlight đúng khi ở sub-route như `/cultivation-areas/create`.
- Cập nhật `App.jsx`: thêm route `/cultivation-areas/create` trong ProtectedRoute + MainLayout.

### Notes
- Chưa gọi API backend. Tất cả dữ liệu là mock/local.
- Form state structure: `{ name, cropType, areaSize, areaUnit, plantCount, location, coordinates, currentStage, startDate, expectedHarvestDate, waterSource, farmingMethod, note, imageFile }`.
- Sẵn sàng để nối Axios khi backend CRUD khu canh tác hoàn thiện.

---


## [2026-06-14] - Cải thiện giao diện Tổng quan và Khu canh tác

### Changed
- Đổi tên khái niệm và trang Dashboard thành Tổng quan (`OverviewPage.jsx`). Cập nhật URL `/overview`.
- Thiết kế lại layout trang Tổng quan: thêm thẻ Hero có ảnh minh họa nông nghiệp (`farm-overview.svg`), thay đổi cách hiển thị widget thống kê và cảnh báo.
- Thiết kế lại trang Khu canh tác (`CultivationAreaListPage.jsx`): thêm banner phía trên, thêm dải số liệu tóm tắt nhanh.
- Nâng cấp `CultivationAreaCard.jsx`: card có header dùng minh họa đồ họa, các nút thao tác rõ ràng bằng text thay vì chỉ icon.
- Tối ưu hóa UI Sidebar (màu nền nhạt, active state mềm mại hơn) và Topbar (thêm thanh search giả lập, hiển thị rõ vai trò user, nút đăng xuất nổi bật).

---

## [2026-06-14] - Thêm giao diện danh sách khu canh tác

### Added
- Frontend: Tạo trang `CultivationAreaListPage.jsx` hiển thị danh sách khu canh tác (dạng mock data).
- Frontend: Tạo component `CultivationAreaCard.jsx` hiển thị thông tin từng khu vực canh tác (diện tích, giai đoạn, trạng thái, nhật ký).
- Thêm chức năng lọc danh sách theo Loại cây trồng và Tìm kiếm theo tên (frontend-only).
- Cập nhật React Router để hỗ trợ path `/cultivation-areas`.
- Cập nhật `Sidebar.jsx` trỏ menu "Khu canh tác" tới đúng trang tương ứng.

---

## [2026-06-14] - Thêm Auth state, ProtectedRoute và Logout

### Added
- Backend: Thêm `authMiddleware.js` hỗ trợ xác thực JWT qua Bearer token.
- Backend: Thêm API `GET /api/auth/me` để lấy thông tin user hiện tại.
- Frontend: Cấu hình `apiClient.js` tự động gắn `Authorization` header và xử lý lỗi 401 (đá về login).
- Frontend: Tạo `authStorage.js` và `AuthContext.jsx` để quản lý global state người dùng.
- Frontend: Bọc `/dashboard` bằng `ProtectedRoute.jsx` (chưa đăng nhập sẽ bị đẩy về `/login`).
- Frontend: Cập nhật `LoginPage.jsx` điều hướng tới `/dashboard` sau khi đăng nhập thành công.
- Frontend: Cập nhật `Topbar.jsx` hiển thị đúng user thật và thêm chức năng Đăng xuất.

---

## [2026-06-14] - Thêm giao diện MainLayout và Dashboard mock

### Added
- Frontend: Tạo layout chính `MainLayout.jsx` dùng sau khi đăng nhập.
- Thêm component `Sidebar.jsx` với các menu quản lý canh tác.
- Thêm component `Topbar.jsx` hiển thị tên người dùng và avatar giả lập.
- Thêm trang `DashboardPage.jsx` với dữ liệu tĩnh (mock data) hiển thị tổng quan canh tác, thống kê chi phí, và cảnh báo.
- Cập nhật React Router để hỗ trợ path `/dashboard` bên trong `MainLayout`.

---

## [2026-06-14] - Thêm chức năng đăng nhập tài khoản

### Added
- Cập nhật `authController.js` ở backend để thêm hàm `loginUser`.
- Thêm logic kiểm tra tài khoản, so sánh mật khẩu, cấp JWT token.
- Tạo API `POST /api/auth/login`.
- Frontend: Cập nhật `authService.js` thêm hàm `login`.
- Tạo trang `LoginPage.jsx` với giao diện màu xanh emerald, liên kết sang trang đăng ký.
- Cập nhật route trên React Router để hỗ trợ path `/login`.
- Đăng nhập thành công sẽ lưu token và thông tin user vào `localStorage`.

---

## [2026-06-14] - Thêm chức năng đăng ký tài khoản

### Added
- Cài đặt `bcryptjs` và `jsonwebtoken` ở backend.
- Tạo model `User.js` trong database với pre-save hook dùng bcrypt để hash password.
- Tạo helper `generateToken.js` để tạo JWT.
- Tạo API `POST /api/auth/register` với logic validate email, fullName, mật khẩu (tối thiểu 6 ký tự).
- Frontend: Thêm trang `RegisterPage.jsx` và `authService.js` để gửi yêu cầu đăng ký.
- Cập nhật route trên React Router để hỗ trợ path `/register`.

---

## [2026-06-14] - Khởi tạo frontend React Vite

### Added
- Khởi tạo thư mục `frontend/` với React và Vite.
- Cài đặt Tailwind CSS v4 bằng Vite plugin (`@tailwindcss/vite`).
- Cài đặt các thư viện cần thiết: `axios`, `react-router-dom`, `lucide-react`.
- Tạo cấu trúc thư mục tối thiểu: pages, services.
- Viết trang `HealthCheckPage.jsx` hiển thị kết nối backend.
- Tạo `apiClient.js` và `healthService.js`.
- Cấu hình file `.env.example` với `VITE_API_BASE_URL`.

---

## 5. Mẫu changelog cho các bước sau

### Khi thêm module backend

```md
## [YYYY-MM-DD] - Thêm backend cho module quản lý khu canh tác

### Added
- Thêm model `CultivationArea`.
- Thêm controller xử lý CRUD khu canh tác.
- Thêm routes `/api/cultivation-areas`.
- Thêm validate dữ liệu khu canh tác.
- Cập nhật `docs/API_SPEC.md`.
- Cập nhật `docs/DATABASE.md`.

### Security
- Thêm kiểm tra JWT cho API khu canh tác.
- Thêm kiểm tra quyền sở hữu dữ liệu trước khi sửa hoặc xóa.

### Notes
- Farmer chỉ được quản lý khu canh tác của chính mình.
```

---

### Khi thêm màn hình frontend

```md
## [YYYY-MM-DD] - Thêm giao diện quản lý khu canh tác

### Added
- Thêm trang danh sách khu canh tác.
- Thêm form tạo và cập nhật khu canh tác.
- Thêm trạng thái loading, empty, error và success.
- Thêm kết nối API khu canh tác.

### Notes
- Giao diện sử dụng tiếng Việt cho người dùng cuối.
- Các field kỹ thuật như `ownerId` không hiển thị trực tiếp trên UI.
```

---

### Khi sửa lỗi

```md
## [YYYY-MM-DD] - Sửa lỗi validate chi phí mùa vụ

### Fixed
- Sửa lỗi cho phép nhập chi phí âm.
- Thêm thông báo lỗi khi số tiền không hợp lệ.

### Notes
- Chi phí phải là số không âm.
- Lợi nhuận vẫn có thể âm để thể hiện mùa vụ bị lỗ.
```

---

### Khi cập nhật tài liệu

```md
## [YYYY-MM-DD] - Cập nhật tài liệu API

### Changed
- Bổ sung endpoint mới trong `docs/API_SPEC.md`.
- Cập nhật request body và response mẫu.
- Bổ sung error cases cho API.

### Notes
- Frontend và backend cần tuân thủ API spec mới.
```

---

## 6. Quy tắc cập nhật changelog

Khi phát triển dự án, cần cập nhật changelog trong các trường hợp:

* Thêm module mới.
* Sửa module đã có.
* Thêm hoặc đổi API.
* Thêm hoặc đổi database model.
* Thêm màn hình frontend.
* Sửa lỗi quan trọng.
* Thêm middleware bảo mật.
* Thay đổi cấu trúc thư mục.
* Thêm tích hợp bên ngoài như Cloudinary, AI API, Weather API.
* Deploy frontend hoặc backend.

Không cần cập nhật changelog cho các thay đổi quá nhỏ như:

* Sửa lỗi chính tả nhỏ trong comment.
* Format code không ảnh hưởng logic.
* Đổi khoảng trắng không đáng kể.

---

## 7. Ghi chú

`CHANGELOG.md` nên được cập nhật thường xuyên để phản ánh đúng tiến độ phát triển dự án.

Tài liệu này giúp dự án dễ theo dõi, dễ review và dễ trình bày trong quá trình bảo vệ đồ án tốt nghiệp.

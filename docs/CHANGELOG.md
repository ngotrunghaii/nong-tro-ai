## [Chưa phát hành] - Cài đặt PWA và thông báo phản hồi

- Nút cài ứng dụng ở Đăng nhập, Đăng ký và Hướng dẫn; hướng dẫn riêng cho thiết bị không có hộp thoại cài.
- Chuông thông báo dùng dữ liệu thật: admin biết có phản hồi mới, người gửi biết khi được trả lời.
- Bản quay lui backend an toàn và cách dùng: `docs/DEPLOYMENT.md`, mục 10.2.

### Lỗi đã biết, chưa sửa
- `R-touch` (thấp, đã chấp nhận): nút trong bảng Người dùng và Khu canh tác của trang quản trị rộng 30×30 px.
- `L33` (thấp, đã chấp nhận): không có cách đặt khu canh tác thành “Tạm dừng”, nên bộ lọc này luôn trống.
- `CHAT-429` (thấp): khi Gemini hết hạn mức, chatbot báo “đang quá tải” (`AI_UNAVAILABLE`) thay vì báo hết hạn mức (429).

### Nhiệm vụ riêng để sau
- Giới hạn gửi phản hồi hiện là 5 lần/30 phút theo IP, nên nhiều người chung một mạng có thể bị chặn. Hướng xử lý: giới hạn chính theo tài khoản, kết hợp giới hạn IP phù hợp để chống spam.

## [2026-12-26] - Sửa lỗi sau nghiệm thu (nhiệm vụ 15.1–15.9)

### An toàn dữ liệu
- Ô nhập tiền không còn nối số mới vào số cũ khi sửa hoặc nhập lại (BUG-01).
- Mọi lần sửa khu, mùa vụ, chi phí, thu hoạch và nhật ký gửi kèm `version`. Bản đã bị phiên khác thay đổi trả 409 và giao diện cho tải lại bản mới (BUG-04). Xóa từ danh sách cũ cũng bị chặn theo `version`.
- Tạo khu và mùa vụ dùng `Idempotency-Key` như ba form có nháp, nên mất phản hồi rồi gửi lại không tạo bản ghi trùng.
- Bản nháp không mất nội dung vừa gõ khi đang bỏ hoặc khôi phục nháp cũ. Yêu cầu có ảnh có thời gian chờ dài hơn yêu cầu thường.
- Sau khi lưu, danh sách Chi phí, Thu hoạch và Nhật ký nhận ngay bản vừa lưu, nên mở sửa lại khi mạng chậm không bị báo xung đột với chính mình.
- Khi xóa nháp cũ thất bại, nội dung đang gõ không ghi đè lên nháp cũ và nút “Bỏ bản nháp” bấm lại được.
- Ảnh tải lên được kiểm tra nội dung thật, xóa GPS và siêu dữ liệu, giới hạn dung lượng nhận cùng lúc. Đăng nhập, đăng ký và Google có giới hạn tần suất riêng.

### Danh sách và số liệu
- Mùa vụ, nhật ký, lịch sử chẩn đoán và danh sách khu tải đủ mọi trang; tìm kiếm không phân biệt dấu và khoảng trắng thừa. Tổng quan và Hồ sơ hiển thị đủ sản lượng theo từng đơn vị.
- Báo cáo PDF tính chiều cao dòng theo độ dài nội dung. Trước đây tên khu hoặc tên khoản chi dài làm trang bị cắt chân trang, có thể mất dòng dữ liệu.
- Tên file Excel, PDF theo ngày trên máy người dùng thay vì ngày UTC. Chân trang PDF dùng `www.nongtroai.id.vn`.

### Giao diện
- Một bảng nhãn dùng chung (`frontend/src/utils/labels.js`, `cropTypes.js`) cho loại cây, giai đoạn, trạng thái khu, hoạt động và nhóm chi phí; không còn mã tiếng Anh, chữ hỏng, `m2` hoặc giờ 07:00 giả.
- Trang “Không tìm thấy trang” thay cho trang trắng. Tìm nhanh Ctrl + K có thêm Đổi mật khẩu, Bản nháp, Gửi phản hồi và chọn bằng phím mũi tên.
- Bỏ nút “Xem bản đồ” không có chức năng, ô “Cảnh báo” luôn bằng 0 và chữ “demo”. Phím Escape đóng các hộp thoại; hỏi lại khi có nội dung chưa lưu.
- Trên điện thoại, cuối trang luôn chừa đủ chỗ để nút **Hỏi AI** không che nút chuyển trang. Thẻ quản trị đếm bản ghi ghi là “Khoản chi phí”, “Đợt thu hoạch”.
- Trang quản trị không tràn ngang trên điện thoại. Trang Hồ sơ, chi tiết khu và sửa khu có nút Thử lại khi tải lỗi.
- Diện tích quy đổi vượt mức tính chính xác bị từ chối ở cả giao diện và API.

## [2026-12-25] - Hoàn thiện quên mật khẩu qua email

- API quên mật khẩu trả lời trước rồi mới gửi email. Trước đây API chờ SMTP nên thời gian phản hồi để lộ email có tài khoản, và trang báo lỗi khi SMTP chậm quá 10 giây.
- `emailService.js` giới hạn thời gian chờ SMTP (10 giây kết nối, 20 giây không phản hồi). Log ghi mã `ECONFIG` khi thiếu cấu hình.
- Họ tên trong email được mã hóa HTML để không thể chèn liên kết giả.
- Trang quên mật khẩu không khẳng định đã gửi khi chưa chắc chắn, có nút gửi lại sau 60 giây và nút dùng email khác. Trang đặt lại mật khẩu có lối yêu cầu liên kết mới khi liên kết hết hiệu lực.
- `qa/reports-task10/release-check.cjs --live-email` cho phép thử gửi email thật tới một địa chỉ, với MongoDB QA tạm.

## [2026-12-25] - Đăng nhập và đăng ký bằng Google

- Trang đăng nhập và đăng ký có nút **Tiếp tục với Google**. Người dùng mới được tạo tài khoản nông hộ; người đã liên kết đăng nhập trực tiếp. Nút chỉ hiện khi có `VITE_GOOGLE_CLIENT_ID`.
- `backend/src/services/googleAuthService.js` xác minh chữ ký, audience, issuer, thời hạn và email đã xác minh của ID token. Tài khoản được định danh bằng `sub` (`User.googleId`).
- Email trùng với tài khoản mật khẩu không tự liên kết: người dùng phải nhập mật khẩu hiện tại. Dữ liệu canh tác và vai trò giữ nguyên.
- Tài khoản chỉ dùng Google tạo mật khẩu qua email đặt lại mật khẩu; trang đổi mật khẩu hướng dẫn bước này.
- Khai báo trực tiếp `google-auth-library`, thư viện trước đây đã có sẵn qua `@google/genai`. Kiểm thử dùng token giả lập trong `qa/reports-task10/release-check.cjs`; chưa thử với Google thật.

## [2026-12-25] - Rà soát trước phát hành: nút chatbot không còn che nút thao tác

- `frontend/src/index.css` chừa thêm khoảng trống ở cuối trang để cuộn nút cuối trang ra khỏi nút **Hỏi AI**. Trước đây, từ chiều rộng 768 px, nút chatbot che giữa nút **Tạo khu canh tác** ở mọi vị trí cuộn. Khi gợi ý lần đầu còn hiện, trang chừa thêm chỗ cho gợi ý ở mọi chiều rộng.
- `backend/src/scripts/seedDemoData.js` bỏ một dấu `}` thừa khiến script tạo dữ liệu mẫu không chạy được.
- Cập nhật các bộ kiểm thử trong `qa/` và `backend/tests/` theo mã nguồn hiện tại. Kiểm tra `SAFETY-FINAL-FIX` tự tìm vị trí trong bản Vite đang cài thay vì dùng số dòng cố định.

## [2026-12-25] - Giữ bản nháp khi rời biểu mẫu trước khi tự động lưu

- `useDraft.js` ghi ngay thay đổi đang chờ khi người dùng đóng biểu mẫu hoặc chuyển trang trong ứng dụng, không đợi hết khoảng một giây. Hướng dẫn chờ thông báo đã lưu ở mục 2026-12-24 nay chỉ còn cần khi tải lại hoặc đóng trình duyệt.
- Khi tải lại hoặc đóng trình duyệt, ứng dụng bắt đầu ghi sớm nhưng trình duyệt có thể dừng trước khi ghi xong. Lần mở sau có thể chỉ khôi phục phiên bản đã xác nhận lưu trước đó.
- `indexedDB.js` dùng lại kết nối đang mở, từ chối ghi nháp sai định dạng và không ghi đè nháp đã thay đổi ở nơi khác. Biểu mẫu tạo mới khóa nhập liệu cho đến khi đọc xong nháp cũ.
- `frontend/tests/draftExit.test.js` kiểm tra ba biểu mẫu trên Chromium với API giả.

## [2026-12-25] - Đồng bộ dữ liệu Báo cáo, Excel và PDF

- `backend/src/services/reportService.js` chỉ tổng hợp và xuất chi tiết cho các khu canh tác chưa lưu trữ khi chọn tất cả khu, đồng bộ với `GET /api/cultivation-areas/ledger-summary`. `GET /api/reports/details` kiểm tra quyền sở hữu và trạng thái lưu trữ của khu canh tác (trả 404 khi không hợp lệ), kiểm tra tham số `type`/`page`/`limit` (trả 400 thay vì 500 hoặc `Infinity`) và bổ sung khóa sắp xếp phụ để tránh trùng hoặc sót bản ghi khi phân trang cùng ngày.
- `frontend/src/pages/ReportsPage.jsx` tải đầy đủ danh sách khu canh tác qua các trang (`limit: 50`), xóa dữ liệu cũ khi API báo cáo trả lỗi, chuẩn hóa múi giờ hiển thị ngày `Asia/Ho_Chi_Minh`, kiểm tra trùng ID khi gom trang xuất tệp và sửa lỗi mã hóa tiếng Việt (`?`) ở các thông báo lỗi.
- `reportNormalizer.js`, `exportReportExcel.js`, `ReportPrintTemplate.jsx` và `buildReportPages.js` đọc đúng tên tài khoản đăng nhập từ `nong_tro_ai_user`, đồng bộ chuỗi tổng sản lượng quy đổi (`kg` + đơn vị rời) giữa giao diện, Excel và PDF, chuẩn hóa ngày thu hoạch Excel theo lịch `Asia/Ho_Chi_Minh`, giữ phần thập phân ở định dạng ô diện tích `m²` và tổng sản lượng Excel, hiển thị đúng nhãn hòa vốn cùng dòng tổng hợp phần còn lại trên trang tổng quan PDF khi vượt 4 khu hoặc 4 nhóm chi phí, và nâng ngưỡng phân trang PDF cho báo cáo lớn.
- Đã kiểm thử đối chiếu Database QA, giao diện Báo cáo (1440px/375px), tệp `.xlsx` và từng trang `.pdf` render thực tế trên Chromium với MongoDB QA cô lập (`qa/reports-task10/`).

## [2026-12-24] - Kiểm tra địa chỉ frontend trước khi gửi email đặt lại mật khẩu

- `backend/src/controllers/authController.js` đã dùng đúng biến `FRONTEND_URL`. Đã sửa lỗi ghép thừa dấu gạch chéo và lỗi dùng localhost khi thiếu cấu hình trong production. Liên kết văn bản và nút HTML cùng trỏ tới `/reset-password/:token`.
- Cấu hình `FRONTEND_URL` bằng địa chỉ gốc HTTPS của frontend, không kèm đường dẫn con, tham số, thông tin đăng nhập hoặc đoạn neo. Chỉ chế độ `development` và `test` cho phép HTTP và mặc định về `http://localhost:5173` khi thiếu cấu hình.
- Nếu thiếu hoặc sai địa chỉ trong production, máy chủ không cấp mã mới và không gửi email. Phản hồi công khai vẫn giống trường hợp email không tồn tại. Giữ nguyên thời hạn và cơ chế xác thực mã.
- `backend/tests/resetLink.test.mjs` kiểm tra email giả lập và các trường hợp cấu hình lỗi. Đã thử liên kết trên Chromium QA. Kiểm tra cũ `SAFETY-FINAL-FIX` vẫn tham chiếu số dòng của phiên bản Vite trước.

## [2026-12-24] - Phân biệt lịch sử chẩn đoán rỗng và lỗi tải dữ liệu

- `frontend/src/pages/Diagnosis.jsx` chỉ báo chưa có lịch sử khi nhận được danh sách rỗng hợp lệ. Nếu máy chủ gặp lỗi, phản hồi sai cấu trúc, mất kết nối hoặc hết thời gian chờ, người dùng có thể chọn **Thử lại**.
- Giữ giới hạn 10 mục gần nhất. Trong khi tải, trang ẩn kết quả cũ và ngăn gửi lặp. Phản hồi đến muộn sau khi đổi tài khoản hoặc lưu trữ một mục không ghi đè danh sách mới.
- `frontend/tests/diagnosisHistory.test.js` kiểm tra bằng Chromium với API và tài khoản giả, gồm cả trường hợp Dashboard nhận được kết quả trong khi lịch sử gặp lỗi. Không thay đổi dịch vụ AI, xác thực hoặc hợp đồng API.

## [2026-12-24] - Hiển thị đủ loại cây trong bộ lọc Quản lý khu canh tác

- `CultivationFilterBar.jsx` dùng `CROP_OPTIONS` từ cùng danh mục với biểu mẫu thêm và sửa khu. Bộ lọc hiển thị chín loại cây được hỗ trợ, kể cả khi loại cây chỉ có ở các trang sau.
- `CultivationAreaListPage.jsx` gửi mã `cropType` cho API danh sách và bỏ tham số này khi chọn tất cả. Trang phân biệt kết quả lọc rỗng với lỗi tải dữ liệu. Hệ thống giữ nguyên quy định chỉ nhận mã trong danh mục.
- `frontend/tests/cropFilter.test.js` kiểm tra danh mục và chạy Chromium với dữ liệu giả cho dạng lưới, danh sách, phân trang và các bộ lọc kết hợp. Hai cảnh báo mức lỗi từ quy tắc ESLint `react-hooks/set-state-in-effect` đã có trước tại các hook tải danh sách và thống kê.

## [2026-12-24] - Dùng số liệu giao dịch cho hai biểu đồ Chi phí & Thu hoạch

- Biểu đồ của khu đang chọn dùng ngày chi phí và ngày thu hoạch trong sáu tháng lịch gần nhất, gồm tháng hiện tại. Phần hiệu quả so sánh tất cả khu đang theo dõi trong toàn bộ thời gian. Cả hai áp dụng từ khóa tìm kiếm và cập nhật sau khi thêm, sửa hoặc xóa thành công.
- Lợi nhuận tạm tính bằng doanh thu trừ chi phí. Biên lợi nhuận tính trên doanh thu và hiển thị dấu gạch ngang khi doanh thu bằng 0. Nếu tải dữ liệu thất bại, trang báo lỗi và cho thử lại.
- Frontend cần API chỉ đọc `GET /api/cultivation-areas/ledger-summary`. Đã đối chiếu số liệu QA với Báo cáo và kiểm tra trên Chromium ở chiều rộng 375 và 1.440 px. Giữ nguyên logic báo cáo và xuất tệp.

## [2026-12-24] - Khôi phục bản nháp khi mở lại biểu mẫu trên cùng trang

- Trang Bản nháp nêu rõ ba biểu mẫu tạo mới có lưu nháp trên thiết bị gồm Nhật ký canh tác, Chi phí và Thu hoạch. Tạo khu canh tác và mùa vụ chưa hỗ trợ lưu nháp.
- `CostsHarvestsPage.jsx` mở lại hộp thoại Chi phí và Thu hoạch với dữ liệu đọc từ IndexedDB. Trước đây, đóng rồi mở lại trên cùng trang có thể hiện biểu mẫu trống dù nháp đã lưu.
- `useDraft.js` và `indexedDB.js` kiểm tra trạng thái đọc, tài khoản, loại nháp và trường dữ liệu trước khi ghi. `DraftsPage.jsx` báo nháp không hợp lệ và giữ bản gốc. Chỉ rời biểu mẫu sau khi thấy thông báo đã lưu để tránh mất thay đổi trong thời gian chờ khoảng một giây.
- Thêm `frontend/tests/drafts.test.js`. Đã kiểm tra trên Chromium với tài khoản và API giả, gồm khôi phục ảnh Nhật ký, mất mạng, lỗi lưu trữ, phản hồi 503 và thử lại thành công.

## [2026-12-24] - Hiển thị đúng kết quả chẩn đoán AI gần đây trên Dashboard

- `OverviewRecentDiagnosis.jsx` dùng chung `displayDiagnosis()` với lịch sử AI và đọc `result.mainDiagnosis`. Trước đây, thẻ đọc nhầm `mainDiagnosis` ở cấp ngoài nên báo “Không rõ kết quả” dù bản ghi có kết luận.
- Giữ nguyên kết luận “Không đủ dữ liệu để kết luận” khi đó là nội dung đã lưu. Với dữ liệu thiếu hoặc không hợp lệ, thẻ hiển thị cùng thông báo như lịch sử. Thẻ hỗ trợ cả ảnh đơn cũ và danh sách ảnh.
- Thêm `frontend/tests/dashboardDiagnosis.test.js`. Đối chiếu theo ID trên Chromium ở chiều rộng 375 và 1.440 px bằng dữ liệu giả, gồm ba bản ghi cùng ngày, tên dài, ảnh lỗi và phản hồi lỗi từ API lịch sử. Không gọi dịch vụ AI.

## [2026-12-24] - Hiển thị đủ khu canh tác trên trang Thời tiết

- Trước khi sửa, trang Thời tiết chỉ đọc 10 khu đầu tiên dù API báo có 11 khu. `WeatherPage.jsx` nay dùng `services/weatherAreas.js` để đọc lần lượt các trang theo thông tin phân trang của API.
- Chỉ hiển thị danh sách sau khi kiểm tra đủ số khu và không trùng ID. Nếu tải lỗi hoặc dữ liệu giữa các trang không nhất quán, người dùng có thể thử lại. Dự báo chỉ được tải cho vị trí đang chọn.
- Thêm `frontend/tests/weatherAreas.test.js`. Kiểm tra trên Chromium với 0, 1, 10, 11, 25 và 61 khu giả lập ở chiều rộng 375 và 1.440 px. Không gọi dịch vụ thời tiết thật.

## [2026-12-24] - Giữ phần thập phân của diện tích trên Dashboard

- Sửa `formatArea` trong `frontend/src/utils/formatUtils.js` để hiển thị diện tích theo định dạng Việt Nam và giữ đơn vị ha hoặc m². Trước đây, Dashboard làm tròn 0,3 ha thành 0 ha và 0,5 ha thành 1 ha.
- Thêm kiểm thử hồi quy tại `frontend/tests/dashboardArea.test.js`. Đã kiểm tra bản build với dữ liệu giả trên Chromium ở chiều rộng 375 và 1.440 px.
- Chỉ thay đổi cách hiển thị trên Dashboard. Dữ liệu lưu trữ, phép tính tổng hợp và mã xuất Excel/PDF được giữ nguyên.

## [2026-11-27] - Ngăn bản sửa mùa vụ cũ ghi đè dữ liệu đã lưu

- Tái hiện từ HEAD38738ab bằng MongoDB QA và hai browser context thật: cùng mở version0; A lưu trước, B vẫn200 và khôi phục tên cũ.
- PUT yêu cầu version đã mở, stale409; giữ optimisticConcurrency, quyền và validation. Form gửi version, giữ nội dung khi409, tải lại có chủ ý; tải lỗi không xóa bản đang sửa.
- Kiểm desktop1440/mobile375, pending/gửi lặp, retry network/500/response sai và phản hồi khu cũ khi khu mới đang lưu. Bằng chứng tại docs/qa/codex/season-version-20261127/BAO_CAO.md.
- Không đổi model/schema/nghiệp vụ, không DB/dịch vụ thật, không stage/commit/push/deploy. Dọn cache/DB riêng sau giữ bằng chứng.

## [2026-10-21] - Bàn giao request logger và vá dependency từ 118d2993

- Request logger chỉ ghi method, route template, status và thời gian; loại URL/query/params/body/headers khỏi request log, kể cả token reset mã hóa và nhánh lỗi CORS/parser. Thêm đối chứng marker stdout/stderr thô, giữ runtime FAIL.
- Vá follow-redirects 1.16.1 ở cả hai lock; frontend nâng có mục tiêu Axios 1.20.0, Router 7.18.2, Vite 8.1.6, Sharp 0.35.5 và các dependency gián tiếp tương thích. Bỏ XLSX không được app/script/QA dùng; giữ ExcelJS, không ép uuid khác major.
- Cài sạch không đổi lock, engines/peer phù hợp môi trường đã kiểm. Backend production 0 advisory; dev còn 4 package high/7 advisory. Frontend còn 2 package moderate/1 advisory uuid qua ExcelJS; chưa thấy đường gọi bị ảnh hưởng, không kết luận tuyệt đối không khai thác được. Chi tiết phiên bản, advisory và lệnh chạy lại tại DEPLOYMENT mục 11.
- Bốn module QA mới: request-log-check, http-redirect-check, deploy-check và frontend-image-scripts; dùng hạ tầng đã tracked, không đưa instrumentation vào ứng dụng.
- Lượt frontend cuối 66 ID duy nhất: 64 PASS, 0 FAIL, 1 BLOCKED, 1 NOT RUN; PWA giữ SyncManager BLOCKED và cài/khởi chạy OS NOT RUN. Logger độc lập 12 PASS, SDK backend 7 PASS từ lượt trước được ghi riêng; giữ mọi FAIL và không nới assertion HTTP-FRONTEND-AXIOS.
- Chỉ DB cách ly và provider mock/SMTP loopback, build envFile:false; không kiểm dịch vụ thật hoặc deploy. Không đưa runtime/cache/binary/build output vào tập bàn giao.

## [2026-10-21] - PWA/offline

- Gắn PwaUpdatePrompt một lần trong App thay vì MainLayout; precache giao diện từ lần mở online, loại navigation API khỏi app-shell fallback. Bỏ runtime cache Cloudinary và chỉ dọn cache ảnh legacy khi activate.
- Hợp đồng PWA/offline tại ARCHITECTURE mục 6: autosave trong phiên đang mở; reload trang riêng tư cần /me online; giữ nháp; không đồng bộ nền hoặc cache ảnh Cloudinary.
- Nguồn cuối: 22 PASS, SyncManager BLOCKED và cài/khởi chạy qua OS NOT RUN; không chuyển thành PASS. Giữ mọi runtime FAIL; bốn module pwa-*.cjs tái sử dụng hạ tầng QA, không đổi Auth/Bản nháp/dependency. Import React cũ chưa dọn trong vòng này.

## [2026-10-21] - Kiểm chứng và sửa SMS OTP

- Phạm vi: authController (chỉ nhánh SMS), User, smsService, ForgotPasswordPage và 5 module qa/diagnosis-check/sms-*.cjs; giữ các hunk Auth/cleanup khác ngoài vòng này.
- Phản hồi gửi chung; claim cooldown 60 giây, pending/active, tối đa 5 lần thử nguyên tử; save bcrypt thật và thu hồi JWT bằng authVersion. Chuẩn hóa lookup số, từ chối trùng chủ, log an toàn và guard UI theo mounted/sequence/phiên. Hợp đồng tại API_SPEC 3.1 và DATABASE 5.3.1; OTP legacy thiếu state phải cấp lại, không di trú DB thật.
- Nguồn cuối: 100 ID SMS duy nhất PASS (99 bộ chính + 1 UI tắt cờ); hồi quy email reset/Auth 153 PASS và 1 Không áp dụng. Giữ runtime FAIL và lý do sửa assertion QA nhầm passwordChangedAt. Timer SMS không tồn tại, không tính PASS; chỉ DB cách ly/Chromium/Twilio mock, chưa kiểm giao SMS thật hay nhiều worker. Không suy đoán cờ production.

## [2026-10-20] - CRUD mùa vụ

- Kiểm khu cha trước chi tiết/sửa/archive, validation kiểu/ngày/enum theo model, lỗi công khai an toàn và conflict409; giữ chính sách trạng thái/xóa mềm hiện có.
- Phân trang/filter server, sort ổn định, enum đơn vị/cây mặc định khớp API; guard request/timer và khóa submit đúng ngữ cảnh. Giữ runtime FAIL và tách lỗi harness latch StrictMode; QA tái sử dụng hạ tầng cách ly.
- Hợp đồng/giới hạn tại API_SPEC3.4; không cascade dữ liệu liên quan, không thêm idempotency hay quy tắc khóa vụ completed.

## [2026-10-20] - Kiểm chứng và sửa Chatbot

- Phạm vi: chatbotController, chatbotService và FloatingChatbot; tái sử dụng guard/DB QA/Vite/Chromium. Bổ sung chat limiter/router riêng; giữ shared Auth, model manager, dependency và chức năng khác.
- Sửa history sai kiểu, output AI rỗng/sai kiểu trả 200, log raw status, thiếu deadline; giữ giới hạn 2000/10 tin/1000 token ; bổ sung limiter theo yêu cầu bàn giao: 20/phút/user, concurrency1/user và 8/process, cấu hình/giới hạn tại API_SPEC3.12.
- Guard mounted/sequence/phiên, khóa gửi đồng bộ, reset/đóng/đổi phiên và retry không nhân context lỗi; chặn ảnh ngoài tự tải và URL nguy hiểm. Giữ các lượt FAIL, phân biệt lỗi harness với ứng dụng. Hợp đồng/giới hạn tại API_SPEC 3.12; không tuyên bố chất lượng tư vấn AI từ mock.

- Hủy SDK list/generate và backoff khi disconnect/deadline; discovery một trang tối đa20 model, chọn tối đa3, tắt retry ngầm SDK. Giữ slot cho operation chưa settle; UI abort Axios. Không cam kết dừng tính phí phía Gemini; chưa bảo đảm quota chung nhiều worker.

## [2026-10-20] - Kiểm chứng Quản trị

- Phạm vi: bốn trang AdminDashboard/AdminUsers/AdminCultivationAreas/AdminActivities, các hàm quản trị ngoài Phản hồi trong adminController và adminValidation. Không đổi shared Auth, model, router, dependency hay ba hàm Phản hồi.
- Sửa DTO bảo mật, query/ID validation, regex literal, sort ổn định và ngày lọc UTC+7. Giữ phạm vi thống kê cũ; không thêm đổi quyền hay sửa nhật ký.
- Sửa response muộn, modal A/B, unmount/đổi phiên và PATCH lặp; có thử lại với lỗi công khai. Giữ runtime FAIL và tách lỗi đồng bộ harness khỏi lỗi ứng dụng. Giới hạn JWT sau mở khóa ghi rõ tại API_SPEC 3.11.

## [2026-10-20] - Kiểm chứng và sửa Hướng dẫn/Phản hồi trong bản cách ly

- Phạm vi ứng dụng: feedbackController, ba hàm Feedback trong adminController, feedbackValidation, HelpPage, AdminFeedback và FeedbackDetail. Giữ model, router/limiter, shared Auth và dependency hiện có.
- Sửa validation theo enum/giới hạn model, status lỗi DB và thông báo công khai; tìm kiếm literal, phân trang ổn định và giới hạn trường liên hệ trong response admin.
- Guard submit/tải dữ liệu/cập nhật theo phiên và tài nguyên; chống bấm lặp, retry sau lỗi, tải chi tiết hiện tại và bộ lọc DATA. Chỉnh nội dung/liên kết hướng dẫn, tìm theo tên mục; không hứa upload ảnh Chi phí hoặc dùng form khi tài khoản khóa.
- Giữ bằng chứng FAIL và tách lỗi locator/đối chứng unmount StrictMode của harness. Chưa có idempotency Phản hồi; mất response sau commit cần kiểm lịch sử trước khi gửi lại, chưa bảo đảm gửi đúng một lần. Không thêm dịch vụ ngoài hay khả năng chỉnh/xóa phản hồi của user.

## 2026-10-20 — DraftSubmission: restart và đối soát kết quả chưa xác định

- Kiểm index MongoDB thực tế, kill/restart đúng backend QA tại claim, provider upload trước ACK, upload đã ACK và record đã commit trước response. MongoDB và mock provider được giữ qua restart; không dùng DB/dịch vụ thật.
- Sửa thông báo pending thành chưa xác định; thêm GET đối soát chỉ đọc, kiểm quyền user/khu/loại, không cache. Ba form giữ nháp và mã gửi, cho kiểm tra kết quả, không tự coi đối soát là submit thành công; guard response đối soát qua phiên/unmount.
- Không mở/xóa claim theo thời gian. Chưa tự phục hồi claim processing không có bản ghi, chưa tự cleanup ảnh mồ côi sau crash; bổ sung yêu cầu index triển khai và quy trình đối soát an toàn tại API_SPEC 3.5.1 / DATABASE 21. Giữ bằng chứng FAIL, không đổi dependency, Auth hay chức năng khác.

## [2026-10-19] - Chốt retry nháp và trạng thái autosave

- Backend: claim idempotency MongoDB trước upload cho Chi phí/Thu hoạch/Nhật ký; replay trả cùng bản ghi, chống trùng khi mất response/ACK, request đồng thời và reload. Giữ ảnh đã commit; nháp độc lập có mã mới. Không đổi package/lock hay Auth.
- Frontend: submissionId được lưu trước POST và bền qua autosave/reload; sửa tiếp chuyển trạng thái ngay, chỉ báo Đã lưu sau transaction commit; quota/abort có nút thử lưu lại. Khi storage không lưu được mã, chưa gửi POST.
- Metadata giữ mã riêng theo khu trong cùng transaction: B gửi độc lập khi A pending, quay lại A vẫn replay mã A; cả tự điền khu vừa tạo nhanh cũng đánh dấu dirty ngay. Giữ assertion và runtime hồi quy FAIL.
- Hợp đồng và giới hạn chi tiết bổ sung trong API_SPEC.md và DATABASE.md. Giữ các lượt FAIL, kiểm DB + UI + pageerror trong môi trường cách ly; không đồng bộ offline tự động hay bảo đảm crash/mất điện.

## [2026-10-19] - Bản nháp trên thiết bị: cách ly phiên và transaction

- Phạm vi: useDraft, indexedDBService, DraftsPage và form/trang Chi phí, Thu hoạch, Nhật ký. Nháp lưu bằng IndexedDB theo tài khoản và loại form; Chi phí/Thu hoạch giữ dữ liệu form, Nhật ký giữ cả File ảnh và khôi phục preview.
- Autosave debounce 1 giây; chỉ xác nhận đã lưu khi transaction commit. Đọc storage lỗi chặn autosave cho đến khi đọc lại; nháp sai kiểu được giữ và báo lỗi, không đưa dữ liệu hỏng vào form. Khôi phục không xóa nháp.
- Sau API thành công, xóa nháp theo chủ sở hữu và revision trong cùng transaction; thao tác ghi/xóa/tải cũ bị guard theo phiên, mounted và sequence. Bỏ nháp không tự tạo lại form trống; Mở form tiếp tục chọn đúng loại form.
- Đây là lưu trên thiết bị, không có đồng bộ tự động. Trước khi trạng thái Đã lưu xuất hiện, reload/unmount có thể chưa giữ thay đổi cuối trong cửa sổ debounce. Nháp phụ thuộc dung lượng/quyền lưu trữ của trình duyệt.
- Timeout sau khi server commit vẫn giữ nháp vì chưa có xác nhận thành công; không tự retry, không tuyên bố có idempotency cho lần gửi lại. Chưa kiểm chứng trình duyệt/thiết bị khác hoặc mất điện/crash tiến trình trình duyệt.

## [2026-10-18] - Reset email: safe logging and fail-closed activation

- Replaces the previous cleanup-error500 contract: SMTP/activation/cleanup failures return the same generic200 as unknown email. Initial database issuance errors retain the existing generic500 contract.
- User.resetPasswordState: pending before SMTP, active only after confirmed send and conditional update; pending/missing state is rejected at lookup and atomic password save. Cleanup is best effort and cannot authorize a token; legacy links require reissue.
- authController and resetEmailLog: no raw provider messages/responses; only allowlisted codes and valid numeric SMTP status. Existing marker fixture and failed runtimes retained.
- Updated executable assertions with this explicit policy reason; native SMTP tests cover pre-DATA failure, lost ACK, DB activation/cleanup faults, reissue races and concurrent reset.
- Separate dependency change retained: exact Nodemailer 10.0.9 from the previously verified major-upgrade round; no dependency change in this application repair.
- Scope/limits: isolated MongoDB, real bcrypt/Nodemailer and loopback SMTP; no production delivery/TLS/provider guarantee, no distributed transaction across SMTP and MongoDB.

## [2026-10-19] - Kiểm chứng và sửa kỹ thuật Thời tiết trong bản cách ly
- Backend: xác thực query/toạ độ và payload provider; sửa route area theo Express 5, chặn khu archive, chuẩn hoá ngày Việt Nam và gió lớn nhất theo ngày; tách provenance live/mixed/mock và log công khai an toàn.
- Frontend: bảo vệ request khi đổi vị trí/phiên/unmount, chống tải lặp, giữ retry sau lỗi; sửa nhãn ngày và không dùng số mặc định giả ở consumer Thời tiết của Tổng quan.
- QA: provider được mock tại Axios adapter, route/controller/service thật, MongoDB loopback và Chromium; giữ các runtime FAIL. Không thay dependency, ngưỡng cảnh báo hay cơ chế cache.
- Sửa tính nhất quán khuyến cáo: dùng chung điều kiện mưa/nắng nóng/gió để loại thông điệp thuận lợi mâu thuẫn; alerts tổng hợp đủ rủi ro và chỉ báo ổn định khi không có cảnh báo. Giữ nguyên ngưỡng và hai assertion FAIL lịch sử; bổ sung kiểm tra biên, tổ hợp và đối chứng thuận lợi.

## [2026-10-14] - Vòng sửa lỗi khu canh tác theo QA độc lập

> Lịch sử QA; giữ kết quả và bằng chứng tại thời điểm đó. Mô tả guard ban đầu không thay thế các vòng bổ sung đã chốt; stats hiện tại gồm active/paused, loại archived theo API_SPEC 3.3.

- CROP-001: Tạo tiện ích `frontend/src/utils/cropTypes.js` quản lý ánh xạ hai chiều giữa 9 mã enum backend (`durian`, `rice`, `cassava`, `corn`, `vegetable`, `fruit`, `coffee`, `pepper`, `other`) và các nhãn tiếng Việt hiển thị thân thiện cho nông dân. Đảm bảo form tạo và sửa gửi đúng mã enum hợp lệ, không tự động chuyển thành fruit/other, không làm mất dữ liệu khi tải bản ghi cũ lên form sửa.
- STAT-001: Bổ sung endpoint `GET /api/cultivation-areas/stats` (định tuyến trước `/:id`), tính toán thống kê tổng số khu, tổng diện tích (m² và chuẩn hóa ha = m² / 10000), số loại cây trồng bằng aggregate độc lập với phân trang danh sách. Hỗ trợ hiển thị đúng tài khoản có >50 khu, tài khoản rỗng (trả về 0) và tự động làm mới Hero stats sau khi xóa/lưu trữ khu canh tác.
- RACE-001: Khóa submit đồng bộ bằng `submittingRef` trên `CultivationAreaCreatePage` và `CultivationAreaEditPage`, ngăn chặn tạo trùng bản ghi khi người dùng hoặc script kích hoạt nhiều lần submit liên tiếp trong khi request đang chờ xử lý; giữ cờ mở khi gặp lỗi validation để cho phép thử lại.
- RACE-002: Bổ sung cơ chế hủy/bỏ qua kết quả cũ (`isCurrent` cleanup flag) trong `useEffect` của `CultivationAreaListPage`, bảo vệ cả luồng thành công, lỗi mạng và finally, ngăn chặn request cũ trễ ghi đè bộ lọc mới hoặc làm hiển thị banner lỗi giả.
- COORD-001: Chuẩn hóa kiểm tra tính hợp lệ và đồng bộ của cặp tọa độ vĩ độ/kinh độ trên cả Backend (`createCultivationArea`, `updateCultivationArea`) và Frontend; từ chối cập nhật lệch một bên (HTTP 400); kiểm tra kiểu dữ liệu và miền giá trị (-90..90 cho vĩ độ, -180..180 cho kinh độ) trước khi upload ảnh lên Cloudinary; hỗ trợ giá trị `0` là tọa độ hợp lệ và cho phép xóa cả cặp về null khi người dùng chủ động bỏ trống.
- IMG-001: Đảm bảo dọn dẹp ảnh cũ trên Cloudinary sau khi cập nhật ảnh mới thành công và tự động rollback xóa ảnh mới nếu việc lưu vào cơ sở dữ liệu MongoDB thất bại.
- Bằng chứng và dấu mốc: `docs/qa/codex/cultivation-area-fix/RUNTIME_SUA_KHU_CANH_TAC.json` (75/75 PASS, 0 FAIL), `INTEGRITY_SUA_KHU_CANH_TAC.json`. Dừng chờ QA độc lập rà.

## [2026-10-14] - Vòng sửa lỗi hồ sơ tài khoản theo QA độc lập

> Lịch sử QA. PRF-006 chỉ kiểm magic bytes/ghi 5MB đã được thay thế bằng decoder sharp, ngưỡng bao gồm 5 MiB và cleanup theo publicId/nguồn cùng kiểm tra tham chiếu DB. Xem API_SPEC 3.1 và DATABASE 5; bằng chứng cũ không bị ghi đè.

- PRF-001 & PRF-002: Kiểm tra nghiêm ngặt kiểu dữ liệu body/fullName/phone trên `PATCH /api/auth/profile`. Xử lý an toàn `phone: null` và non-string trả về HTTP 400 Bad Request thay vì ném TypeError gây HTTP 500. Cho phép xóa số điện thoại khi truyền `phone: ""` hoặc khoảng trắng.
- PRF-003: Kiểm tra họ tên không được rỗng sau khi trim, trả về HTTP 400 Bad Request rõ ràng thay vì để lọt xuống Mongoose ValidationError gây HTTP 500.
- PRF-004: Bổ sung hiển thị trường số điện thoại ở chế độ xem của ProfilePage.jsx (hiển thị "Chưa cập nhật" nếu trống), đồng bộ dữ liệu sau khi lưu.
- PRF-005: Bổ sung khoá đồng bộ `submittingRef` chống duplicate submit / requestSubmit lặp trên ProfilePage; bổ sung `id`/`htmlFor` cho các trường nhập liệu; chuyển nút đổi avatar thành `<button type="button">` có `aria-label` và hỗ trợ phím Enter/Space.
- PRF-006: Bổ sung middleware `profileUpload` với `fileFilter` (JPEG, PNG, WebP) và `limits.fileSize` (5MB), kiểm tra chữ ký ma thuật (magic bytes) của tệp ảnh trước khi đưa vào bộ nhớ/upload; đảm bảo thứ tự upload -> DB save -> cleanup an toàn, rollback ảnh mới nếu DB save thất bại.
- PRF-007: Cập nhật đặc tả `PATCH /api/auth/profile` trong `docs/API_SPEC.md` và đồng bộ schema bảng users trong `docs/DATABASE.md`.
- Bằng chứng và giới hạn: docs/qa/codex/profile-fix/KET_QUA_SUA_HO_SO_TAI_KHOAN.md. Dừng chờ QA độc lập rà.

## [2026-10-14] - Vòng sửa lỗi quên và đặt lại mật khẩu email theo QA độc lập

> Lịch sử QA. PRE-005 cleanup DB lỗi trả 500 bên dưới đã bị hợp đồng 2026-10-18 thay thế: SMTP/kích hoạt/cleanup lỗi đều generic 200, token pending/thiếu state không dùng được. Lỗi DB lookup/cấp token ban đầu vẫn generic 500; xem API_SPEC 3.1 và mục Reset email 2026-10-18.

- PRE-001: Huỷ toàn diện các phiên đăng nhập cũ sau khi đặt lại mật khẩu bằng cách tăng `authVersion = (authVersion ?? 0) + 1` đồng bộ với `passwordChangedAt`.
- PRE-002 & PRE-007: Đồng bộ quy tắc mật khẩu tối thiểu 6 ký tự và tối đa 72 byte UTF-8 trên cả Backend API và Frontend UI.
- PRE-003 & PRE-004: Kiểm tra nghiêm ngặt kiểu dữ liệu body/email/token/password, ngăn chặn injection qua NoSQL operator, mảng, số, boolean.
- PRE-005: Thông điệp phản hồi quên mật khẩu đồng nhất chống dò quét tài khoản (anti-enumeration); dọn dẹp token nguyên tử khi gửi mail thất bại chỉ xoá đúng token hiện tại, nếu cleanup gặp lỗi DB thực sự sẽ chuyển đến error middleware trả về HTTP 500 chung.
- PRE-006: Concurrency guard bằng hook User model và kiểm tra nguyên tử; bắt lỗi VersionError/DocumentNotFoundError trả về mã lỗi 400 RESET_TOKEN_INVALID thay vì 500/401.
- PRE-008: Gắn ref chống duplicate submit / requestSubmit lặp trên cả ForgotPasswordPage và ResetPasswordPage (click vật lý vào button đã có disable chặn).
- PRE-009: Bổ sung `id`/`htmlFor` và `aria-label` cho các ô input và nút ẩn/hiện mật khẩu phục vụ trợ năng.
- PRE-010: Bắt `URIError` trong `errorMiddleware.js` trả về HTTP 400 chuẩn mà không làm lộ thông tin kỹ thuật "Failed to decode param".
- Bằng chứng và giới hạn: docs/qa/codex/password-reset-email-fix/KET_QUA_SUA_QUEN_RESET_MAT_KHAU_EMAIL.md; kết quả 131 ca duy nhất (130 PASS, 0 FAIL, 0 BLOCKED, 1 NOT RUN; tổng 137 lượt chạy gồm 6 ca layout bổ sung). Dừng chờ QA độc lập rà.

## [2026-10-13] - Vòng sửa lỗi đăng nhập theo QA độc lập

> Lịch sử QA. Dòng APP-04 còn mở là trạng thái lúc ghi nhận, đã được hợp đồng login/session mới thay thế: login tài khoản khóa trả 401 generic; phiên đã cấp bị khóa trả 403 ACCOUNT_LOCKED và dọn phiên; 403 FORBIDDEN giữ phiên. Xem API_SPEC 3.11; không đổi assertion/runtime lịch sử.

- APP-01: validate body/email/password trước DB/bcrypt; giữ status parser và che lỗi nội bộ.
- APP-02: xác minh phiên khôi phục bằng /me, quyền theo server; retry lỗi tạm thời và bỏ response cũ.
- APP-03: mã ACCOUNT_LOCKED/SESSION_INVALID/FORBIDDEN; phiên khóa được dọn qua Context, 403 thiếu quyền giữ phiên.
- QA-01: sửa contract fixture admin, assertion heading/ErrorBoundary/console; giữ đối chứng payload cũ.
- Bằng chứng và giới hạn: docs/qa/codex/KET_QUA_SUA_DANG_NHAP.md; runtime cuối 83 PASS gồm 2 đối chứng âm. APP-04 còn mở; dừng chờ QA rà.

# CHANGELOG - NÃ´ng Trá»£ AI

## 1. ThÃ´ng tin tÃ i liá»‡u

### TÃªn há»‡ thá»‘ng

**NÃ´ng Trá»£ AI**

### TÃªn Ä‘á» tÃ i

**Thiáº¿t káº¿ vÃ  xÃ¢y dá»±ng há»‡ thá»‘ng web há»— trá»£ quáº£n lÃ½ canh tÃ¡c cho há»™ nÃ´ng dÃ¢n Ä‘a cÃ¢y trá»“ng**

### Má»¥c Ä‘Ã­ch

TÃ i liá»‡u nÃ y dÃ¹ng Ä‘á»ƒ ghi láº¡i lá»‹ch sá»­ thay Ä‘á»•i cá»§a dá»± Ã¡n trong quÃ¡ trÃ¬nh phÃ¡t triá»ƒn.

Má»—i thay Ä‘á»•i quan trá»ng vá» tÃ i liá»‡u, kiáº¿n trÃºc, database, API, giao diá»‡n, backend, frontend, kiá»ƒm thá»­ hoáº·c triá»ƒn khai Ä‘á»u cáº§n Ä‘Æ°á»£c ghi nháº­n táº¡i Ä‘Ã¢y.

---

## 2. Quy Æ°á»›c ghi changelog

Má»—i láº§n cáº­p nháº­t nÃªn ghi theo máº«u:

```md
## [NgÃ y] - TÃªn thay Ä‘á»•i

### Added
- Ná»™i dung má»›i Ä‘Æ°á»£c thÃªm.

### Changed
- Ná»™i dung Ä‘Ã£ Ä‘Æ°á»£c thay Ä‘á»•i.

### Fixed
- Lá»—i Ä‘Ã£ Ä‘Æ°á»£c sá»­a.

### Removed
- Ná»™i dung Ä‘Ã£ bá»‹ loáº¡i bá».

### Notes
- Ghi chÃº thÃªm náº¿u cÃ³.
```

KhÃ´ng báº¯t buá»™c má»¥c nÃ o cÅ©ng pháº£i cÃ³. Chá»‰ ghi má»¥c phÃ¹ há»£p vá»›i thay Ä‘á»•i thá»±c táº¿.

---

## 3. Ã nghÄ©a cÃ¡c nhÃ³m thay Ä‘á»•i

### Added

DÃ¹ng khi thÃªm má»›i:

* TÃ i liá»‡u má»›i.
* Module má»›i.
* API má»›i.
* Database model má»›i.
* Trang giao diá»‡n má»›i.
* Component má»›i.
* TÃ­nh nÄƒng má»›i.

# CHANGELOG - NÃ´ng Trá»£ AI

## 1. ThÃ´ng tin tÃ i liá»‡u

### TÃªn há»‡ thá»‘ng

**NÃ´ng Trá»£ AI**

### TÃªn Ä‘á»  tÃ i

**Thiáº¿t káº¿ vÃ  xÃ¢y dá»±ng há»‡ thá»‘ng web há»— trá»£ quáº£n lÃ½ canh tÃ¡c cho há»™ nÃ´ng dÃ¢n Ä‘a cÃ¢y trá»“ng**

### Má»¥c Ä‘Ã­ch

TÃ i liá»‡u nÃ y dÃ¹ng Ä‘á»ƒ ghi láº¡i lá»‹ch sá»­ thay Ä‘á»•i cá»§a dá»± Ã¡n trong quÃ¡ trÃ¬nh phÃ¡t triá»ƒn.

Má»—i thay Ä‘á»•i quan trá» ng vá»  tÃ i liá»‡u, kiáº¿n trÃºc, database, API, giao diá»‡n, backend, frontend, kiáº¿m thá»­ hoáº·c triá»ƒn khai Ä‘á» u cáº§n Ä‘Æ°á»£c ghi nháº­n táº¡i Ä‘Ã¢y.

---

## 2. Quy Æ°á»›c ghi changelog

Má»—i láº§n cáº­p nháº­t nÃªn ghi theo máº«u:

```md
## [NgÃ y] - TÃªn thay Ä‘á»•i

### Added
- Ná»™i dung má»›i Ä‘Æ°á»£c thÃªm.

### Changed
- Ná»™i dung Ä‘Ã£ Ä‘Æ°á»£c thay Ä‘á»•i.

### Fixed
- Lá»—i Ä‘Ã£ Ä‘Æ°á»£c sá»­a.

### Removed
- Ná»™i dung Ä‘Ã£ bá»‹ loáº¡i bá» .

### Notes
- Ghi chÃº thÃªm náº¿u cÃ³.
```

KhÃ´ng báº¯t buá»™c má»¥c nÃ o cÅ©ng pháº£i cÃ³. Chá»‰ ghi má»¥c phÃ¹ há»£p vá»›i thay Ä‘á»•i thá»±c táº¿.

---

## 3. Ã  nghÄ©a cÃ¡c nhÃ³m thay Ä‘á»•i

### Added

DÃ¹ng khi thÃªm má»›i:

* TÃ i liá»‡u má»›i.
* Module má»›i.
* API má»›i.
* Database model má»›i.
* Trang giao diá»‡n má»›i.
* Component má»›i.
* TÃ­nh nÄƒng má»›i.

### Changed

DÃ¹ng khi chá»‰nh sá»­a:

* Cáº­p nháº­t yÃªu cáº§u.
* Ä á»•i cáº¥u trÃºc API.
* Ä á»•i field database.
* Ä á»•i layout UI.
* Cáº£i tiáº¿n logic.
* Ä iá» u chá»‰nh ná»™i dung tÃ i liá»‡u.

### Fixed

DÃ¹ng khi sá»­a lá»—i:

* Lá»—i frontend.
* Lá»—i backend.
* Lá»—i validate.
* Lá»—i tÃ­nh toÃ¡n.
* Lá»—i phÃ¢n quyá» n.
* Lá»—i giao diá»‡n.
* Lá»—i tÃ i liá»‡u sai thÃ´ng tin.

### Removed

DÃ¹ng khi loáº¡i bá» :

* Chá»©c nÄƒng khÃ´ng cÃ²n dÃ¹ng.
* Field khÃ´ng cáº§n thiáº¿t.
* API cÅ©.
* Code dÆ°.
* TÃ i liá»‡u hoáº·c ná»™i dung khÃ´ng Ä‘Ãºng pháº¡m vi.

### Security

DÃ¹ng khi liÃªn quan Ä‘áº¿n báº£o máº­t:

* Sá»­a lá»—i phÃ¢n quyá» n.
* áº¨n dá»¯ liá»‡u nháº¡y cáº£m.

* KhÃ´ng commit file `.env`.
* ThÃªm middleware xÃ¡c thá»±c.
* ThÃªm kiá»ƒm tra quyá» n sá»Ÿ há»¯u dá»¯ liá»‡u.

---

## [2026-08-19] - Hoàn thiện toàn diện giao diện Mobile-First (Chuẩn 10/10) & Tối ưu hóa hiệu năng Bundle

### Added
- Frontend: Tối ưu hoá toàn bộ hình ảnh tài nguyên sang định dạng WebP và PNG nén chất lượng cao (`frontend/scripts/optimize-assets.js`), giảm dung lượng logo từ 6.05MB xuống 37.4KB (WebP: 12.6KB) và ảnh nền hero từ ~2.8MB xuống <250KB.
- Frontend: Cấu hình phân tách mã nguồn linh hoạt (Code Splitting) với `React.lazy` và dynamic `import()` cho các thư viện nặng (`exceljs`, `jspdf`, `xlsx`, `recharts`), giúp main bundle giảm từ **2.93MB** xuống **126KB** (chỉ 41KB gzip).
- Frontend: Tối ưu cấu hình PWA Precache trong `vite.config.js` giảm từ 24.07MB xuống **4.67MB** (< 5MB target).
- Frontend: Tự động hóa kiểm thử đo lường tràn ngang (Overflow) tại 8 kích thước màn hình chuẩn (320px, 360px, 375px, 390px, 412px, 430px, 768px, 1366px) đạt 100% không tràn (`scrollWidth <= clientWidth`).

### Changed
- Frontend: Cập nhật `index.html` với tiêu đề thương hiệu `Nông Trợ AI`, thẻ `viewport-fit=cover`, và `theme-color: #10b981` cho thanh trạng thái di động.
- Frontend: Thiết kế lại Topbar di động chuẩn chiều cao 56–60px, dropdown thông báo dạng chạm, và đưa nút đăng xuất vào menu mở rộng.
- Frontend: Bố trí lại 4 thẻ KPI trên trang Tổng quan thành lưới 2×2 nhỏ gọn cao 120–140px, căn chỉnh số tiền dài không rớt dòng.
- Frontend: Cải tiến Trợ lý AI `FloatingChatbot.jsx` hiển thị toàn màn hình 100dvh trên di động với nút đóng rõ ràng và khoảng đệm an toàn với bàn phím ảo.
- Frontend: Khóa cuộn trang nền (`overflow: hidden`) khi mở Bottom Sheet menu mở rộng (`MobileMoreMenu.jsx`) hoặc modal chatbot.

---

### Added
- Frontend: Tạo thanh điều hướng dưới đáy màn hình di động `BottomNav.jsx` (`/overview`, `/cultivation-areas`, `/farming-logs`, `/costs-harvests`, `Thêm/Menu`) tuân thủ `env(safe-area-inset-bottom)` với vùng chạm $\ge 44 \times 44$px và ẩn trên màn hình `md:block`.
- Frontend: Tạo Menu trượt mở rộng `MobileMoreMenu.jsx` hiển thị đầy đủ Thời tiết, Chẩn đoán AI, Báo cáo, Bản nháp, Hồ sơ cá nhân, Hướng dẫn và Đăng xuất cho thiết bị di động.
- Frontend: Bổ sung Mobile Card View (`md:hidden`) cho bảng Chi phí, bảng Thu hoạch (`CostsHarvestsPage.jsx`), và Nhật ký canh tác (`FarmingLogTable.jsx`), thay thế cho bảng ngang tràn màn hình trên mobile.
- Frontend: Hỗ trợ Safe-Area-Insets và kích thước font input $\ge 16$px (`index.css`) chống hiện tượng tự động phóng to (auto-zoom) trên iOS Safari.
- Frontend: Thiết kế lại vị trí `FloatingChatbot.jsx` nằm cách đáy màn hình di động một khoảng an toàn (`bottom-[calc(4.5rem+env(safe-area-inset-bottom))]`), mở rộng giao diện chat thân thiện không che các nút thao tác chính.

### Changed
- Frontend: Tối ưu hiệu năng `usePlantedDays` trong `cultivationDateUtils.js` bằng Singleton Date Broadcaster — thay thế việc chạy interval 60s trên từng thẻ card bằng một `setTimeout` tính chính xác đến 00:00:01 nửa đêm và lắng nghe `visibilitychange`/`focus`.
- Frontend: Tối ưu lưới thẻ KPI tổng quan (`OverviewPage.jsx` & `CostsHarvestsPage.jsx`) thành 2 cột (`grid-cols-2 lg:grid-cols-4`) tránh tràn ngang trên màn hình nhỏ từ 320px.
- Frontend: Điều chỉnh Topbar với chiều cao rút gọn `h-14 md:h-16`, chuyển popup thông báo từ hover sang click/touch với cơ chế đóng khi click ra ngoài.
- Frontend: Tối ưu bộ lọc trên trang Khu canh tác, Nhật ký, Báo cáo và Hồ sơ cá nhân tương thích hoàn toàn với màn hình cảm ứng di động.

---

## [2026-08-18] - Bổ sung tính năng Số ngày đã trồng cho khu canh tác

### Added
- Frontend: Module tiện ích `frontend/src/utils/cultivationDateUtils.js` chuẩn hóa múi giờ `Asia/Ho_Chi_Minh`, tính toán khoảng cách ngày theo lịch từ `startDate` đến ngày hiện tại với công thức `Date.UTC`.
- Frontend: Hiển thị huy hiệu trạng thái ngày trồng trên từng thẻ `CultivationAreaCard.jsx` và trang chi tiết `CultivationAreaDetailPage.jsx` ("Đã trồng: X ngày" hoặc "Còn X ngày bắt đầu" nếu ngày trồng ở tương lai).
- Docs: Bổ sung tài liệu kiểm thử đơn vị `scratch/test_cultivation_date_utils.js` bao phủ 9 ca kiểm thử biên.

---

## [2026-08-04] - Hoàn thiện P2: Dự báo thời tiết, Khuyến cáo canh tác & Tối ưu trải nghiệm chọn vị trí (UX)

### Added
- Backend: Tạo module phân tích khí tượng & khuyến cáo canh tác nông nghiệp `backend/src/services/weatherAdvisoryService.js` với 5 quy tắc thực tế (mưa to, nắng gắt, ẩm độ cao, gió mạnh, thuận lợi canh tác) và tự động tính `riskLevel`.
- Backend: Mở rộng từ điển tọa độ `VIETNAM_PROVINCE_COORDINATES` bao phủ 63 tỉnh thành và các huyện thị nông nghiệp trọng điểm (Tân Châu, Cai Lậy, Buôn Ma Thuột, Bảo Lộc, Cẩm Mỹ, Chư Sê, Bù Đăng, Chợ Mới...).
- Backend: Cải tiến thuật toán Geocoding không dấu và xử lý thông điệp 404 thân thiện: *"Không tìm thấy thời tiết cho khu vực này, vui lòng chọn địa điểm khác."*
- Backend: Cung cấp endpoint mới `GET /api/weather/forecast` và `GET /api/weather/popular-locations`.
- Frontend: Nâng cấp trải nghiệm chọn vị trí thời tiết thân thiện tuyệt đối với bà con nông dân (Loại bỏ hoàn toàn việc nhập tọa độ lat/lng):
  - **Chế độ 1: 🌾 Khu canh tác của tôi**: Chọn nhanh từ danh sách khu vườn đã lưu, tự động lấy địa chỉ vườn.
  - **Chế độ 2: 📍 Vị trí hiện tại (GPS)**: 1-click lấy tọa độ GPS từ trình duyệt, có thông báo hướng dẫn dễ hiểu khi bị từ chối quyền vị trí.
  - **Chế độ 3: 🔍 Chọn / Tìm địa phương**: Dropdown 63 Tỉnh/Thành + Ô tìm kiếm địa danh bất kỳ (Huyện/Xã/Tỉnh) + Các nhãn bấm nhanh vùng trọng điểm.
  - **Tự động lưu & khôi phục**: Ghi nhớ lựa chọn gần nhất vào `localStorage` để tự động tải khi mở lại trang.
- Frontend: Cung cấp thẻ thời tiết hôm nay chi tiết, lưới dự báo 5–7 ngày kèm gợi ý ngắn gọn, biểu đồ Recharts xu hướng nhiệt độ/mưa, và danh sách khuyến cáo canh tác kèm checklist hành động.

### Changed
- Docs: Cập nhật `docs/API_SPEC.md` bổ sung endpoint `/api/weather/forecast` và `/api/weather/popular-locations`.

---

## [2026-08-08] - Cải thiện xử lý lỗi AI production (Chatbot & AI Diagnosis)

### Changed
- Backend: Thêm `code` field chuẩn hóa vào `errorResponse()` trong `apiResponse.js` để trả mã lỗi rõ ràng (`NO_API_KEY`, `AI_RATE_LIMIT`, `AI_UNAVAILABLE`, `AI_TIMEOUT`, `INVALID_IMAGE`...) cho frontend.
- Backend: Cải thiện `chatbotController.js` — phân loại lỗi theo `error.code` qua bảng map, không expose `error.message` kỹ thuật hay API key ra client.
- Backend: Cải thiện `chatbotService.js` — ném lỗi có `.code` và `.status` chuẩn hóa, thêm retry tối đa 2 lần cho lỗi timeout/503 trước khi chuyển sang model khác.
- Backend: Cải thiện `aiDiagnosisController.js` — phân biệt rõ từng loại lỗi AI theo `error.code`, trả `code` field trong mọi error response, không log thông tin kỹ thuật ra client.
- Backend: Cải thiện `aiDiagnosisService.js` — gán `.code` cho tất cả lỗi ném ra (`NO_API_KEY`, `AI_UNAVAILABLE`, `AI_TIMEOUT`, `AI_RATE_LIMIT`, `INVALID_IMAGE`), thêm retry 2 lần (delay 2s, 4s) cho lỗi 503 trong `tryModelsWithTimeout`.
- Frontend: Cải thiện `FloatingChatbot.jsx` — thêm `resolveErrorInfo()` đọc `error.response.data.code`, hiển thị message thân thiện theo loại lỗi, thêm nút "Thử lại" cho `AI_UNAVAILABLE`/`AI_TIMEOUT`/`AI_RATE_LIMIT`, lỗi hiển thị bong bóng màu amber không crash UI.
- Frontend: Cải thiện `Diagnosis.jsx` — đọc `code` field từ backend để phân biệt lỗi ảnh (`INVALID_IMAGE`) vs lỗi AI (`AI_UNAVAILABLE`, `AI_RATE_LIMIT`...) với message khác nhau.
- Frontend: Cải thiện `aiDiagnosisService.js` — thêm `withRetry()` helper tự động retry 2 lần cho `createAiDiagnosis` khi gặp 503/timeout, tăng timeout lên 45s.

### Fixed
- Backend: Chatbot không còn expose `error.message` kỹ thuật (có thể chứa stack trace hoặc API URL) ra response.
- Frontend: UI Chatbot và Diagnosis không còn crash hay hiển thị thông báo chung chung khi AI gặp lỗi — mỗi loại lỗi có thông báo riêng bằng tiếng Việt thân thiện.

---

## [2026-08-02] - Sửa lỗi lọc khu canh tác khi xuất PDF/Excel và tối ưu phân trang PDF

### Fixed
- Frontend: Sửa lỗi khi lọc một khu canh tác cụ thể trên giao diện `/reports` nhưng file PDF/Excel vẫn xuất ra toàn bộ dữ liệu. `prepareExportData` và `reportNormalizer.js` hiện lọc chặt chẽ theo `cultivationAreaId` cho cả danh sách khu canh tác, khoản chi phí và đợt thu hoạch.
- Frontend: Khắc phục triệt để lỗi ngắt trang PDF bị cắt bảng ở trang 2 hoặc đẩy chữ ký sang trang trống:
  - Tối ưu kích thước dòng và khoảng cách trong `ReportPrintTemplate.jsx`.
  - Thiết kế thuật toán phân trang động: nếu dữ liệu ngắn (<= 10 dòng) sẽ gom vừa vặn trong 2 trang A4 chuẩn; nếu dữ liệu dài sẽ tách sang 3 trang có lặp lại đầy đủ Header bảng `<thead>` cho Bảng Chi phí và Bảng Thu hoạch.
  - Khối lưu ý và chữ ký 2 bên luôn được bố trí gắn liền với phần kết luận, loại bỏ hoàn toàn tình trạng trang trắng thừa.

### Changed
- Frontend: Cải thiện `reportNormalizer.js` để tự động tính toán lại tổng thu, tổng chi, lợi nhuận ròng, tỷ trọng chi phí và sản lượng riêng cho khu canh tác được chọn.

---

## [2026-07-15] - Hoàn thiện Báo cáo sản xuất với dữ liệu thực từ MongoDB

### Added
- Backend: Cập nhật `reportService.js` triển khai các Aggregation pipeline mạnh mẽ (`$facet`, `$group`) để tính toán chi tiết tổng thu, tổng chi, cơ cấu chi phí, so sánh thu/chi theo tháng.
- Backend: Thay thế logic cũ bằng `getSummaryReport` và `getDetailsReport` hỗ trợ phân trang cho dữ liệu chi tiết chi phí và thu hoạch.
- Frontend: Nâng cấp giao diện `ReportsPage.jsx` để kết nối trực tiếp với API `/api/reports/summary`. Giao diện mới hiển thị các thẻ tổng quan, biểu đồ trực quan bằng `recharts` và bảng lịch sử chi phí/thu hoạch.
- Frontend: Cập nhật `reportService.js` để tích hợp 2 API báo cáo mới.

### Changed
- Backend: Đổi route từ `/overview` sang `/summary` và `/details` để phân tách rõ dữ liệu tóm tắt và dữ liệu bảng chi tiết.
- Frontend: Cải thiện trải nghiệm UI/UX trang báo cáo, responsive tốt trên mobile, hiển thị trạng thái đang tải (Loading) và trạng thái trống (Empty) chuyên nghiệp. Đảm bảo dữ liệu tiền tệ và ngày tháng được định dạng chuẩn (`vi-VN`).

---

## [2026-07-14] - Chuẩn hóa trạng thái dữ liệu trang Thời tiết

### Added
- Frontend: Hiển thị nhãn "DỮ LIỆU MINH HỌA" rõ ràng trên tiêu đề trang Thời tiết (`WeatherPage.jsx`) khi dữ liệu thời tiết thực tế từ API bị lỗi hoặc chưa có cấu hình (fallback về dữ liệu mẫu).

---

## [2026-07-02] - Cáº£i thiá»‡n xá»­ lÃ½ khi AI Diagnosis quÃ¡ táº£i/timeout

### Changed
- Backend: Tráº£ response success `201` vá»›i payload fallback rÃµ rÃ ng thay vÃ¬ lá»—i 500 khi Gemini tráº£ 503, 429 hoáº·c timeout. Log rÃµ model bá»‹ lá»—i, lÃ½ do vÃ  viá»‡c Ä‘Ã£ tráº£ fallback. Äá»•i tráº¡ng thÃ¡i fallback thÃ nh "Táº¡m thá»i khÃ´ng kháº£ dá»¥ng".
- Frontend: KhÃ´ng hiá»ƒn thá»‹ alert Ä‘á» lá»—i "KhÃ´ng thá»ƒ phÃ¢n tÃ­ch áº£nh" khi backend tráº£ vá» payload fallback AI unavailable. 
- Frontend: Cáº­p nháº­t giao diá»‡n fallback thÃ nh box thÃ´ng bÃ¡o mÃ u vÃ ng nháº¡t thÃ¢n thiá»‡n: â€œAI táº¡m thá»i khÃ´ng kháº£ dá»¥ngâ€ vÃ  hiá»ƒn thá»‹ cÃ¡c gá»£i Ã½ xá»­ lÃ½ khi khÃ´ng cÃ³ cháº©n Ä‘oÃ¡n.
- Frontend: Äáº£m báº£o nÃºt "PhÃ¢n tÃ­ch báº±ng AI" táº¯t tráº¡ng thÃ¡i loading bÃ¬nh thÆ°á»ng vÃ  cho phÃ©p ngÆ°á»i dÃ¹ng báº¥m thá»­ láº¡i.

---

## [2026-07-01] - Cáº­p nháº­t Bá»™ tÃ i liá»‡u ná»n (Documentation)

### Added
- ThÃªm bá»™ tÃ i liá»‡u ná»n cho dá»± Ã¡n NÃ´ng Trá»£ AI gá»“m tá»•ng quan, kiáº¿n trÃºc, API, database, UI/UX vÃ  ká»‹ch báº£n demo.
- ThÃªm checklist kiá»ƒm thá»­ tá»•ng thá»ƒ phá»¥c vá»¥ demo vÃ  báº£o vá»‡ Ä‘á»“ Ã¡n (`TEST_CHECKLIST.md`).
- ThÃªm script seed dá»¯ liá»‡u demo (`seedDemoData.js`) Ä‘á»ƒ hoÃ n chá»‰nh dá»¯ liá»‡u (3 khu canh tÃ¡c, chi phÃ­, thu hoáº¡ch, nháº­t kÃ½, AI) phá»¥c vá»¥ demo Ä‘á»“ Ã¡n.
- HoÃ n thiá»‡n tÃ¬m kiáº¿m nhanh trÃªn topbar (thÃªm dropdown gá»£i Ã½ Ä‘iá»u hÆ°á»›ng trang).
- Tinh chá»‰nh trang Tá»•ng quan: format tiá»n trÃ²n sá»‘, Viá»‡t hÃ³a hiá»ƒn thá»‹ dá»¯ liá»‡u (cÃ¢y trá»“ng, phÃ¢n bÃ³n...), hiá»ƒn thá»‹ Ä‘Ãºng diá»‡n tÃ­ch, vÃ  lÃ m thÃ¢n thiá»‡n tiÃªu Ä‘á» cÃ¡c hoáº¡t Ä‘á»™ng gáº§n Ä‘Ã¢y.
- ThÃªm trang Há»“ sÆ¡ cÃ¡ nhÃ¢n (`/profile`) vÃ  sá»­a Ä‘iá»u hÆ°á»›ng tá»« Topbar.
- Tinh chá»‰nh ná»™i dung vÃ  bá»‘ cá»¥c trang Há»“ sÆ¡ cÃ¡ nhÃ¢n Ä‘á»ƒ giao diá»‡n tá»± nhiÃªn hÆ¡n khi demo.
- Chá»‘t giao diá»‡n báº£n demo: tinh chá»‰nh padding Tá»•ng quan, lÃ m má»m active state cá»§a Sidebar, áº©n sá»‘ liá»‡u giáº£ cá»§a tÃ¬nh hÃ¬nh cÃ¢y trá»“ng vÃ  chá»‘t format trÃ²n sá»‘ cho toÃ n há»‡ thá»‘ng trÆ°á»›c khi Ä‘Ã³ng bÄƒng sáº£n pháº©m.
- Tinh chá»‰nh nháº­n diá»‡n thÆ°Æ¡ng hiá»‡u: nÃ¢ng cáº¥p giao diá»‡n logo, topbar, thanh tÃ¬m kiáº¿m, thÃ´ng bÃ¡o, user area vÃ  sidebar footer Ä‘á»ƒ giao diá»‡n tinh táº¿, chuyÃªn nghiá»‡p vÃ  bá»›t cáº£m giÃ¡c template.
- Cáº­p nháº­t brand sidebar báº±ng logo NTH, bá» chá»¯ NÃ´ng Trá»£ AI trÃªn sidebar vÃ  tinh chá»‰nh khoáº£ng cÃ¡ch pháº§n nháº­n diá»‡n thÆ°Æ¡ng hiá»‡u. Thay logo trang ÄÄƒng nháº­p vÃ  ÄÄƒng kÃ½.
- Äiá»u chá»‰nh logo NTH hiá»ƒn thá»‹ lá»›n rÃµ (170Ã—60px) á»Ÿ vÃ¹ng brand header, cÄƒn trÃ¡i, khÃ´ng bá»‹ crop hoáº·c Ã©p nhá» nhÆ° icon.
- Thay logo banner ngang báº±ng logo NTH rÃºt gá»n (logo-nth-icon.png) phÃ¹ há»£p sidebar (48px trong khung bo gÃ³c) vÃ  trang Ä‘Äƒng nháº­p/Ä‘Äƒng kÃ½ (90px).
- Thay logo banner ngang báº±ng logo NTH rÃºt gá»n (logo-nth-icon.png) phÃ¹ há»£p sidebar (48px trong khung bo gÃ³c) vÃ  trang Ä‘Äƒng nháº­p/Ä‘Äƒng kÃ½ (90px).
- Tinh chá»‰nh kÃ­ch thÆ°á»›c vÃ  khoáº£ng cÃ¡ch logo sidebar: tÄƒng gap 10px, cÄƒn dá»c chuáº©n, chá»‰nh font-weight vÃ  mÃ u sáº¯c chá»¯ thÆ°Æ¡ng hiá»‡u.
- Tinh chá»‰nh header/topbar (h=70px), brand sidebar (logo 50px), search 460px bo trÃ²n 14px, cá»¥m tÃ i khoáº£n gom gá»n vÃ  spacing cÃ¢n Ä‘á»‘i Ä‘á»ƒ hoÃ n thiá»‡n giao diá»‡n báº£n demo.
- Tinh chá»‰nh giao diá»‡n tá»•ng thá»ƒ báº£n demo: Ä‘á»“ng bá»™ topbar/sidebar 72px, lÃ m nháº¹ hero banner overlay, tinh chá»‰nh KPI card (shadow má»m, border tinh táº¿, font nhá» hÆ¡n), giáº£m spacing ná»™i dung.
- TÄƒng kÃ­ch thÆ°á»›c hiá»ƒn thá»‹ UI tá»•ng thá»ƒ (sidebar, topbar, cards, hero banner, timeline) Ä‘á»ƒ giao diá»‡n dá»… Ä‘á»c, rÃµ rÃ ng vÃ  phÃ¹ há»£p demo khÃ³a luáº­n hÆ¡n.

---

## [2026-07-01] - ThÃªm trang HÆ°á»›ng dáº«n sá»­ dá»¥ng

### Added
- ThÃªm trang HÆ°á»›ng dáº«n sá»­ dá»¥ng giÃºp ngÆ°á»i dÃ¹ng má»›i náº¯m quy trÃ¬nh quáº£n lÃ½ canh tÃ¡c vÃ  sá»­ dá»¥ng cÃ¡c module chÃ­nh.

### Changed
- Tinh chá»‰nh giao diá»‡n trang HÆ°á»›ng dáº«n sá»­ dá»¥ng, sá»­a spacing/header vÃ  cáº£i thiá»‡n layout card.

---

## [2026-06-30] - ThÃªm script seed dá»¯ liá»‡u demo

### Added
- Backend: ThÃªm script `seedDemoData.js` Ä‘á»ƒ seed dá»¯ liá»‡u demo thá»±c táº¿ (khu canh tÃ¡c, chi phÃ­, thu hoáº¡ch, nháº­t kÃ½, AI) phá»¥c vá»¥ kiá»ƒm thá»­ vÃ  trÃ¬nh bÃ y Ä‘á»“ Ã¡n.
- Backend: ThÃªm lá»‡nh `npm run seed:demo` vÃ o `package.json`.

---

## [2026-06-30] - ThÃªm láº¡i Chatbot trá»£ lÃ½ NÃ´ng Trá»£ AI

### Added
- Frontend: ThÃªm láº¡i Chatbot trá»£ lÃ½ NÃ´ng Trá»£ AI dáº¡ng floating widget vá»›i pháº£n há»“i máº«u á»Ÿ gÃ³c pháº£i dÆ°á»›i.
- Frontend: Bá»• sung component `FloatingChatbot` vÃ  helper `chatbotResponses` há»— trá»£ tráº£ lá»i theo tá»« khÃ³a.

---

## [2026-06-30] - Polish tá»•ng thá»ƒ há»‡ thá»‘ng trÆ°á»›c demo

### Fixed & Improved
- **Chuáº©n hÃ³a hiá»ƒn thá»‹ dá»¯ liá»‡u**: Loáº¡i bá» hoÃ n toÃ n cÃ¡c trÆ°á»ng há»£p hiá»ƒn thá»‹ `undefined`, `null`, `NaN` trÃªn frontend táº¥t cáº£ trang.
- **Viá»‡t hÃ³a ná»™i dung**: Chuáº©n hÃ³a loáº¡i hoáº¡t Ä‘á»™ng (fertilizer â†’ BÃ³n phÃ¢n, weeding â†’ LÃ m cá»,...) vÃ  loáº¡i cÃ¢y trá»“ng (rice â†’ LÃºa, cassava â†’ MÃ¬ / Sáº¯n,...) trÃªn táº¥t cáº£ cÃ¡c trang.
- **Trang Khu canh tÃ¡c (Chi tiáº¿t)**: Sá»­a hiá»ƒn thá»‹ `areaSize`, `location`, `cropType`, `currentStage` khi thiáº¿u dá»¯ liá»‡u â€” hiá»ƒn thá»‹ `---` hoáº·c `ChÆ°a cáº­p nháº­t vá»‹ trÃ­` thay vÃ¬ undefined.
- **Card Khu canh tÃ¡c**: Sá»­a `location`, `area`, `cropType` hiá»ƒn thá»‹ fallback rÃµ rÃ ng khi null.
- **Trang Chi phÃ­ & Thu hoáº¡ch**: Sá»­a `h.quantity.toLocaleString()` cÃ³ thá»ƒ crash khi null â€” thÃªm guard `(h.quantity || 0)`.
- **Trang Cháº©n Ä‘oÃ¡n AI**: Sá»­a `cropType` hiá»ƒn thá»‹ `â€”` khi null thay vÃ¬ Ä‘á»ƒ trá»‘ng. Chuáº©n hÃ³a hiá»ƒn thá»‹ `AI táº¡m thá»i khÃ´ng kháº£ dá»¥ng` khi `source === 'ai-unavailable'`.
- **Trang Thá»i tiáº¿t**: Sá»­a `updatedAt` tá»« ISO string thÃ´ thÃ nh giá» Ä‘á»c Ä‘Æ°á»£c (`HH:mm`).
- **OverviewCropStatus**: Sá»­a lá»—i `areaText` â€” trÃ¡nh gá»i `.toLocaleString()` trÃªn string.
- **Backend Dashboard**: ThÃªm `totalHarvestQuantity` vÃ o response API `/api/dashboard/overview` Ä‘á»ƒ card "Tá»•ng thu hoáº¡ch" hiá»ƒn thá»‹ Ä‘Ãºng sáº£n lÆ°á»£ng thá»±c táº¿ (kg/táº¥n).
- **Sidebar**: XÃ¡c nháº­n active menu dÃ¹ng `bg-emerald-50 text-emerald-800 border border-emerald-100` â€” khÃ´ng cÃ³ viá»n Ä‘en, khÃ´ng cáº§n thay Ä‘á»•i.

---

## [2026-06-30] - Sá»­a lá»—i hiá»ƒn thá»‹ trang Tá»•ng quan vÃ  Viá»‡t hÃ³a

### Fixed
- Frontend: Sá»­a card "Tá»•ng thu hoáº¡ch" trÃªn trang Tá»•ng quan Ä‘á»ƒ hiá»ƒn thá»‹ Ä‘Ãºng sáº£n lÆ°á»£ng (kg hoáº·c táº¥n) thay vÃ¬ doanh thu. ÄÆ°a doanh thu xuá»‘ng pháº§n mÃ´ táº£ phá»¥.
- Frontend: Viá»‡t hÃ³a toÃ n bá»™ loáº¡i hoáº¡t Ä‘á»™ng (BÃ³n phÃ¢n, LÃ m cá», TÆ°á»›i nÆ°á»›c,...) trong pháº§n "Hoáº¡t Ä‘á»™ng gáº§n Ä‘Ã¢y".
- Frontend: Viá»‡t hÃ³a loáº¡i cÃ¢y trá»“ng (LÃºa, MÃ¬ / Sáº¯n, Báº¯p,...) vÃ  xá»­ lÃ½ hiá»ƒn thá»‹ chuáº©n cho "TÃ¬nh hÃ¬nh cÃ¢y trá»“ng" (diá»‡n tÃ­ch, vá»‹ trÃ­).
- Frontend: ThÃªm component "Cháº©n Ä‘oÃ¡n AI gáº§n Ä‘Ã¢y" Ä‘á»ƒ hiá»ƒn thá»‹ trá»±c quan cÃ¡c káº¿t quáº£ AI má»›i nháº¥t, kÃ¨m áº£nh placeholder khi khÃ´ng cÃ³ áº£nh thá»±c táº¿ hoáº·c khi AI khÃ´ng kháº£ dá»¥ng.

---

## [2026-06-30] - KhÃ´i phá»¥c giao diá»‡n Tá»•ng quan

### Changed
- Frontend: KhÃ´i phá»¥c láº¡i giao diá»‡n cÅ© trang Tá»•ng quan (`OverviewPage.jsx`) bao gá»“m cÃ¡c component `OverviewHero`, `OverviewStatCard`, `OverviewActivityTimeline`, `OverviewTaskPanel`, `OverviewCropStatus`, `OverviewQuickActions`.
- Frontend: Gáº¯n vÃ  ná»‘i dá»¯ liá»‡u tháº­t tá»« API `GET /api/dashboard/overview` vÃ o cÃ¡c component layout cÅ© Ä‘á»ƒ Ä‘áº£m báº£o váº«n dÃ¹ng sá»‘ liá»‡u thá»±c mÃ  khÃ´ng phÃ¡ vá»¡ UI nguyÃªn báº£n Ä‘áº¹p máº¯t.
- Frontend: Xá»­ lÃ½ fallback an toÃ n (dá»¯ liá»‡u mock) náº¿u thiáº¿u dá»¯ liá»‡u tá»« API trÃªn cÃ¡c tháº» vÃ  danh sÃ¡ch.

---

## [2026-06-29] - NÃ¢ng cáº¥p trang Tá»•ng quan vá»›i dá»¯ liá»‡u tháº­t

### Added
- Backend: Táº¡o controller `dashboardController.js` vÃ  API `GET /api/dashboard/overview` Ä‘á»ƒ tá»•ng há»£p sá»‘ liá»‡u tá»•ng quan (Khu canh tÃ¡c, chi phÃ­, thu hoáº¡ch, hoáº¡t Ä‘á»™ng gáº§n Ä‘Ã¢y, cháº©n Ä‘oÃ¡n AI vÃ  cÃ¡c cáº£nh bÃ¡o) cho trang Dashboard.
- Frontend: Cáº­p nháº­t toÃ n diá»‡n trang Tá»•ng quan (`OverviewPage.jsx`) sá»­ dá»¥ng dá»¯ liá»‡u thá»±c táº¿ thay cho dá»¯ liá»‡u máº«u. 
- Frontend: TrÃ¬nh bÃ y giao diá»‡n trá»±c quan vÃ  chuyÃªn nghiá»‡p vá»›i cÃ¡c khá»‘i chá»©c nÄƒng: CÃ¡c chá»‰ sá»‘ KPI chÃ­nh, Thá»i tiáº¿t hÃ´m nay, CÃ¡c khu canh tÃ¡c cáº§n theo dÃµi, Lá»‹ch sá»­ hoáº¡t Ä‘á»™ng canh tÃ¡c/thu chi vÃ  Cháº©n Ä‘oÃ¡n AI má»›i nháº¥t. Xá»­ lÃ½ tráº¡ng thÃ¡i Loading, Lá»—i vÃ  Dá»¯ liá»‡u trá»‘ng thÃ¢n thiá»‡n.

### Fixed
- Backend: Sá»­a lá»—i API `/api/dashboard/overview` tráº£ vá» 404 do thiáº¿u Ä‘Äƒng kÃ½ route trong `app.js`. ÄÃ£ bá»• sung `app.use('/api/dashboard', dashboardRoutes)`.
- Frontend: Sá»­a lá»—i trang Tá»•ng quan bá»‹ treo loading vÃ´ háº¡n do lá»—i destructuring state vÃ  API thá»i tiáº¿t khÃ´ng pháº£n há»“i.
- Frontend: ThÃªm global timeout 10 giÃ¢y cho `apiClient` Ä‘á»ƒ ngÄƒn cÃ¡c request bá»‹ treo. Bá»• sung fallback an toÃ n cho táº¥t cáº£ sá»‘ liá»‡u trÃªn Dashboard.

## [2026-06-29] - Cáº£i tiáº¿n chá»©c nÄƒng Xuáº¥t bÃ¡o cÃ¡o PDF

### Changed
- Frontend: LÃ m láº¡i chá»©c nÄƒng xuáº¥t bÃ¡o cÃ¡o theo máº«u HTML Print Ä‘á»ƒ giá»¯ tiáº¿ng Viá»‡t vÃ  cáº£i thiá»‡n bá»‘ cá»¥c bÃ¡o cÃ¡o (giá»‘ng bÃ¡o cÃ¡o quáº£n lÃ½ thá»±c táº¿ hÆ¡n).
- Frontend: Thay tháº¿ báº£n PDF táº¡o báº±ng jsPDF/autotable thÃ´ cá»©ng báº±ng phÆ°Æ¡ng phÃ¡p táº¡o CSS Print Template, render sang window print áº©n. Cáº£i thiá»‡n tháº©m má»¹, mÃ u sáº¯c bÃ¡o cÃ¡o chuyÃªn nghiá»‡p.
- Frontend: Tinh chá»‰nh máº«u in bÃ¡o cÃ¡o theo phong cÃ¡ch vÄƒn báº£n quáº£n lÃ½/hÃ nh chÃ­nh, loáº¡i bá» hoÃ n toÃ n cÃ¡c thÃ nh pháº§n giao diá»‡n web (card, badge, ná»n xanh lá»›n). Bá»• sung cÃ¡c báº£ng thÃ´ng tin tá»•ng há»£p rÃµ rÃ ng vÃ  pháº§n kÃ½ nháº­n cuá»‘i trang, tá»± Ä‘á»™ng láº¥y tÃªn ngÆ°á»i dÃ¹ng tá»« há»‡ thá»‘ng.

## [2026-06-28] - Sá»­a lá»—i Xuáº¥t PDF BÃ¡o cÃ¡o

### Fixed
- Frontend: Sá»­a lá»—i crash khi xuáº¥t bÃ¡o cÃ¡o PDF do cáº¥u trÃºc dá»¯ liá»‡u máº£ng tráº£ vá» rá»—ng (empty array). Bá»• sung hÃ m phÃ²ng há» `Array.isArray` vÃ  render cÃ¡c dÃ²ng hiá»ƒn thá»‹ "ChÆ°a cÃ³ dá»¯ liá»‡u" an toÃ n.
- Frontend: Cáº­p nháº­t thÆ° viá»‡n `jspdf-autotable` theo cÃº phÃ¡p import á»•n Ä‘á»‹nh `import autoTable from 'jspdf-autotable'` vÃ  gá»i hÃ m Ä‘á»™c láº­p Ä‘á»ƒ trÃ¡nh lá»—i undefined method trÃªn object `doc` cá»§a jsPDF. Bá»• sung báº¯t lá»—i Console chi tiáº¿t.

---

## [2026-06-28] - TÃ­ch há»£p API BÃ¡o cÃ¡o Tá»•ng quan

### Added
- Backend: Táº¡o API `GET /api/reports/overview` tá»•ng há»£p sá»‘ liá»‡u tá»« cÃ¡c collections `CultivationArea`, `Expense`, `Harvest`, `FarmingLog`, `AiDiagnosis`.
- Backend: Táº¡o thÆ° má»¥c `reportRoutes`, `reportController`, vÃ  `reportService` xá»­ lÃ½ logic gom nhÃ³m doanh thu, chi phÃ­, vÃ  Ä‘Æ°a ra nháº­n Ä‘á»‹nh AI tá»± Ä‘á»™ng.
- Frontend: Cáº­p nháº­t trang `/reports` káº¿t ná»‘i vá»›i API thá»±c táº¿ qua `axios`. Thay tháº¿ toÃ n bá»™ dá»¯ liá»‡u tÄ©nh (mock data) báº±ng dá»¯ liá»‡u Ä‘á»™ng theo thá»i gian, loáº¡i cÃ¢y, vÃ  khu vá»±c.
- Frontend: Tá»‘i Æ°u hoÃ¡ PDF xuáº¥t ra sá»­ dá»¥ng chÃ­nh xÃ¡c dá»¯ liá»‡u tá»« bá»™ lá»c Ä‘ang hiá»ƒn thá»‹ thay vÃ¬ xuáº¥t dá»¯ liá»‡u máº«u. Xá»­ lÃ½ tráº¡ng thÃ¡i Empty, Loading Skeleton mÆ°á»£t mÃ .

---

## [2026-06-28] - Chá»©c nÄƒng xuáº¥t PDF BÃ¡o cÃ¡o Canh tÃ¡c

### Added
- Frontend: TÃ­ch há»£p thÆ° viá»‡n `jspdf` vÃ  `jspdf-autotable` Ä‘á»ƒ xuáº¥t bÃ¡o cÃ¡o PDF chuyÃªn nghiá»‡p.
- Frontend: ThÃªm tiá»‡n Ã­ch xuáº¥t bÃ¡o cÃ¡o (`exportReportPdf.js`), tá»• chá»©c láº¡i dá»¯ liá»‡u trong `ReportsPage.jsx` thÃ nh object `reportData` thá»‘ng nháº¥t.
- Frontend: PDF xuáº¥t ra cÃ³ Ä‘áº§y Ä‘á»§ Header há»‡ thá»‘ng, Äiá»u kiá»‡n bÃ¡o cÃ¡o, TÃ³m táº¯t, Báº£ng tá»•ng quan, Báº£ng khu canh tÃ¡c, CÆ¡ cáº¥u chi phÃ­ vÃ  Nháº­n Ä‘á»‹nh quáº£n lÃ½. Text trÃªn PDF Ä‘Æ°á»£c xá»­ lÃ½ loáº¡i bá» dáº¥u tiáº¿ng Viá»‡t Ä‘á»ƒ tÆ°Æ¡ng thÃ­ch chuáº©n vá»›i JS PDF.

---

## [2026-06-28] - BÃ¡o cÃ¡o Tá»•ng quan Canh tÃ¡c

### Added
- Frontend: Táº¡o trang BÃ¡o cÃ¡o tá»•ng quan (`/reports`) vá»›i dá»¯ liá»‡u máº«u tÄ©nh.
- Frontend: TÃ­ch há»£p thÆ° viá»‡n `recharts` Ä‘á»ƒ váº½ biá»ƒu Ä‘á»“ chi phÃ­/doanh thu (BarChart) vÃ  cÆ¡ cáº¥u chi phÃ­ (PieChart).
- Frontend: XÃ¢y dá»±ng giao diá»‡n tháº» thá»‘ng kÃª tá»•ng quan, báº£ng hiá»‡u quáº£ tá»«ng khu canh tÃ¡c, vÃ  khá»‘i nháº­n Ä‘á»‹nh/cáº£nh bÃ¡o tá»« há»‡ thá»‘ng.
- Frontend: Cáº­p nháº­t Sidebar navigation vÃ  App router cho trang bÃ¡o cÃ¡o.
- Frontend: Tinh chá»‰nh giao diá»‡n trang BÃ¡o cÃ¡o Ä‘á»ƒ chuyÃªn nghiá»‡p, thá»±c táº¿ vÃ  Ä‘á»“ng bá»™ hÆ¡n vá»›i há»‡ thá»‘ng NÃ´ng Trá»£ AI (bá»›t mÃ u mÃ¨, layout thá»±c táº¿, giáº£m bo gÃ³c quÃ¡ Ä‘Ã ).
- Frontend: Sá»­a láº¡i thiáº¿t káº¿ Sidebar active menu Ä‘á»ƒ hiá»ƒn thá»‹ tinh táº¿ hÆ¡n.

---

## [2026-06-28] - HoÃ n thiá»‡n Lá»‹ch sá»­ Cháº©n Ä‘oÃ¡n AI

### Added
- Frontend: Cáº­p nháº­t giao diá»‡n modal Xem chi tiáº¿t cho lá»‹ch sá»­ cháº©n Ä‘oÃ¡n, há»— trá»£ xem thÃ´ng tin bá»‡nh, lÆ°á»›i hÃ¬nh áº£nh, má»©c Ä‘á»™ nghiÃªm trá»ng vÃ  gá»£i Ã½.
- Frontend: Há»— trá»£ hiá»ƒn thá»‹ riÃªng biá»‡t giá»¯a káº¿t quáº£ cháº©n Ä‘oÃ¡n tháº­t (`ai-vision`) vÃ  tráº¡ng thÃ¡i lá»—i/khÃ´ng kháº£ dá»¥ng (`ai-unavailable`).
- Frontend & Backend: Cung cáº¥p tÃ­nh nÄƒng xÃ³a má»m (archivedAt) lá»‹ch sá»­ cháº©n Ä‘oÃ¡n ngay tá»« báº£ng danh sÃ¡ch hoáº·c trong modal chi tiáº¿t.

---

## [2026-06-28] - Há»— trá»£ phÃ¢n tÃ­ch nhiá»u áº£nh cho Cháº©n Ä‘oÃ¡n AI

### Added
- Backend: NÃ¢ng cáº¥p API `POST /api/ai-diagnosis` Ä‘á»ƒ nháº­n tá»‘i Ä‘a 3 áº£nh (field `images`) trong má»™t láº§n gá»­i.
- Backend: Cáº­p nháº­t prompt Gemini Ä‘á»ƒ AI hiá»ƒu vÃ  so sÃ¡nh nhiá»u áº£nh cá»§a cÃ¹ng má»™t cÃ¢y.
- Backend: Cáº­p nháº­t schema `AiDiagnosis` thÃªm trÆ°á»ng `images` (máº£ng) lÆ°u nhiá»u áº£nh.
- Frontend: Cáº£i tiáº¿n giao diá»‡n chá»n áº£nh, há»— trá»£ chá»n nhiá»u áº£nh (tá»‘i Ä‘a 3), hiá»ƒn thá»‹ grid preview cho tá»«ng áº£nh.
- Frontend: Gá»­i `formData` vá»›i nhiá»u field `images`. ThÃªm hiá»ƒn thá»‹ thÃ´ng bÃ¡o "ÄÃ£ phÃ¢n tÃ­ch X áº£nh" trong trang káº¿t quáº£ vÃ  danh sÃ¡ch lá»‹ch sá»­.

---

## [2026-06-28] - Cáº£i thiá»‡n giÃ¡m sÃ¡t vÃ  tá»‘i Æ°u mÃ´ hÃ¬nh Cháº©n Ä‘oÃ¡n AI

### Added
- Backend: ThÃªm API `GET /api/ai-diagnosis/health` Ä‘á»ƒ kiá»ƒm tra tráº¡ng thÃ¡i kháº£ dá»¥ng cá»§a AI Vision.
- Frontend: TÃ­ch há»£p gá»i API health check, hiá»ƒn thá»‹ badge tráº¡ng thÃ¡i AI á»Ÿ gÃ³c trang vÃ  cáº£nh bÃ¡o trÆ°á»›c khi ngÆ°á»i dÃ¹ng táº£i áº£nh lÃªn. ThÃªm nÃºt "Kiá»ƒm tra láº¡i AI".

### Changed
- Backend: Loáº¡i bá» `gemini-2.0-flash` khá»i há»‡ thá»‘ng vÃ¬ lá»—i thá»i. Sá»­ dá»¥ng `gemini-2.5-flash` lÃ m model chÃ­nh vÃ  `gemini-3.5-flash` lÃ m model dá»± phÃ²ng.
- Backend: Cáº¥u hÃ¬nh `maxOutputTokens: 1000` vÃ  táº¯t `thinkingBudget` Ä‘á»ƒ tá»‘i Æ°u latency, tá»•ng thá»i gian chá» timeout tÄƒng nháº¹ lÃªn 15s.

---

## [2026-06-28] - Sá»­a lá»—i lÆ°u dá»¯ liá»‡u khi AI Vision quÃ¡ táº£i

### Fixed
- Backend: ThÃªm giÃ¡ trá»‹ `ai-unavailable` vÃ o enum `source` cá»§a model `AiDiagnosis` Ä‘á»ƒ khÃ´ng bá»‹ lá»—i 500 Validation Error.
- Backend: Cáº­p nháº­t API tráº£ vá» `success: true` cÃ¹ng message "AI Vision táº¡m thá»i khÃ´ng kháº£ dá»¥ng, vui lÃ²ng thá»­ láº¡i sau" khi rÆ¡i vÃ o trÆ°á»ng há»£p fallback.

---

## [2026-06-28] - NÃ¢ng cáº¥p Ä‘á»™ tin cáº­y Cháº©n Ä‘oÃ¡n AI, xá»­ lÃ½ minh báº¡ch khi AI Vision khÃ´ng kháº£ dá»¥ng.

### Changed
- Backend: Há»§y bá» `ruleBasedFallback`, thay báº±ng `aiUnavailableFallback`. Tráº£ vá» `source = "ai-unavailable"`, `confidence = 0` thay vÃ¬ cá»‘ tÃ¬nh Ä‘oÃ¡n bá»«a.
- Backend: Cáº£i tiáº¿n Prompt nghiÃªm ngáº·t hÆ¡n â€” yÃªu cáº§u AI tráº£ vá» "KhÃ´ng Ä‘á»§ dá»¯ liá»‡u Ä‘á»ƒ káº¿t luáº­n" náº¿u áº£nh má»/khÃ´ng rÃµ, khÃ´ng Ä‘oÃ¡n bá»‡nh bá»«a bÃ£i.
- Backend: Báº¯t buá»™c `diseaseCandidates` vÃ  `observations` pháº£i cÃ³ ná»™i dung náº¿u AI tráº£ káº¿t quáº£ thÃ nh cÃ´ng, náº¿u khÃ´ng sáº½ chuyá»ƒn sang fallback khÃ´ng kháº£ dá»¥ng.
- Backend: Giáº£m `confidence` xuá»‘ng tá»‘i Ä‘a 40% náº¿u kÃ­ch thÆ°á»›c file áº£nh quÃ¡ nhá» (< 10KB).
- Frontend: Thay Ä‘á»•i giao diá»‡n khi `source === 'ai-unavailable'` â€” hiá»ƒn thá»‹ badge "AI táº¡m thá»i khÃ´ng kháº£ dá»¥ng", khÃ´ng hiá»ƒn thá»‹ Confidence Ring, Ä‘á»•i ná»™i dung History thÃ nh "ChÆ°a cháº©n Ä‘oÃ¡n".
- Frontend: ThÃªm nháº¯c nhá»Ÿ nháº¹ náº¿u ngÆ°á»i dÃ¹ng khÃ´ng nháº­p MÃ´ táº£ triá»‡u chá»©ng, vÃ  thÃªm lá»i khuyÃªn "Äá»ƒ káº¿t quáº£ chÃ­nh xÃ¡c hÆ¡n, nÃªn táº£i 2-3 áº£nh rÃµ" dÆ°á»›i nÃºt PhÃ¢n tÃ­ch.
- Frontend: TÄƒng thá»i gian chá» cáº£nh bÃ¡o cháº­m lÃªn 10 giÃ¢y.

---

## [2026-06-28] - Tá»‘i Æ°u tá»‘c Ä‘á»™ Cháº©n Ä‘oÃ¡n AI, chuyá»ƒn model nhanh khi Gemini quÃ¡ táº£i.

### Changed
- Backend: Äá»•i chiáº¿n lÆ°á»£c retry â€” má»—i model chá»‰ thá»­ **1 láº§n**, chuyá»ƒn model tiáº¿p theo ngay khi gáº·p lá»—i 429/500/503/504 (khÃ´ng delay, khÃ´ng retry cÃ¹ng model).
- Backend: ThÃªm **timeout tá»•ng 12 giÃ¢y** â€” náº¿u quÃ¡ 12s tá»± Ä‘á»™ng fallback mÃ  khÃ´ng treo server.
- Backend: Tá»‘i Æ°u prompt â€” gá»n hÆ¡n, giá»›i háº¡n output: recommendationsâ‰¤4, diseaseCandidatesâ‰¤3, observationsâ‰¤4, preventionTipsâ‰¤3.
- Backend: Báº­t `thinkingBudget: 0` Ä‘á»ƒ táº¯t thinking cho flash models, giáº£m latency.
- Backend: Log ngáº¯n gá»n: ghi model Ä‘ang gá»i, model nÃ o lá»—i, chuyá»ƒn model nÃ o, khi nÃ o fallback.
- Frontend: Timer 8s â€” náº¿u API chÆ°a tráº£ sau 8s, Ä‘á»•i text phá»¥ thÃ nh cáº£nh bÃ¡o "AI Ä‘ang xá»­ lÃ½ hÆ¡i lÃ¢u...".
- Frontend: `finally` dá»n timer, táº¯t loading vÃ  `analyzingTooLong` cháº¯c cháº¯n.

---

## [2026-06-28] - Sá»­a loading Cháº©n Ä‘oÃ¡n AI, thÃªm retry Gemini vÃ  hiá»ƒn thá»‹ fallback rÃµ rÃ ng.


### Fixed
- Frontend: Sá»­a lá»—i loading quay hoÃ i sau khi API tráº£ káº¿t quáº£ â€” nguyÃªn nhÃ¢n do Ä‘á»c sai cáº¥u trÃºc response (`res.data.data` thay vÃ¬ `res.data`).
- Frontend: Äáº£m báº£o `setIsAnalyzing(false)` luÃ´n cháº¡y trong `finally` dÃ¹ thÃ nh cÃ´ng hay lá»—i.

### Added
- Backend: Retry Gemini tá»‘i Ä‘a 2 láº§n (chá» 1.8s má»—i láº§n) khi gáº·p lá»—i 429/500/503.
- Backend: Há»— trá»£ `GEMINI_FALLBACK_MODEL` â€” thá»­ model dá»± phÃ²ng sau khi model chÃ­nh tháº¥t báº¡i.
- Backend: Cáº£i thiá»‡n `ruleBasedFallback` khi khÃ´ng cÃ³ mÃ´ táº£ triá»‡u chá»©ng â€” message rÃµ hÆ¡n vá» tÃ¬nh tráº¡ng AI quÃ¡ táº£i.
- Frontend: Cáº£nh bÃ¡o fallback chi tiáº¿t hÆ¡n: "Gemini AI Ä‘ang quÃ¡ táº£i... HÃ£y thá»­ láº¡i sau vÃ i phÃºt."
- Backend: Cáº­p nháº­t `.env.example` vá»›i biáº¿n `GEMINI_FALLBACK_MODEL=gemini-2.0-flash`.

---

## [2026-06-28] - Ná»‘i trang Cháº©n Ä‘oÃ¡n AI vá»›i API tháº­t.


### Added
- Frontend: Táº¡o `aiDiagnosisService.js` vá»›i `createAiDiagnosis`, `getAiDiagnoses`, `getAiDiagnosisById`, `deleteAiDiagnosis` â€” dÃ¹ng `apiClient` hiá»‡n cÃ³.
- Frontend: Upload áº£nh tháº­t vá»›i preview `URL.createObjectURL`, validate Ä‘á»‹nh dáº¡ng (JPG/PNG/WEBP) vÃ  dung lÆ°á»£ng (â‰¤ 5MB), cÃ³ nÃºt X xÃ³a áº£nh.
- Frontend: Dropdown khu canh tÃ¡c láº¥y tá»« `GET /api/cultivation-areas` tháº­t. Hiá»ƒn thá»‹ "ChÆ°a cÃ³ khu canh tÃ¡c" náº¿u danh sÃ¡ch rá»—ng.
- Frontend: Gá»i `POST /api/ai-diagnosis` khi báº¥m "PhÃ¢n tÃ­ch báº±ng AI", hiá»ƒn thá»‹ káº¿t quáº£ AI tháº­t (mainDiagnosis, diseaseCandidates, observations, recommendations, preventionTips, whenToAskExpert, disclaimer).
- Frontend: Badge "âœ¦ AI Vision" hoáº·c "âš¡ Dá»± phÃ²ng" theo `source`, cáº£nh bÃ¡o khi fallback.
- Frontend: Pháº§n "3 kháº£ nÄƒng nghi ngá»" vá»›i thanh confidence bar.
- Frontend: Pháº§n "PhÃ²ng ngá»«a" vÃ  "Khi nÃ o cáº§n há»i chuyÃªn gia" hiá»ƒn thá»‹ náº¿u cÃ³ dá»¯ liá»‡u.
- Frontend: Lá»‹ch sá»­ cháº©n Ä‘oÃ¡n láº¥y tá»« `GET /api/ai-diagnosis` tháº­t, hiá»ƒn thá»‹ áº£nh thumbnail, ngÃ y giá», káº¿t quáº£, má»©c Ä‘á»™. NÃºt "Xem chi tiáº¿t" scroll lÃªn vÃ  load láº¡i káº¿t quáº£.
- Frontend: Loading skeleton khi táº£i lá»‹ch sá»­, loading spinner khi phÃ¢n tÃ­ch, error message thÃ¢n thiá»‡n.

---

## [2026-06-28] - NÃ¢ng cáº¥p backend Cháº©n Ä‘oÃ¡n AI Vision vá»›i Gemini.


### Added
- Backend: NÃ¢ng cáº¥p model `AiDiagnosis` vá»›i schema Ä‘áº§y Ä‘á»§: `mainDiagnosis`, `diseaseCandidates`, `preventionTips`, `whenToAskExpert`, `aiProvider`, `aiModel`, `source` enum (`ai-vision` / `rule-based-fallback`), `rawAiResponse`.
- Backend: Táº¡o `aiDiagnosisService.js` tÃ­ch há»£p Gemini Vision API (`@google/genai`) â€” táº£i áº£nh tá»« Cloudinary, gá»­i áº£nh base64 + prompt tiáº¿ng Viá»‡t sang Gemini Ä‘á»ƒ cháº©n Ä‘oÃ¡n sÃ¢u bá»‡nh cÃ¢y trá»“ng.
- Backend: CÆ¡ cháº¿ fallback rule-based tá»± Ä‘á»™ng khi `GEMINI_API_KEY` chÆ°a set hoáº·c Gemini gá»i tháº¥t báº¡i â€” backend khÃ´ng crash.
- Backend: Cáº­p nháº­t `aiDiagnosisController.js` sá»­ dá»¥ng Gemini Vision service, `successResponse`/`errorResponse` chuáº©n project, phÃ¢n trang cho GET danh sÃ¡ch.
- Backend: CÃ i Ä‘áº·t package `@google/genai` (Gemini SDK chÃ­nh thá»©c cá»§a Google).
- Backend: Cáº­p nháº­t `.env.example` vá»›i biáº¿n `GEMINI_API_KEY` vÃ  `GEMINI_MODEL`.
- Backend: Sá»­a bug `express.StepRouter` trong `aiDiagnosisRoutes.js`.

---


## [2026-06-24] - Táº¡o giao diá»‡n trang Cháº©n Ä‘oÃ¡n AI theo mockup Ä‘Ã£ chá»‘t.

### Added
- Frontend: Táº¡o trang `/ai-diagnosis` (component `AIDiagnosisPage.jsx`) vá»›i Ä‘áº§y Ä‘á»§ cÃ¡c section:
  - Header banner cÃ³ badge "CHáº¨N ÄOÃN", tiÃªu Ä‘á», mÃ´ táº£, minh há»a icon AI, nÃºt "Lá»‹ch sá»­ cháº©n Ä‘oÃ¡n".
  - Card upload áº£nh: vÃ¹ng kÃ©o tháº£ nÃ©t Ä‘á»©t, nÃºt "Chá»n áº£nh", preview áº£nh máº«u vá»›i tráº¡ng thÃ¡i "ÄÃ£ phÃ¢n tÃ­ch xong".
  - Form thÃ´ng tin bá»• sung: dropdown khu canh tÃ¡c, loáº¡i cÃ¢y, textarea mÃ´ táº£ triá»‡u chá»©ng (Ä‘áº¿m kÃ½ tá»± 0/300), nÃºt "PhÃ¢n tÃ­ch báº±ng AI".
  - Káº¿t quáº£ cháº©n Ä‘oÃ¡n máº«u: box tÃ³m táº¯t ná»n vÃ ng nháº¡t (tráº¡ng thÃ¡i, má»©c Ä‘á»™, Ä‘á»™ tin cáº­y 82%), khá»‘i "Nháº­n Ä‘á»‹nh", khá»‘i "Gá»£i Ã½ xá»­ lÃ½" vá»›i icon check xanh, cáº£nh bÃ¡o tham kháº£o.
  - Báº£ng "Lá»‹ch sá»­ cháº©n Ä‘oÃ¡n gáº§n Ä‘Ã¢y" vá»›i 3 dÃ²ng dá»¯ liá»‡u máº«u, badge má»©c Ä‘á»™ theo mÃ u (Cao/Trung bÃ¬nh/Tháº¥p), nÃºt "Xem chi tiáº¿t", link "Xem táº¥t cáº£ lá»‹ch sá»­".
- Frontend: Cáº­p nháº­t route `/ai-diagnosis` trong `App.jsx`.
- Frontend: Cáº­p nháº­t `Sidebar.jsx` Ä‘á»ƒ ná»‘i liÃªn káº¿t "Cháº©n Ä‘oÃ¡n AI" tá»›i trang `/ai-diagnosis`.
- Táº¥t cáº£ dá»¯ liá»‡u lÃ  mock/local, khÃ´ng gá»i API tháº­t, khÃ´ng upload áº£nh tháº­t.

---

## [2026-06-24] - ThÃªm quáº£n lÃ½ tá»a Ä‘á»™ vÄ© Ä‘á»™/kinh Ä‘á»™ cho khu canh tÃ¡c phá»¥c vá»¥ xem thá»i tiáº¿t theo khu.

### Changed
- Frontend: Cáº­p nháº­t form táº¡o vÃ  sá»­a khu canh tÃ¡c (`CultivationAreaForm`), thay tháº¿ trÆ°á»ng tá»a Ä‘á»™ chuá»—i thÃ nh 2 input VÄ© Ä‘á»™ (latitude) vÃ  Kinh Ä‘á»™ (longitude) riÃªng biá»‡t.
- Frontend: Cáº­p nháº­t `CultivationAreaCreatePage` vÃ  `CultivationAreaEditPage` Ä‘á»ƒ thÃªm validation giÃ¡ trá»‹ tá»a Ä‘á»™ (-90 Ä‘áº¿n 90 cho vÄ© Ä‘á»™, -180 Ä‘áº¿n 180 cho kinh Ä‘á»™) vÃ  tá»± Ä‘á»™ng trÃ­ch xuáº¥t / append tá»a Ä‘á»™ vÃ o `FormData` gá»­i lÃªn API.
- Frontend: Cáº­p nháº­t `CultivationAreaDetailPage` Ä‘á»ƒ hiá»ƒn thá»‹ tá»a Ä‘á»™ VÄ© Ä‘á»™, Kinh Ä‘á»™ rÃµ rÃ ng. Náº¿u chÆ°a cÃ³ tá»a Ä‘á»™ sáº½ hiá»ƒn thá»‹ "ChÆ°a cÃ³ tá»a Ä‘á»™".

---

## [2026-06-24] - LiÃªn káº¿t trang Thá»i tiáº¿t vá»›i khu canh tÃ¡c tháº­t vÃ  há»— trá»£ tá»a Ä‘á»™.

### Changed
- Backend: Cáº­p nháº­t model `CultivationArea` thÃªm `latitude` vÃ  `longitude`.
- Backend: Cáº­p nháº­t API táº¡o/sá»­a khu canh tÃ¡c cho phÃ©p lÆ°u tá»a Ä‘á»™.
- Backend: Cáº­p nháº­t API `GET /api/weather/overview` láº¥y tá»a Ä‘á»™ tháº­t theo `cultivationAreaId`, kiá»ƒm tra quyá»n sá»Ÿ há»¯u, há»— trá»£ fallback máº·c Ä‘á»‹nh náº¿u khu chÆ°a cÃ³ tá»a Ä‘á»™ kÃ¨m thÃ´ng bÃ¡o warning. Bá»• sung `protect` middleware cho route.
- Frontend: Cáº­p nháº­t trang `WeatherPage` load danh sÃ¡ch khu canh tÃ¡c tháº­t tá»« API.
- Frontend: Gá»­i `cultivationAreaId` khi fetch thá»i tiáº¿t vÃ  hiá»ƒn thá»‹ warning náº¿u dÃ¹ng tá»a Ä‘á»™ máº·c Ä‘á»‹nh.

---

## [2026-06-24] - Cáº­p nháº­t hiá»ƒn thá»‹ Nguy cÆ¡ mÆ°a hÃ´m nay trÃªn trang Thá»i tiáº¿t.

### Changed
- Frontend: Cáº­p nháº­t biáº¿n `rainChanceToday` láº¥y giÃ¡ trá»‹ lá»›n nháº¥t giá»¯a xÃ¡c suáº¥t mÆ°a hiá»‡n táº¡i vÃ  dá»± bÃ¡o mÆ°a lá»›n nháº¥t trong ngÃ y Ä‘á»ƒ hiá»ƒn thá»‹ thÃ´ng tin chÃ­nh xÃ¡c.
- Frontend: Äá»•i label card chá»‰ sá»‘ tá»« "Kháº£ nÄƒng mÆ°a" thÃ nh "Nguy cÆ¡ mÆ°a hÃ´m nay" Ä‘á»ƒ ngÆ°á»i nÃ´ng dÃ¢n dá»… hiá»ƒu vÃ  khÃ´ng tháº¥y mÃ¢u thuáº«n vá»›i thÃ´ng sá»‘ dá»± bÃ¡o mÆ°a.

---

## [2026-06-24] - Cáº­p nháº­t logic khuyáº¿n nghá»‹ vÃ  cáº£nh bÃ¡o thá»i tiáº¿t.

### Changed
- Backend: Sá»­a logic khuyáº¿n nghá»‹ thá»i tiáº¿t Ä‘á»ƒ xÃ©t cáº£ dá»± bÃ¡o mÆ°a trong ngÃ y (láº¥y giÃ¡ trá»‹ lá»›n nháº¥t giá»¯a hiá»‡n táº¡i vÃ  dá»± bÃ¡o lÆ°á»£ng mÆ°a cao nháº¥t trong ngÃ y).
- Backend: Cáº­p nháº­t cÃ¡c má»©c cáº£nh bÃ¡o vÃ  gá»£i Ã½ canh tÃ¡c chi tiáº¿t hÆ¡n dá»±a trÃªn rá»§i ro mÆ°a, Ä‘á»™ áº©m, nhiá»‡t Ä‘á»™ vÃ  sá»©c giÃ³ theo Ä‘Ãºng nghiá»‡p vá»¥ nÃ´ng nghiá»‡p (trÃ¡nh phun thuá»‘c, theo dÃµi náº¥m bá»‡nh, tÆ°á»›i Ä‘Ãºng giá», v.v.).
- Backend: Parse dá»¯ liá»‡u dá»± bÃ¡o 5 ngÃ y trÆ°á»›c khi táº¡o khuyáº¿n nghá»‹ Ä‘á»ƒ láº¥y Ä‘Æ°á»£c thÃ´ng tin bao quÃ¡t hÆ¡n vá» ngÃ y hÃ´m nay.

---

## [2026-06-24] - Ná»‘i giao diá»‡n trang Thá»i tiáº¿t vá»›i API backend tháº­t.

### Changed
- Frontend: Táº¡o `weatherService.js` Ä‘á»ƒ gá»i API láº¥y thá»i tiáº¿t.
- Frontend: Cáº­p nháº­t `WeatherPage.jsx` Ä‘á»ƒ gá»i API `GET /api/weather/overview` thÃ´ng qua `weatherService` thay vÃ¬ dÃ¹ng dá»¯ liá»‡u mock.
- Frontend: Thay tháº¿ dá»¯ liá»‡u máº«u báº±ng dá»¯ liá»‡u tháº­t tá»« API OpenWeather, bao gá»“m thá»i tiáº¿t hiá»‡n táº¡i, dá»± bÃ¡o 5 ngÃ y, cáº£nh bÃ¡o vÃ  gá»£i Ã½ canh tÃ¡c.
- Frontend: Hiá»ƒn thá»‹ tráº¡ng thÃ¡i loading khi Ä‘ang láº¥y dá»¯ liá»‡u vÃ  tráº¡ng thÃ¡i lá»—i (kÃ¨m dá»¯ liá»‡u máº«u fallback) náº¿u API gá»i tháº¥t báº¡i.
- Frontend: Gáº¯n sá»± kiá»‡n `Cáº­p nháº­t` Ä‘á»ƒ táº£i láº¡i dá»¯ liá»‡u thá»i tiáº¿t thá»±c táº¿.

---

## [2026-06-24] - Sá»­a lá»—i backend weather API vÃ  xá»­ lÃ½ dá»¯ liá»‡u OpenWeather an toÃ n hÆ¡n.

### Fixed
- Backend: Sá»­a `weatherService.js` Ä‘á»ƒ xá»­ lÃ½ lá»—i API forecast má»™t cÃ¡ch an toÃ n mÃ  khÃ´ng lÃ m sáº­p API current weather, thÃªm log lá»—i chi tiáº¿t khÃ´ng chá»©a API key.
- Backend: Cáº­p nháº­t `weatherController.js` vá»›i logic parse dá»¯ liá»‡u cháº·t cháº½ hÆ¡n cho cÃ¡c thuá»™c tÃ­nh `current` vÃ  `forecast` Ä‘á»ƒ trÃ¡nh lá»—i sáº­p server khi OpenWeather tráº£ thiáº¿u dá»¯ liá»‡u.
- Backend: API `GET /api/weather/overview` giá» Ä‘Ã¢y tráº£ vá» thÃ nh cÃ´ng kÃ¨m theo current weather ngay cáº£ khi forecast gáº·p lá»—i.

---

## [2026-06-23] - ThÃªm backend API thá»i tiáº¿t tÃ­ch há»£p OpenWeatherMap.

### Added
- Backend: ThÃªm `weatherService.js` Ä‘á»ƒ gá»i API láº¥y thá»i tiáº¿t hiá»‡n táº¡i vÃ  dá»± bÃ¡o 5 ngÃ y tá»« OpenWeatherMap.
- Backend: ThÃªm `weatherController.js` vá»›i logic phÃ¢n tÃ­ch dá»¯ liá»‡u, tá»± Ä‘á»™ng táº¡o khuyáº¿n nghá»‹ canh tÃ¡c (dá»±a trÃªn mÆ°a, Ä‘á»™ áº©m, nhiá»‡t Ä‘á»™, giÃ³) vÃ  cáº£nh bÃ¡o.
- Backend: ThÃªm API `GET /api/weather/overview` láº¥y thÃ´ng tin tá»•ng quan, há»— trá»£ param `lat`, `lon`, `locationName` (fallback máº·c Ä‘á»‹nh Báº¿n chÃ²).
- Backend: Cáº­p nháº­t `.env.example` vá»›i biáº¿n `OPENWEATHER_API_KEY`.
- Backend: Mount route `/api/weather` vÃ o `app.js`.

---

## [2026-06-23] - NÃ¢ng cáº¥p giao diá»‡n Thá»i tiáº¿t: ThÃ¢n thiá»‡n, sinh Ä‘á»™ng vÃ  nghiá»‡p vá»¥ hÆ¡n.

### Changed
- Frontend: Tinh chá»‰nh láº¡i trang `/weather` Ä‘á»ƒ giao diá»‡n cÃ³ Ä‘iá»ƒm nháº¥n, bá»›t khÃ´ cá»©ng nhÆ°ng váº«n giá»¯ nÃ©t chuyÃªn nghiá»‡p cá»§a pháº§n má»m quáº£n trá»‹.
- Frontend: LÃ m má»m cÃ¡c card báº±ng gÃ³c bo trÃ²n má»m máº¡i (`rounded-2xl`), shadow cá»±c nháº¹, vÃ  ná»n pastel Ä‘iá»ƒm xuyáº¿t.
- Frontend: Cáº­p nháº­t Header nhá» gá»n, thÃªm dropdown sá»‘ ngÃ y dá»± bÃ¡o vÃ  icon trá»±c quan.
- Frontend: TrÃ¬nh bÃ y "Dá»± bÃ¡o 5 ngÃ y" thÃ nh 5 card ngang (horizontal cards) vá»›i thiáº¿t káº¿ hiá»‡n Ä‘áº¡i, lÃ m ná»•i báº­t ngÃ y hiá»‡n táº¡i.
- Frontend: TrÃ¬nh bÃ y "Gá»£i Ã½ canh tÃ¡c hÃ´m nay" trá»±c quan hÆ¡n vá»›i icon to rÃµ (giá»t nÆ°á»›c, lÃ¡ cÃ¢y, con bá») náº±m gá»n trong cÃ¡c vÃ²ng trÃ²n tráº¯ng.
- Frontend: Cáº£nh bÃ¡o thá»i tiáº¿t thiáº¿t káº¿ láº¡i vá»›i card ná»n vÃ ng nháº¡t `amber-50`, ná»™i dung rÃµ rÃ ng, dá»… nhÃ¬n, khÃ´ng chÃ³i máº¯t.
- Frontend: NÃ¢ng cáº¥p biá»ƒu Ä‘á»“ "Diá»…n biáº¿n thá»i tiáº¿t" thÃ nh cÃ¡c thanh bar Ä‘Ã´i (nhiá»‡t Ä‘á»™ & lÆ°á»£ng mÆ°a) náº±m ngang xáº¿p ngay bÃªn cáº¡nh thá»© ngÃ y, tá»‘i giáº£n hÃ³a viá»‡c xem xu hÆ°á»›ng.
- Frontend: Äá»“ng bá»™ mÃ u xanh dÆ°Æ¡ng nháº¡t (sky/blue) cho cÃ¡c thÃ´ng sá»‘ thá»i tiáº¿t vÃ  xanh lÃ¡ (emerald) cho nÃ´ng nghiá»‡p.

---

## [2026-06-23] - Äiá»u chá»‰nh trang Thá»i tiáº¿t theo hÆ°á»›ng dashboard nÃ´ng nghiá»‡p thá»±c táº¿.

### Changed
- Frontend: Chuyá»ƒn Ä‘á»•i giao diá»‡n trang `/weather` Ä‘á»ƒ giáº£m cáº£m giÃ¡c "AI-generated UI" vÃ  giá»‘ng vá»›i pháº§n má»m quáº£n lÃ½ nÃ´ng nghiá»‡p thá»±c táº¿ hÆ¡n.
- Frontend: Bá» cÃ¡c card ná»•i/gradient trang trÃ­, thay báº±ng header gá»n gÃ ng giá»‘ng trang "Nháº­t kÃ½ canh tÃ¡c".
- Frontend: Cáº¥u trÃºc láº¡i khá»‘i Thá»i tiáº¿t hiá»‡n táº¡i thÃ nh má»™t card thÃ´ng tin duy nháº¥t vá»›i báº£ng chá»‰ sá»‘ rÃµ rÃ ng.
- Frontend: ThÃªm nhÃ£n má»©c Ä‘á»™ Æ°u tiÃªn (Cao/Trung bÃ¬nh/Tháº¥p) cho danh sÃ¡ch "Khuyáº¿n nghá»‹ canh tÃ¡c".
- Frontend: Thay Ä‘á»•i "Dá»± bÃ¡o 5 ngÃ y" tá»« dáº¡ng card to sang báº£ng dá»¯ liá»‡u (table) gá»n gÃ ng cÃ³ cá»™t gá»£i Ã½ Ä‘i kÃ¨m.
- Frontend: Cáº­p nháº­t cáº£nh bÃ¡o thá»i tiáº¿t thÃ nh list gá»n nháº¹, loáº¡i bá» cÃ¡c mÃ u ná»n quÃ¡ chÃ³i.
- Frontend: Thay tháº¿ biá»ƒu Ä‘á»“ cÅ© báº±ng báº£ng "Xu hÆ°á»›ng nhiá»‡t Ä‘á»™ & lÆ°á»£ng mÆ°a" dáº¡ng thanh máº£nh, mang tÃ­nh dá»¯ liá»‡u quáº£n lÃ½.
- Frontend: Cáº­p nháº­t `weatherMockData.js` vá»›i cÃ¡c tá»« vá»±ng nghiá»‡p vá»¥ nÃ´ng nghiá»‡p sÃ¡t thá»±c táº¿ (phun thuá»‘c, náº¥m lÃ¡, bÃ³n phÃ¢n vÃ£i,...).

---

## [2026-06-23] - Tinh chá»‰nh giao diá»‡n trang Thá»i tiáº¿t.

### Changed
- Frontend: Thiáº¿t káº¿ láº¡i trang `/weather` gá»n gÃ ng vÃ  giá»‘ng dashboard chuyÃªn nghiá»‡p hÆ¡n.
- Frontend: Thu nhá» Hero header, di chuyá»ƒn thanh lá»c lÃªn cÃ¹ng dÃ²ng hoáº·c liá»n ká».
- Frontend: Chia layout 2 cá»™t chÃ­nh (7-5 hoáº·c 8-4): Cá»™t trÃ¡i rá»™ng hiá»ƒn thá»‹ Thá»i tiáº¿t hÃ´m nay vÃ  Dá»± bÃ¡o 5 ngÃ y dáº¡ng lÆ°á»›i 5 Ã´; Cá»™t pháº£i háº¹p hiá»ƒn thá»‹ Cáº£nh bÃ¡o thá»i tiáº¿t (dáº¡ng danh sÃ¡ch) vÃ  Gá»£i Ã½ canh tÃ¡c (dáº¡ng timeline).
- Frontend: Biá»ƒu Ä‘á»“ Ä‘Æ°á»£c thu gá»n chiá»u cao xuá»‘ng má»©c tá»‘i thiá»ƒu nhÆ°ng váº«n rÃµ rÃ ng.
- Frontend: Chuáº©n hÃ³a font chá»¯, icon nhá» vá»«a pháº£i, mÃ u sáº¯c dá»‹u nháº¹, trÃ¡nh rá»‘i máº¯t. Cáº­p nháº­t `weatherMockData.js` vá»›i danh sÃ¡ch cáº£nh bÃ¡o nhiá»u dÃ²ng.

---

## [2026-06-23] - Táº¡o giao diá»‡n trang Thá»i tiáº¿t vá»›i dá»¯ liá»‡u máº«u.

### Added
- Frontend: Táº¡o trang `/weather` (component `WeatherPage.jsx`) vá»›i cÃ¡c pháº§n: Hero header, 4 tháº» chá»‰ sá»‘ nhanh, Bá»™ lá»c, Thá»i tiáº¿t hÃ´m nay, Dá»± bÃ¡o 5 ngÃ y, Gá»£i Ã½ canh tÃ¡c, Cáº£nh bÃ¡o thá»i tiáº¿t, Biá»ƒu Ä‘á»“.
- Frontend: Táº¡o file `weatherMockData.js` chá»©a dá»¯ liá»‡u tÄ©nh máº«u cho trang Thá»i tiáº¿t (chÆ°a gá»i API tháº­t).
- Frontend: Cáº­p nháº­t route `/weather` trong `App.jsx`.
- Frontend: Cáº­p nháº­t `Sidebar.jsx` Ä‘á»ƒ ná»‘i liÃªn káº¿t "Thá»i tiáº¿t" tá»›i trang `/weather`.

---

## [2026-06-23] - ThÃªm sá»­a vÃ  xÃ³a má»m Nháº­t kÃ½ canh tÃ¡c.

### Added
- Backend: ThÃªm API `PUT /api/cultivation-areas/:cultivationAreaId/farming-logs/:logId` Ä‘á»ƒ cáº­p nháº­t nháº­t kÃ½ canh tÃ¡c.
- Backend: ThÃªm API `PATCH /api/cultivation-areas/:cultivationAreaId/farming-logs/:logId/archive` Ä‘á»ƒ xÃ³a má»m nháº­t kÃ½ canh tÃ¡c.
- Frontend: Báº£ng Nháº­t kÃ½ canh tÃ¡c hiá»ƒn thá»‹ dá»¯ liá»‡u tháº­t vÃ  ná»‘i nÃºt Sá»­a/XÃ³a.
- Frontend: NÃºt Sá»­a táº£i dá»¯ liá»‡u lÃªn form, Ä‘á»•i tiÃªu Ä‘á» thÃ nh "Sá»­a nháº­t kÃ½ canh tÃ¡c", táº¡m áº©n pháº§n cáº­p nháº­t áº£nh vÃ  gá»­i PUT request khi lÆ°u.
- Frontend: NÃºt XÃ³a hiá»‡n há»™p thoáº¡i xÃ¡c nháº­n thÃ¢n thiá»‡n, gá»­i PATCH archive vÃ  táº£i láº¡i dá»¯ liá»‡u.

---

## [2026-06-22] - Sá»­a lá»—i upload áº£nh Cloudinary cho nháº­t kÃ½ canh tÃ¡c.

### Fixed
- `backend/src/services/cloudinaryService.js`: Sá»­a lá»—i upload stream cá»§a Cloudinary báº±ng cÃ¡ch import module `stream` cá»§a Node.js vÃ  sá»­ dá»¥ng `stream.Readable` Ä‘á»ƒ táº¡o luá»“ng thay cho `stream.end(buffer)`, giÃºp upload buffer á»•n Ä‘á»‹nh hÆ¡n tá»« memoryStorage cá»§a multer.

---

## [2026-06-22] - Sá»­a lá»—i banner Cloudinary cÃ²n hiá»ƒn thá»‹ sau khi táº¡o nháº­t kÃ½ canh tÃ¡c thÃ nh cÃ´ng.

### Fixed
- `backend/src/controllers/farmingLog.controller.js`: XÃ³a Ä‘iá»u kiá»‡n kiá»ƒm tra cá»©ng `process.env.CLOUDINARY_CLOUD_NAME !== 'cloud_name_cua_ban'` Ä‘á»ƒ khÃ´ng cháº·n náº¿u file `.env` Ä‘Ã£ cÃ³ Ä‘á»§ 3 biáº¿n cáº¥u hÃ¬nh.
- `frontend/src/components/farming-logs/FarmingLogForm.jsx`: Äáº£m báº£o gá»i `setSubmitError('')` trong block xá»­ lÃ½ thÃ nh cÃ´ng trÆ°á»›c khi callback `onSave` Ä‘á»ƒ clear sáº¡ch state lá»—i.

---

## [2026-06-22] - Sá»­a lá»—i Ä‘á»c cáº¥u hÃ¬nh Cloudinary khi upload áº£nh nháº­t kÃ½ canh tÃ¡c.

### Fixed
- `backend/src/config/cloudinary.js`: ThÃªm import `env.js` á»Ÿ Ä‘áº§u file Ä‘á»ƒ Ä‘áº£m báº£o `dotenv.config()` luÃ´n cháº¡y trÆ°á»›c khi cáº¥u hÃ¬nh `cloudinary.config()`. Kháº¯c phá»¥c lá»—i `process.env` bá»‹ `undefined` khiáº¿n server bÃ¡o thiáº¿u cáº¥u hÃ¬nh dÃ¹ file `.env` Ä‘Ã£ cÃ³.
- `backend/src/server.js`: Äá»•i thá»© tá»± import Ä‘á»ƒ `env.js` load trÆ°á»›c `app.js`.

---

## [2026-06-22] - ThÃªm upload áº£nh minh chá»©ng khi táº¡o nháº­t kÃ½ canh tÃ¡c.


### Added
- `backend/src/middlewares/uploadMiddleware.js`: ThÃªm `uploadFarmingLogImages` â€” multer `array('images', 5)`, cÃ¹ng fileFilter vÃ  limit 5MB Ä‘Ã£ cÃ³, xá»­ lÃ½ lá»—i `LIMIT_FILE_SIZE` vÃ  `LIMIT_UNEXPECTED_FILE` tiáº¿ng Viá»‡t.
- `backend/src/controllers/farmingLog.controller.js`: ThÃªm import `uploadImageBuffer`, `deleteImageByPublicId`. `createFarmingLog` kiá»ƒm tra `req.files`, upload tá»«ng áº£nh lÃªn Cloudinary folder `nong-tro-ai/farming-logs`, rollback áº£nh Ä‘Ã£ upload náº¿u táº¡o báº£n ghi lá»—i.
- `backend/src/routes/farmingLog.routes.js`: Gáº¯n `uploadFarmingLogImages` middleware trÆ°á»›c `createFarmingLog` trÃªn route `POST`.

### Changed
- `frontend/src/components/farming-logs/FarmingLogForm.jsx`:
  - Bá» UI "ChÆ°a há»— trá»£ upload tháº­t", thay báº±ng input file tháº­t + drop zone.
  - Preview thumbnail áº£nh Ä‘Ã£ chá»n, nÃºt X bá» tá»«ng áº£nh.
  - Validate Ä‘á»‹nh dáº¡ng (JPG/PNG/WEBP), kÃ­ch thÆ°á»›c (â‰¤ 5MB), sá»‘ lÆ°á»£ng (â‰¤ 5) trÃªn frontend trÆ°á»›c khi submit.
  - Gá»­i `FormData` khi cÃ³ áº£nh (multipart/form-data), gá»­i JSON khi khÃ´ng cÃ³ áº£nh â€” khÃ´ng set `Content-Type` thá»§ cÃ´ng.
  - NÃºt Ä‘á»•i text: "Äang táº£i áº£nh..." khi cÃ³ áº£nh, "Äang lÆ°u..." khi khÃ´ng cÃ³.
  - Revoke object URLs khi reset form hoáº·c há»§y.
- `frontend/src/components/farming-logs/FarmingLogTable.jsx`:
  - Cá»™t "HÃ¬nh áº£nh": hiá»ƒn thá»‹ thumbnail nhá» (32x32px) cá»§a áº£nh Ä‘áº§u tiÃªn tá»« `log._raw.images[0].secureUrl` náº¿u cÃ³.
  - Badge hiá»ƒn thá»‹ sá»‘ áº£nh dáº¡ng "N áº£nh" thay vÃ¬ chá»‰ sá»‘.
  - KhÃ´ng cÃ³ áº£nh: hiá»ƒn thá»‹ "â€”".

---

## [2026-06-22] - Ná»‘i form ghi nháº­t kÃ½ canh tÃ¡c vá»›i API táº¡o dá»¯ liá»‡u tháº­t.


### Changed
- Cáº­p nháº­t `frontend/src/components/farming-logs/FarmingLogForm.jsx`:
  - Nháº­n prop `areas` (danh sÃ¡ch khu tháº­t) vÃ  `defaultAreaId` tá»« page thay vÃ¬ dÃ¹ng SAMPLE_AREAS hardcode.
  - ThÃªm mapping `ACTIVITY_TYPE_ENUM` (label tiáº¿ng Viá»‡t â†’ API enum) trÆ°á»›c khi gá»­i.
  - `handleSubmit` gá»i `POST /api/cultivation-areas/:cultivationAreaId/farming-logs` báº±ng `apiClient`.
  - ThÃªm `isSubmitting` state: disable toÃ n bá»™ inputs vÃ  Ä‘á»•i nÃºt thÃ nh `Loader2 + "Äang lÆ°u..."` trong khi chá».
  - ThÃªm banner lá»—i `submitError` dÆ°á»›i header form khi API tráº£ lá»—i.
  - Validate Ä‘á»§ 4 trÆ°á»ng báº¯t buá»™c trÆ°á»›c khi gá»­i; lá»—i hiá»‡n ngay dÆ°á»›i tá»«ng field.
  - Sau khi API thÃ nh cÃ´ng: reset form, gá»i `onSave()` Ä‘á»ƒ page reload báº£ng.
  - Upload áº£nh giá»¯ nguyÃªn UI placeholder, chÆ°a gá»­i `images`.
- Cáº­p nháº­t `frontend/src/pages/FarmingLogsPage.jsx`:
  - `handleSave` (sau khi form thÃ nh cÃ´ng): hiá»‡n toast "Táº¡o nháº­t kÃ½ canh tÃ¡c thÃ nh cÃ´ng.", Ä‘Ã³ng form, gá»i `fetchLogs` Ä‘á»ƒ báº£ng cáº­p nháº­t ngay mÃ  khÃ´ng reload trang.
  - Truyá»n `areas` vÃ  `defaultAreaId={selectedAreaId}` xuá»‘ng `FarmingLogForm`.

---

## [2026-06-22] - Ná»‘i trang Nháº­t kÃ½ canh tÃ¡c vá»›i API láº¥y danh sÃ¡ch dá»¯ liá»‡u tháº­t.


### Changed
- Cáº­p nháº­t `frontend/src/pages/FarmingLogsPage.jsx`:
  - Gá»i `GET /api/cultivation-areas` khi mount Ä‘á»ƒ láº¥y danh sÃ¡ch khu canh tÃ¡c tháº­t, tá»± chá»n khu Ä‘áº§u tiÃªn.
  - Gá»i `GET /api/cultivation-areas/:cultivationAreaId/farming-logs` Ä‘á»ƒ láº¥y nháº­t kÃ½ tháº­t tá»« MongoDB.
  - Bá» toÃ n bá»™ dá»¯ liá»‡u máº«u hardcode (`SAMPLE_LOGS`), báº£ng hiá»ƒn thá»‹ dá»¯ liá»‡u tháº­t.
  - Filter Khu canh tÃ¡c dÃ¹ng danh sÃ¡ch tháº­t tá»« API; Loáº¡i hoáº¡t Ä‘á»™ng, Tá»« ngÃ y, Äáº¿n ngÃ y gá»­i query Ä‘áº¿n backend khi báº¥m nÃºt "Lá»c".
  - Loading state: skeleton 3 dÃ²ng trong báº£ng khi Ä‘ang táº£i.
  - Error state: banner Ä‘á» thÃ¢n thiá»‡n khi API lá»—i.
  - Empty state 2 trÆ°á»ng há»£p: (1) khÃ´ng cÃ³ khu canh tÃ¡c, (2) cÃ³ khu nhÆ°ng chÆ°a cÃ³ nháº­t kÃ½.
  - Map `activityType` enum â†’ tiáº¿ng Viá»‡t trÆ°á»›c khi hiá»ƒn thá»‹.
  - Format `activityDate` ISO â†’ "dd/mm/yyyy HH:mm" hoáº·c "dd/mm/yyyy".
  - DÃ¹ng `apiClient` cÃ³ sáºµn, khÃ´ng táº¡o axios má»›i.

### Notes
- NÃºt Sá»­a vÃ  XÃ³a trong báº£ng chÆ°a gá»i API â€” placeholder `console.log` vÃ  toast thÃ´ng bÃ¡o.
- Form ghi nháº­t kÃ½ bÃªn pháº£i chÆ°a submit tháº­t â€” sáº½ ná»‘i API á»Ÿ bÆ°á»›c tiáº¿p theo.

---

## [2026-06-22] - ThÃªm API láº¥y danh sÃ¡ch nháº­t kÃ½ canh tÃ¡c.


### Added
- ThÃªm `getFarmingLogs` vÃ o `backend/src/controllers/farmingLog.controller.js`.
  - Há»— trá»£ phÃ¢n trang (`page`, `limit`, tá»‘i Ä‘a 100 báº£n ghi/trang).
  - Lá»c theo `activityType` (náº¿u Ä‘Ãºng enum), khoáº£ng ngÃ y `dateFrom`/`dateTo` (tá»± Ä‘á»™ng set end-of-day cho dateTo).
  - TÃ¬m kiáº¿m `keyword` theo regex khÃ´ng phÃ¢n biá»‡t hoa thÆ°á»ng trÃªn ba trÆ°á»ng: `content`, `performer`, `note`.
  - Sáº¯p xáº¿p: `activityDate` giáº£m dáº§n â†’ `createdAt` giáº£m dáº§n.
  - Chá»‰ tráº£ báº£n ghi `archivedAt: null` (khÃ´ng xÃ³a má»m).
- ThÃªm route `GET /api/cultivation-areas/:cultivationAreaId/farming-logs` vÃ o `backend/src/routes/farmingLog.routes.js`.

---

## [2026-06-22] - ThÃªm backend API táº¡o nháº­t kÃ½ canh tÃ¡c.


### Added
- Táº¡o model `FarmingLog` táº¡i `backend/src/models/FarmingLog.js`, collection `farminglogs`.
  - Fields: `user`, `cultivationArea`, `activityType` (enum), `activityDate`, `content`, `performer`, `note`, `images` (metadata array), `archivedAt`.
  - 4 compound indexes Ä‘áº£m báº£o truy váº¥n nhanh theo user + khu + ngÃ y.
  - `toJSON` transform chuáº©n: `_id â†’ id`, `__v â†’ version`.
- Táº¡o controller `createFarmingLog` táº¡i `backend/src/controllers/farmingLog.controller.js`.
  - Validate `activityType` (báº¯t buá»™c, Ä‘Ãºng enum), `activityDate` (báº¯t buá»™c, parse Date), `content` (min 2 kÃ½ tá»±).
  - `user` luÃ´n láº¥y tá»« token JWT, `cultivationArea` tá»« URL params â€” khÃ´ng nháº­n tá»« body.
  - Kiá»ƒm tra khu canh tÃ¡c tá»“n táº¡i, thuá»™c user, khÃ´ng bá»‹ archived trÆ°á»›c khi táº¡o.
  - Tráº£ 404 rÃµ rÃ ng tiáº¿ng Viá»‡t náº¿u khÃ´ng tÃ¬m tháº¥y hoáº·c khÃ´ng cÃ³ quyá»n.
- Táº¡o route `POST /api/cultivation-areas/:cultivationAreaId/farming-logs` táº¡i `backend/src/routes/farmingLog.routes.js`.
- Mount route vÃ o `backend/src/app.js`.

### Security
- Endpoint yÃªu cáº§u JWT (`protect` middleware).
- Kiá»ƒm tra quyá»n sá»Ÿ há»¯u khu canh tÃ¡c trÆ°á»›c khi ghi nháº­t kÃ½.
- Client khÃ´ng thá»ƒ tá»± set `user`, `cultivationArea`, `archivedAt`.

---

## [2026-06-22] - Polish nháº¹ giao diá»‡n trang Nháº­t kÃ½ canh tÃ¡c.


### Changed
- `FarmingLogTable.jsx`: Header báº£ng rÃµ hÆ¡n (ná»n `slate-100`, border Ä‘áº­m hÆ¡n), hover row dÃ¹ng `emerald-50/40` nháº¹ nhÃ ng hÆ¡n.
- `FarmingLogTable.jsx`: NÃºt Sá»­a/XÃ³a luÃ´n hiá»‡n mÃ u ná»n + border (xanh/Ä‘á» nháº¹), opacity tá»« 30% â†’ 100% khi hover row â€” nhÃ¬n rÃµ lÃ  cÃ³ thá»ƒ báº¥m.
- `FarmingLogForm.jsx`: ThÃªm wrapper `Field` dÃ¹ng chung Ä‘á»ƒ spacing giá»¯a cÃ¡c field Ä‘á»“ng Ä‘á»u (`space-y-4`).
- `FarmingLogForm.jsx`: Body form cÃ³ `overflow-y-auto` Ä‘á»ƒ scroll Ä‘á»™c láº­p khi mÃ n hÃ¬nh nhá», footer nÃºt Há»§y/LÆ°u cá»‘ Ä‘á»‹nh (`shrink-0`) khÃ´ng bá»‹ Ä‘áº©y ra ngoÃ i mÃ n hÃ¬nh.
- `FarmingLogForm.jsx`: Input ná»n tráº¯ng thay `slate-50`, viá»n rÃµ hÆ¡n khi focus.
- `FarmingLogForm.jsx`: Badge "ChÆ°a há»— trá»£ upload tháº­t" tone xuá»‘ng xÃ¡m nháº¡t, Ã­t gÃ¢y chÃº Ã½.

---

## [2026-06-22] - ThÃªm giao diá»‡n trang Nháº­t kÃ½ canh tÃ¡c báº±ng dá»¯ liá»‡u máº«u.


### Added
- Trang `/farming-logs` vá»›i Ä‘áº§y Ä‘á»§ giao diá»‡n nháº­t kÃ½ canh tÃ¡c (dá»¯ liá»‡u máº«u, chÆ°a ná»‘i API).
- Component `FarmingLogTable.jsx` táº¡i `frontend/src/components/farming-logs/`: báº£ng hiá»ƒn thá»‹ nháº­t kÃ½ vá»›i badge mÃ u theo loáº¡i hoáº¡t Ä‘á»™ng, nÃºt Sá»­a/XÃ³a hiá»‡n khi hover.
- Component `FarmingLogForm.jsx` táº¡i `frontend/src/components/farming-logs/`: panel form bÃªn pháº£i gá»“m chá»n khu canh tÃ¡c, grid loáº¡i hoáº¡t Ä‘á»™ng dáº¡ng button mÃ u, ngÃ y thá»±c hiá»‡n, ná»™i dung, ngÆ°á»i thá»±c hiá»‡n, khu upload áº£nh placeholder, ghi chÃº.
- Bá»™ lá»c 4 Ä‘iá»u kiá»‡n: Khu canh tÃ¡c, Loáº¡i hoáº¡t Ä‘á»™ng, Tá»« ngÃ y, Äáº¿n ngÃ y.
- Sidebar: Äá»•i "Nháº­t kÃ½" thÃ nh "Nháº­t kÃ½ canh tÃ¡c", path `#` â†’ `/farming-logs`.
- Badge mÃ u theo loáº¡i hoáº¡t Ä‘á»™ng: BÃ³n phÃ¢n (xanh lÃ¡), TÆ°á»›i nÆ°á»›c (xanh dÆ°Æ¡ng), Phun thuá»‘c (cam), Kiá»ƒm tra sÃ¢u bá»‡nh (Ä‘á»), LÃ m cá» (tÃ­m), Thu hoáº¡ch (emerald), Ghi chÃº/KhÃ¡c (xÃ¡m).
- Component `FarmingLogForm.jsx` táº¡i `frontend/src/components/farming-logs/`: panel form bÃªn pháº£i gá»“m chá» n khu canh tÃ¡c, grid loáº¡i hoáº¡t Ä‘á»™ng dáº¡ng button mÃ u, ngÃ y thá»±c hiá»‡n, ná»™i dung, ngÆ°á» i thá»±c hiá»‡n, khu upload áº£nh placeholder, ghi chÃº.
- Bá»™ lá» c 4 Ä‘iá» u kiá»‡n: Khu canh tÃ¡c, Loáº¡i hoáº¡t Ä‘á»™ng, Tá»« ngÃ y, Ä áº¿n ngÃ y.
- Sidebar: Ä á»•i "Nháº­t kÃ½" thÃ nh "Nháº­t kÃ½ canh tÃ¡c", path `#` â†’ `/farming-logs`.
- Badge mÃ u theo loáº¡i hoáº¡t Ä‘á»™ng: BÃ³n phÃ¢n (xanh lÃ¡), TÆ°á»›i nÆ°á»›c (xanh dÆ°Æ¡ng), Phun thuá»‘c (cam), Kiá»ƒm tra sÃ¢u bá»‡nh (Ä‘á» ), LÃ m cá»  (tÃ­m), Thu hoáº¡ch (emerald), Ghi chÃº/KhÃ¡c (xÃ¡m).
- Responsive: Desktop â€” báº£ng trÃ¡i, form bÃªn pháº£i khi má»Ÿ; mÃ n hÃ¬nh nhá»  â€” form xuá»‘ng dÆ°á»›i.

### Notes
- ChÆ°a gá» i API backend. Táº¥t cáº£ dá»¯ liá»‡u lÃ  mock/local.
- Upload áº£nh chá»‰ lÃ  placeholder, chÆ°a káº¿t ná»‘i Cloudinary.
- NÃºt Sá»­a hiá»‡n táº¡i chá»‰ log console, chá»  ná»‘i API tháº­t.
- Form ghi nháº­t kÃ½ bÃªn pháº£i chÆ°a submit tháº­t â€” sáº½ ná»‘i API á»Ÿ bÆ°á»›c tiáº¿p theo.

---

## [2026-07-06] - Gia cố ổn định module Chẩn đoán AI

### Fixed
- Bổ sung validation khu canh tác, xử lý lỗi Gemini/Cloudinary và fallback thân thiện khi dịch vụ AI không khả dụng, tránh hiển thị raw error ra giao diện.

## [2026-08-02] - Nâng cấp toàn diện xuất Báo cáo PDF & Excel chuẩn Doanh nghiệp

### Added
- Thêm `reportNormalizer.js` đồng bộ và chuẩn hóa dữ liệu báo cáo giữa UI, PDF và Excel.
- Phân trang độc lập theo chuẩn khổ in A4 (Multi-page container 794x1123px) cho template in PDF `ReportPrintTemplate.jsx`.

### Changed
- Nâng cấp `exportReportPdf.js`: Chụp canvas theo từng trang A4 riêng biệt, lặp lại header bảng ở mỗi trang, cố định footer số trang (Trang X/N) và khối chữ ký xác nhận ngay ngắn ở trang kết luận, loại bỏ triệt để hiện tượng ngắt đôi bảng hoặc trang 3 bị trống.
- Nâng cấp `exportReportExcel.js`:
  - Sheet `01_Tong_quan`: Thiết kế dạng Executive Dashboard với các Block/Card KPI nổi bật (Doanh thu, Chi phí, Lợi nhuận ròng tự đổi màu theo trạng thái lãi/lỗ), Hộp nhận xét điều hành (Executive Briefing), Bảng tóm tắt chỉ tiêu kinh tế và Bảng cơ cấu chi phí.
  - Các Sheet chi tiết (`02_Khu_canh_tac`, `03_Chi_phi`, `04_Thu_hoach`): Bổ sung dòng Total Row chắc chắn với cả công thức `=SUM(...)` và giá trị tính sẵn (pre-calculated result), hiển thị số liệu tức thì trên mọi phần mềm đọc Excel/Google Sheets.

### Fixed
- Sửa triệt để lỗi Hook violation (White screen) trên trang Reports và khắc phục vấn đề màu CSS không tương thích trong html2canvas.

---

## [2026-06-22] - ThÃªm sá»­a vÃ  xÃ³a má» m thu hoáº¡ch trÃªn trang Chi phÃ­ & Thu hoáº¡ch.


### Added
- Backend: `PUT /api/cultivation-areas/:cultivationAreaId/harvests/:harvestId` â€” cáº­p nháº­t thu hoáº¡ch.
- Backend: `PATCH /api/cultivation-areas/:cultivationAreaId/harvests/:harvestId/archive` â€” xÃ³a má» m thu hoáº¡ch.
- Frontend: Báº£ng Thu hoáº¡ch cÃ³ nÃºt Sá»­a (bÃºt chÃ¬) vÃ  XÃ³a (thÃ¹ng rÃ¡c) xuáº¥t hiá»‡n khi hover tá»«ng dÃ²ng.
## [2026-06-21] - ThÃªm sá»­a vÃ  xÃ³a má»m chi phÃ­ trÃªn trang Chi phÃ­ & Thu hoáº¡ch.

### Added
- Backend: `PUT /api/cultivation-areas/:cultivationAreaId/expenses/:expenseId` â€” cáº­p nháº­t chi phÃ­.
- Backend: `PATCH /api/cultivation-areas/:cultivationAreaId/expenses/:expenseId/archive` â€” xÃ³a má»m chi phÃ­.
- Frontend: Báº£ng Chi phÃ­ cÃ³ nÃºt Sá»­a (bÃºt chÃ¬) vÃ  XÃ³a (thÃ¹ng rÃ¡c) xuáº¥t hiá»‡n khi hover tá»«ng dÃ²ng.
- NÃºt Sá»­a má»Ÿ láº¡i `ExpenseFormModal` vá»›i tiÃªu Ä‘á» "Sá»­a chi phÃ­", form Ä‘iá»n sáºµn dá»¯ liá»‡u cÅ©, nÃºt Submit Ä‘á»•i thÃ nh "Cáº­p nháº­t chi phÃ­".
- NÃºt XÃ³a hiá»‡n há»™p confirm, gá»i PATCH archive rá»“i reload báº£ng vÃ  stats.

---

## [2026-06-21] - ThÃªm modal ghi thu hoáº¡ch má»›i trÃªn trang Chi phÃ­ & Thu hoáº¡ch.

### Added
- Táº¡o component `HarvestFormModal.jsx` táº¡i `frontend/src/components/costs/`.
- Nháº¥n nÃºt "+Â Ghi thu hoáº¡ch" má»Ÿ modal nháº­p liá»‡u gá»“m: tiÃªu Ä‘á», ngÃ y, sáº£n lÆ°á»£ng, Ä‘Æ¡n giÃ¡, cháº¥t lÆ°á»£ng, thÆ°Æ¡ng lÃ¡i.
- Doanh thu táº¡m tÃ­nh tá»± cáº­p nháº­t real-time khi Ä‘iá»n sáº£n lÆ°á»£ng/Ä‘Æ¡n giÃ¡.
- Modal gá»­i `POST /api/cultivation-areas/:cultivationAreaId/harvests`, cáº­p nháº­t báº£ng thu hoáº¡ch vÃ  stats ngay sau khi lÆ°u.

---

## [2026-06-21] - ThÃªm táº¡o khu canh tÃ¡c nhanh trong modal ghi chi phÃ­.

### Changed
- Cáº­p nháº­t `ExpenseFormModal.jsx`: thÃªm panel táº¡o khu canh tÃ¡c nhanh ngay bÃªn trong modal.
- Sau khi táº¡o khu, dropdown tá»± chá»n khu vá»«a táº¡o, khÃ´ng Ä‘Ã³ng modal ghi chi phÃ­.
- ThÃªm prop `onAreasRefresh` Ä‘á»ƒ Ä‘á»“ng bá»™ láº¡i danh sÃ¡ch khu canh tÃ¡c trÃªn trang sau khi táº¡o.

---

## [2026-06-21] - ThÃªm modal ghi chi phÃ­ má»›i trÃªn trang Chi phÃ­ & Thu hoáº¡ch.

### Added
- Táº¡o component `ExpenseFormModal.jsx` táº¡i `frontend/src/components/costs/`.
- Nháº¥n nÃºt "+Â Ghi chi phÃ­" trÃªn trang /costs-harvests má»Ÿ modal nháº­p liá»‡u.
- Modal gá»­i `POST /api/cultivation-areas/:cultivationAreaId/expenses` vá»›i dá»¯ liá»‡u thá»±c, cáº­p nháº­t báº£ng chi phÃ­ vÃ  stats ngay sau khi lÆ°u.

---

## [2026-06-21] - Sá»­a lá»—i táº£i dá»¯ liá»‡u trÃªn trang Chi phÃ­ & Thu hoáº¡ch.

### Fixed
- Sá»­a tÃ­nh tá»•ng thá»‘ng kÃª trang Chi phÃ­ & Thu hoáº¡ch tá»« dá»¯ liá»‡u tháº­t (tÃ­nh trá»±c tiáº¿p tá»« danh sÃ¡ch items Ä‘á»ƒ trÃ¡nh lá»—i summary).
- Sá»­a lá»—i sá»­ dá»¥ng `apiClient.all` khÃ´ng há»£p lá»‡ (gÃ¢y undefined function) thay báº±ng `Promise.all` khi táº£i dá»¯ liá»‡u chi phÃ­ vÃ  thu hoáº¡ch.
- ThÃªm `console.error` chi tiáº¿t khi cÃ³ lá»—i gá»i API Ä‘á»ƒ dá»… dÃ ng debug.

---

## [2026-06-21] - Ná»‘i giao diá»‡n Chi phÃ­ & Thu hoáº¡ch vá»›i API thá»±c.

### Changed
- Cáº­p nháº­t `CostsHarvestsPage.jsx` Ä‘á»ƒ fetch dá»¯ liá»‡u thá»±c tá»« API danh sÃ¡ch khu canh tÃ¡c, chi phÃ­ vÃ  thu hoáº¡ch.
- Thay tháº¿ cÃ¡c giÃ¡ trá»‹ tá»•ng thá»‘ng kÃª (chi phÃ­, thu hoáº¡ch, doanh thu) báº±ng dá»¯ liá»‡u tá»« API.
- Há»— trá»£ format tiá»n tá»‡ vÃ  ngÃ y thÃ¡ng, xá»­ lÃ½ state loading, error vÃ  empty list.

---

## [2026-06-21] - ThÃªm API láº¥y danh sÃ¡ch thu hoáº¡ch theo khu canh tÃ¡c.

### Added
- ThÃªm API `GET /api/cultivation-areas/:cultivationAreaId/harvests` Ä‘á»ƒ láº¥y danh sÃ¡ch thu hoáº¡ch.
- Há»— trá»£ phÃ¢n trang, lá»c, tÃ¬m kiáº¿m vÃ  tÃ­nh tá»•ng (`totalQuantity`, `totalRevenue`).

---

## [2026-06-21] - ThÃªm API táº¡o thu hoáº¡ch liÃªn káº¿t vá»›i khu canh tÃ¡c.

### Added
- ThÃªm model `Harvest` cho module thu hoáº¡ch.
- ThÃªm API `POST /api/cultivation-areas/:cultivationAreaId/harvests` Ä‘á»ƒ táº¡o thu hoáº¡ch.
- ThÃªm logic tá»± Ä‘á»™ng tÃ­nh `totalRevenue` vÃ  kiá»ƒm tra há»£p lá»‡ dá»¯ liá»‡u cÆ¡ báº£n.

---

## [2026-06-21] - ThÃªm API láº¥y danh sÃ¡ch chi phÃ­ theo khu canh tÃ¡c.

### Added
- ThÃªm API `GET /api/cultivation-areas/:cultivationAreaId/expenses` Ä‘á»ƒ láº¥y danh sÃ¡ch chi phÃ­.
- Há»— trá»£ phÃ¢n trang, lá»c, tÃ¬m kiáº¿m vÃ  tÃ­nh tá»•ng tiá»n (`totalAmount`).

---

## [2026-06-18] - ThÃªm backend táº¡o chi phÃ­ liÃªn káº¿t vá»›i khu canh tÃ¡c.

### Added
- ThÃªm model `Expense` cho module chi phÃ­.
- ThÃªm API `POST /api/cultivation-areas/:cultivationAreaId/expenses` Ä‘á»ƒ táº¡o chi phÃ­.
- ThÃªm logic kiá»ƒm tra quyá»n vÃ  tráº¡ng thÃ¡i khu canh tÃ¡c trÆ°á»›c khi táº¡o chi phÃ­.

---

## [2026-06-15] - ThÃªm giao diá»‡n trang Chi phÃ­ & Thu hoáº¡ch vá»›i dá»¯ liá»‡u demo.

### Added
- Trang /costs-harvests vá»›i hero banner áº£nh ruá»™ng lÃºa thá»±c táº¿.
- 4 card thá»‘ng kÃª: Tá»•ng chi phÃ­, Sáº£n lÆ°á»£ng, Doanh thu táº¡m tÃ­nh, Lá»£i nhuáº­n dá»± kiáº¿n.
- Bá»™ lá»c: tÃ¬m kiáº¿m, lá»c khu canh tÃ¡c, loáº¡i giao dá»‹ch, thÃ¡ng, tráº¡ng thÃ¡i.
- Báº£ng chi phÃ­ gáº§n Ä‘Ã¢y vÃ  báº£ng thu hoáº¡ch gáº§n Ä‘Ã¢y vá»›i dá»¯ liá»‡u demo.
- Biá»ƒu Ä‘á»“ cá»™t CSS chi phÃ­ vs doanh thu theo 6 thÃ¡ng.
- Section hiá»‡u quáº£ theo 3 khu canh tÃ¡c (doanh thu, chi phÃ­, lá»£i nhuáº­n, tá»· suáº¥t).

---


## [2026-06-15] - Cáº­p nháº­t sidebar: thay MÃ¹a vá»¥ báº±ng Chi phÃ­ & Thu hoáº¡ch vÃ  thÃªm trang placeholder.

### Changed
- Gá»™p chá»©c nÄƒng MÃ¹a vá»¥, Chi phÃ­, Thu hoáº¡ch láº¡i thÃ nh má»™t má»¥c lá»›n Chi phÃ­ & Thu hoáº¡ch (Ä‘Æ°á»ng dáº«n /costs-harvests) trÃªn Sidebar Ä‘á»ƒ tá»‘i giáº£n thao tÃ¡c, sá»­ dá»¥ng icon Wallet.
- XÃ³a cÃ¡c Ä‘Æ°á»ng dáº«n rá»i ráº¡c cÅ© trÃªn Sidebar.

### Added
- Táº¡o trang UI placeholder CostsHarvestsPage.jsx cho chá»©c nÄƒng quáº£n lÃ½ chi phÃ­ vÃ  thu hoáº¡ch.

---


## [2026-06-15] - NÃ¢ng cáº¥p UI tháº» mÃ¹a vá»¥ trong section danh sÃ¡ch mÃ¹a vá»¥.

### Changed
- ThÃªm 3 nÃºt chá»©c nÄƒng (Xem chi tiáº¿t, Sá»­a, LÆ°u trá»¯) vÃ o tháº» mÃ¹a vá»¥ á»Ÿ trang danh sÃ¡ch chi tiáº¿t (hiá»‡n Ä‘ang gáº¯n alert placeholder).
- Bá»• sung logic tá»± Ä‘á»™ng tÃ­nh sá»‘ ngÃ y cá»§a khoáº£ng thá»i gian mÃ¹a vá»¥ dá»±a trÃªn ngÃ y báº¯t Ä‘áº§u vÃ  káº¿t thÃºc dá»± kiáº¿n.

---


## [2026-06-15] - ThÃªm section danh sÃ¡ch mÃ¹a vá»¥ vÃ o trang chi tiáº¿t khu canh tÃ¡c.

### Added
- Táº¡o component SeasonListSection dÆ°á»›i trang chi tiáº¿t Ä‘á»ƒ hiá»ƒn thá»‹ danh sÃ¡ch mÃ¹a vá»¥ tá»« API GET /api/cultivation-areas/:id/seasons.
- XÃ¢y dá»±ng layout responsive cho Card mÃ¹a vá»¥, bao gá»“m filter tÃ¬m kiáº¿m cÆ¡ báº£n, empty state.

---


## [2026-06-15] - ThÃªm API láº¥y danh sÃ¡ch mÃ¹a vá»¥ theo khu canh tÃ¡c.

### Added
- Endpoint GET /api/cultivation-areas/:cultivationAreaId/seasons vá»›i Ä‘áº§y Ä‘á»§ cÃ¡c tÃ­nh nÄƒng: phÃ¢n trang, sáº¯p xáº¿p, tÃ¬m kiáº¿m theo tÃªn/mÃ£, vÃ  lá»c theo tráº¡ng thÃ¡i/cÃ¢y trá»“ng, Ã¡p dá»¥ng nghiÃªm ngáº·t báº£o máº­t chá»§ sá»Ÿ há»¯u.

---


## [2026-06-15] - ThÃªm API táº¡o mÃ¹a vá»¥ cho khu canh tÃ¡c theo user Ä‘Äƒng nháº­p.

### Added
- Endpoint POST /api/cultivation-areas/:cultivationAreaId/seasons cho phÃ©p táº¡o mÃ¹a vá»¥. ÄÃ£ thÃªm Ä‘áº§y Ä‘á»§ validation thá»i gian, tráº¡ng thÃ¡i vÃ  báº£o máº­t quyá»n sá»Ÿ há»¯u khu canh tÃ¡c.

---


## [2026-06-15] - Táº¡o model Season Ä‘á»ƒ chuáº©n bá»‹ quáº£n lÃ½ mÃ¹a vá»¥ theo khu canh tÃ¡c.

### Added
- Táº¡o Mongoose model Season trong file ackend/src/models/Season.js vá»›i Ä‘áº§y Ä‘á»§ schema, validation logic vÃ  index nháº±m quáº£n lÃ½ cÃ¡c chiáº¿n dá»‹ch canh tÃ¡c.

---


## [2026-06-15] - Fix nÃºt sá»­a trÃªn card khu canh tÃ¡c vÃ  thÃªm xÃ³a má»m khu canh tÃ¡c.

### Added
- API PATCH /api/cultivation-areas/:id/archive cho phÃ©p xÃ³a má»m khu canh tÃ¡c (chuyá»ƒn status thÃ nh archived).

### Fixed
- NÃºt Sá»­a vÃ  XÃ³a trÃªn card á»Ÿ trang danh sÃ¡ch khu canh tÃ¡c Ä‘Ã£ Ä‘Æ°á»£c gáº¯n sá»± kiá»‡n chÃ­nh xÃ¡c, khÃ´ng bá»‹ Ä‘á»¥ng Ä‘á»™ (click nháº§m vÃ o component cha) do Ä‘Ã£ thÃªm e.stopPropagation().
- Cáº­p nháº­t luá»“ng xÃ³a má»m: CÃ³ há»™p thoáº¡i confirm an toÃ n, náº¿u thÃ nh cÃ´ng sáº½ loáº¡i bá» item khá»i danh sÃ¡ch hiá»ƒn thá»‹.

---


## [2026-06-15] - Fix Ä‘iá»u hÆ°á»›ng vÃ  submit chá»‰nh sá»­a khu canh tÃ¡c.

### Fixed
- Cáº­p nháº­t nÃºt Chá»‰nh sá»­a á»Ÿ trang chi tiáº¿t Æ°u tiÃªn sá»­ dá»¥ng rea._id || area.id Ä‘á»ƒ navigate chÃ­nh xÃ¡c sang mÃ n hÃ¬nh chá»‰nh sá»­a.
- Kiá»ƒm tra láº¡i toÃ n bá»™ component vÃ  route, xÃ¡c nháº­n luá»“ng submit hoáº¡t Ä‘á»™ng trÆ¡n tru sau khi fix lá»—i validation.

---


## [2026-06-15] - Fix trang chá»‰nh sá»­a khu canh tÃ¡c gá»­i request PUT khi lÆ°u.

### Fixed
- Cáº­p nháº­t hÃ m alidate trong CultivationAreaEditPage.jsx Ä‘á»ƒ Ã©p kiá»ƒu String trÆ°á»›c khi gá»i .trim(), ngÄƒn cháº·n lá»—i runtime Javascript vÄƒng ngáº§m (khiáº¿n request API khÃ´ng Ä‘Æ°á»£c gá»­i Ä‘i).
- Bá»c luá»“ng parse tá»a Ä‘á»™ coordinates vÃ o khá»‘i 	ry...catch an toÃ n.
- Äáº£m báº£o request gá»­i báº±ng form-data thÃ nh cÃ´ng.

---


## [2026-06-15] - Fix luá»“ng chá»‰nh sá»­a khu canh tÃ¡c tá»« frontend Ä‘áº¿n API cáº­p nháº­t.

### Fixed
- Frontend: Sá»­a lá»—i cáº¥u hÃ¬nh Content-Type: multipart/form-data thá»§ cÃ´ng cho Axios khiáº¿n boundary cá»§a form bá»‹ máº¥t, dáº«n Ä‘áº¿n backend nháº­n dá»¯ liá»‡u bá»‹ rá»—ng khi gá»i API Create/Update.
- Bá» qua override headers trÃªn request PUT vÃ  POST liÃªn quan Ä‘áº¿n FormData trong CultivationAreaEditPage.jsx vÃ  CultivationAreaCreatePage.jsx.
- Frontend: ThÃªm cÆ¡ cháº¿ kiá»ƒm tra safety render cho ormData trÆ°á»›c khi hiá»ƒn thá»‹ form.

---


## [2026-06-15] - ThÃªm trang chá»‰nh sá»­a khu canh tÃ¡c vÃ  ná»‘i API cáº­p nháº­t.

### Added
- Frontend: Táº¡o trang CultivationAreaEditPage.jsx táº¡i route /cultivation-areas/:id/edit.
- Frontend: Má»Ÿ khÃ³a nÃºt chá»‰nh sá»­a táº¡i trang chi tiáº¿t Ä‘á»ƒ Ä‘iá»u hÆ°á»›ng Ä‘áº¿n trang chá»‰nh sá»­a.
- Káº¿t ná»‘i form táº¡o khu canh tÃ¡c cÅ© (CultivationAreaForm) Ä‘á»ƒ Ä‘á»• dá»¯ liá»‡u sá»­a tá»« API GET.
- Cáº­p nháº­t hÃ m xá»­ lÃ½ submit Ä‘á»ƒ ná»‘i dá»¯ liá»‡u (gá»“m cáº£ upload thay áº£nh) vÃ o API PUT /api/cultivation-areas/:id.

---


## [2026-06-15] - ThÃªm API cáº­p nháº­t khu canh tÃ¡c vá»›i há»— trá»£ thay áº£nh Cloudinary.

### Added
- Backend: ThÃªm updateCultivationArea controller.
- Backend: ThÃªm route PUT /api/cultivation-areas/:id cÃ³ auth vÃ  upload middleware.
- Upload áº£nh má»›i, lÆ°u metadata, tá»± Ä‘á»™ng xÃ³a áº£nh cÅ© trÃªn Cloudinary.
- Rollback xÃ³a áº£nh má»›i náº¿u lá»—i DB.

---


## [2026-06-15] - ThÃªm trang chi tiáº¿t khu canh tÃ¡c láº¥y dá»¯ liá»‡u tá»« API.

### Added
- Frontend: Táº¡o trang CultivationAreaDetailPage.jsx táº¡i route /cultivation-areas/:id.
- Frontend: Gá»i API GET /api/cultivation-areas/:id Ä‘á»ƒ láº¥y vÃ  hiá»ƒn thá»‹ chi tiáº¿t thÃ´ng tin mÃ¹a vá»¥.
- Frontend: ThÃªm cÃ¡c tráº¡ng thÃ¡i loading, lá»—i (401, 404, server error).
- Cáº­p nháº­t App.jsx vÃ  CultivationAreaListPage.jsx Ä‘á»ƒ Ä‘iá»u hÆ°á»›ng khi nháº¥n vÃ o tháº» khu canh tÃ¡c.

---


## [2026-06-14] - ThÃªm API xem chi tiáº¿t khu canh tÃ¡c theo user Ä‘Äƒng nháº­p.

### Added
- ThÃªm `getCultivationAreaById` xá»­ lÃ½ `GET /api/cultivation-areas/:id`.
- Báº£o máº­t: YÃªu cáº§u token, báº¯t buá»™c khu canh tÃ¡c pháº£i thuá»™c quyá»n sá»Ÿ há»¯u cá»§a user (`user: req.user._id`). Náº¿u khÃ´ng thuá»™c hoáº·c khÃ´ng tá»“n táº¡i sáº½ áº©n vÃ  tráº£ lá»—i 404.
- Kiá»ƒm tra há»£p lá»‡ MongoDB ObjectId cho param `:id`, tráº£ vá» 400 náº¿u sai Ä‘á»‹nh dáº¡ng.

---

## [2026-06-14] - Ná»‘i trang danh sÃ¡ch khu canh tÃ¡c vá»›i API backend.

### Changed
- Cáº­p nháº­t `frontend/src/pages/CultivationAreaListPage.jsx` sá»­ dá»¥ng hook `useEffect` vÃ  `apiClient` Ä‘á»ƒ fetch dá»¯ liá»‡u thay vÃ¬ dÃ¹ng `MOCK_AREAS`.
- Hiá»ƒn thá»‹ Ä‘Ãºng cÃ¡c tráº¡ng thÃ¡i "Loading", bÃ¡o lá»—i (bao gá»“m lá»—i 401 Session vÃ  lá»—i Network), vÃ  mÃ n hÃ¬nh Empty State thÃ¢n thiá»‡n náº¿u chÆ°a cÃ³ khu canh tÃ¡c.
- Tá»± Ä‘á»™ng fallback áº£nh náº¿u khÃ´ng cÃ³ áº£nh táº£i lÃªn qua Cloudinary.
- Cáº­p nháº­t `CultivationAreaCard.jsx` hiá»ƒn thá»‹ Ä‘Ãºng tiáº¿ng Viá»‡t cho CÃ¢y trá»“ng, Giai Ä‘oáº¡n hiá»‡n táº¡i, Tài liệu này giúp dự án dễ theo dõi, dễ review và dễ trình bày trong quá trình bảo vệ đồ án tốt nghiệp.

## [2026-07-06] - Sửa lỗi Cast to ObjectId trong Chẩn đoán AI

### Fixed
- Chỉnh sửa dropdown chọn khu canh tác trong trang Chẩn đoán AI gửi ObjectId hợp lệ thay vì tên khu.
- Thêm validation ObjectId trong `aiDiagnosisController` để tránh lỗi CastError khi lưu database.

## [2026-07-06] - Gia cố ổn định module Chẩn đoán AI

### Fixed
- Bổ sung validation khu canh tác, xử lý lỗi Gemini/Cloudinary và fallback thân thiện khi dịch vụ AI không khả dụng, tránh hiển thị raw error ra giao diện.

## [2026-07-07] - Thiết kế lại toàn diện Báo cáo Xuất bản PDF và Excel theo chuẩn Doanh nghiệp

### Added
- Thêm module `reportNormalizer.js` để đồng bộ và chuẩn hóa dữ liệu báo cáo (chỉ số tài chính, ROI, Margin, đánh giá/khuyến nghị tự động, phân loại cây trồng, giai đoạn mùa vụ).
- Xuất Excel đa sheet chuyên nghiệp với `exceljs`:
  - `01_Tong_quan`: Dashboard chỉ số tài chính, KPI sản xuất, nhận xét điều hành tự động, bảng cơ cấu chi phí.
  - `02_Khu_canh_tac`: Bảng danh sách các khu canh tác, quy đổi diện tích m², giai đoạn mùa vụ và trạng thái.
  - `03_Chi_phi`: Danh sách chi tiết các khoản chi, định dạng tiền tệ VNĐ, công thức tính tổng `=SUM(...)`.
  - `04_Thu_hoach`: Chi tiết các đợt thu hoạch, sản lượng, đơn giá, doanh thu, công thức tính tổng doanh thu `=SUM(...)`.
  - Hỗ trợ freeze header row, auto-filter, auto-fit độ rộng cột, zebra-striping và màu sắc nhận diện thương hiệu Nông Trợ AI.

### Changed
- Thiết kế lại toàn bộ template PDF `ReportPrintTemplate.jsx`:
  - Header thương hiệu Nông Trợ AI, mã báo cáo, thông tin người xuất và kỳ báo cáo.
  - Khối KPI tổng quan điều hành (Doanh thu, Chi phí, Lợi nhuận ròng, Tỷ suất lợi nhuận, ROI, Sản lượng).
  - Khối nhận xét tự động & khuyến nghị vận hành dựa trên kết quả mùa vụ.
  - Bảng danh mục khu canh tác, bảng cơ cấu chi phí & chi tiết khoản chi, bảng chi tiết các đợt thu hoạch.
  - Khối chữ ký xác nhận của Người lập và Người kiểm tra / Quản lý HTX.
  - Áp dụng 100% inline CSS tương thích hoàn hảo với `html2canvas`, giải quyết triệt để lỗi màu `oklch` và lỗi trắng trang.
- Nâng cấp `ReportsPage.jsx` tự động truy vấn danh sách giao dịch chi tiết đầy đủ khi xuất báo cáo kèm trạng thái loading spinner.

---

## [2026-06-14] - Sá»­a lá»—i hiá»ƒn thá»‹ tiáº¿ng Viá»‡t trÃªn component TÃ³m táº¯t thÃ´ng tin khu canh tÃ¡c.

### Fixed
- Cáº­p nháº­t `frontend/src/components/cultivation/CultivationFormSummary.jsx` sá»­ dá»¥ng logic lookup `getOptionLabel` Ä‘á»ƒ hiá»ƒn thá»‹ nhÃ£n tiáº¿ng Viá»‡t Ä‘Ãºng chuáº©n tá»« mÃ£ value (vÃ­ dá»¥ `durian` -> Sáº§u riÃªng) thay vÃ¬ bÃ¡o `ChÆ°a chá»n`.

---

## [2026-06-14] - Ná»‘i form táº¡o khu canh tÃ¡c vá»›i API backend.

### Changed
- Cáº­p nháº­t frontend options (`cropType`, `currentStage`, `waterSource`, `farmingMethod`) khá»›p chuáº©n vá»›i cáº¥u trÃºc backend enum trong file `CultivationAreaForm.jsx`.
- Ná»‘i API thá»±c trong trang `CultivationAreaCreatePage.jsx`: gá»­i file qua `FormData` kÃ¨m thÃ´ng tin khu canh tÃ¡c tá»›i POST `/api/cultivation-areas`.
- Hiá»ƒn thá»‹ pháº£n há»“i loading state (disable nÃºt) vÃ  xá»­ lÃ½ hiá»ƒn thá»‹ lá»—i tá»« API chi tiáº¿t.

---

## [2026-06-14] - ThÃªm API táº¡o má»›i khu canh tÃ¡c vá»›i há»— trá»£ upload áº£nh Cloudinary.

### Added
- ThÃªm controller `backend/src/controllers/cultivationArea.controller.js` vá»›i chá»©c nÄƒng táº¡o khu canh tÃ¡c.
- ThÃªm route `POST /api/cultivation-areas` vÃ o `backend/src/routes/cultivationArea.routes.js` vÃ  mount vÃ o `app.js`.
- Endpoint há»— trá»£ nháº­n data `application/json` hoáº·c `multipart/form-data`.
- Upload áº£nh qua Cloudinary náº¿u cÃ³ file Ä‘Ã­nh kÃ¨m, há»— trá»£ xÃ³a áº£nh táº¡m náº¿u database lÆ°u lá»—i.
- Ä áº£m báº£o tÃ­nh báº£o máº­t (láº¥y User tá»« token JWT, Ã©p cá»©ng `status: active`, loáº¡i bá»  quyá» n thay Ä‘á»•i cÃ¡c field Ä‘áº·c biá»‡t).

---

## [2026-06-14] - Cáº¥u hÃ¬nh Cloudinary vÃ  Multer middleware Ä‘á»ƒ chuáº©n bá»‹ upload áº£nh khu canh tÃ¡c.

### Added
- CÃ i Ä‘áº·t `cloudinary` vÃ  `multer`.
- ThÃªm cáº¥u trÃºc config cho Cloudinary `backend/src/config/cloudinary.js`.
- ThÃªm upload middleware giá»›i háº¡n áº£nh 5MB, format JPG/PNG/WEBP táº¡i `backend/src/middlewares/uploadMiddleware.js`.
- ThÃªm Cloudinary service táº¡i `backend/src/services/cloudinaryService.js` Ä‘á»ƒ upload stream tá»« buffer vÃ  delete áº£nh.

---

## [2026-06-14] - Táº¡o Mongoose model CultivationArea cho module Khu canh tÃ¡c.

### Added
- Táº¡o model `CultivationArea` táº¡i `backend/src/models/CultivationArea.js` vá»›i Ä‘áº§y Ä‘á»§ cáº¥u trÃºc dá»¯ liá»‡u theo spec, schema methods vÃ  middlewares.

---

## [2026-06-14] - Thiáº¿t káº¿ dá»¯ liá»‡u vÃ  API contract production-ready cho module Khu canh tÃ¡c.

### Changed
- Cáº­p nháº­t schema `cultivation_areas` trong `docs/DATABASE.md`: thÃªm `user` (ref User), chuáº©n hÃ³a diá»‡n tÃ­ch `areaSizeM2`, `image` object Ä‘á»ƒ lÆ°u metadata tá»« Cloudinary, `archivedAt`, `version`, vÃ  cÃ¡c index cáº§n thiáº¿t.
- Cáº­p nháº­t contract API Khu canh tÃ¡c trong `docs/API_SPEC.md`: rÃ ng buá»™c báº¯t buá»™c login, láº¥y `userId` tá»« token, kiá»ƒm tra quyá»n sá»Ÿ há»¯u (chá»‰ xem/sá»­a/xÃ³a dá»¯ liá»‡u cá»§a mÃ¬nh), há»— trá»£ `multipart/form-data` cho upload áº£nh, vÃ  dÃ¹ng soft-delete cho thao tÃ¡c DELETE.

---

## [2026-06-14] - Khá»Ÿi táº¡o tÃ i liá»‡u ná»n cho Ä‘á»“ Ã¡n

### Added

* ThÃªm tÃ i liá»‡u yÃªu cáº§u sáº£n pháº©m `docs/PRD.md`.
* ThÃªm tÃ i liá»‡u kiáº¿n trÃºc há»‡ thá»‘ng `docs/ARCHITECTURE.md`.
* ThÃªm tÃ i liá»‡u thiáº¿t káº¿ cÆ¡ sá»Ÿ dá»¯ liá»‡u `docs/DATABASE.md`.
* ThÃªm tÃ i liá»‡u Ä‘áº·c táº£ API `docs/API_SPEC.md`.
* ThÃªm tÃ i liá»‡u Ä‘á»‹nh hÆ°á»›ng giao diá»‡n `docs/UI_DESIGN.md`.
* ThÃªm tÃ i liá»‡u ghi lá»‹ch sá»­ thay Ä‘á»•i `docs/CHANGELOG.md`.

### Notes

* ÄÃ¢y lÃ  bá»™ tÃ i liá»‡u ná»n trÆ°á»›c khi báº¯t Ä‘áº§u code frontend vÃ  backend.
* CÃ¡c tÃ i liá»‡u nÃ y giÃºp Antigravity vÃ  ngÆ°á»i phÃ¡t triá»ƒn giá»¯ Ä‘Ãºng pháº¡m vi Ä‘á» tÃ i.
* Pháº¡m vi há»‡ thá»‘ng táº­p trung vÃ o quáº£n lÃ½ canh tÃ¡c Ä‘a cÃ¢y trá»“ng, khÃ´ng má»Ÿ rá»™ng sang marketplace, thanh toÃ¡n, giao hÃ ng hoáº·c máº¡ng xÃ£ há»™i.

---

## [2026-06-14] - Khá»Ÿi táº¡o rules vÃ  skills cho AI coding agent

### Added

* ThÃªm workspace rules cho dá»± Ã¡n táº¡i `.agents/rules/GEMINI.md`.
* ThÃªm skill viáº¿t tÃ i liá»‡u táº¡i `.agents/skills/write-docs/SKILL.md`.
* ThÃªm skill láº­p káº¿ hoáº¡ch feature táº¡i `.agents/skills/plan-feature/SKILL.md`.
* ThÃªm skill triá»ƒn khai feature táº¡i `.agents/skills/build-feature/SKILL.md`.
* ThÃªm skill thiáº¿t káº¿ API táº¡i `.agents/skills/api-design/SKILL.md`.
* ThÃªm skill Ä‘á»‹nh hÆ°á»›ng frontend UI táº¡i `.agents/skills/frontend-ui/SKILL.md`.
* ThÃªm skill review code táº¡i `.agents/skills/code-review/SKILL.md`.

### Notes

* CÃ¡c rules vÃ  skills giÃºp AI coding agent lÃ m viá»‡c cÃ³ kiá»ƒm soÃ¡t.
* Má»¥c tiÃªu lÃ  trÃ¡nh viá»‡c AI tá»± thÃªm chá»©c nÄƒng ngoÃ i pháº¡m vi Ä‘á»“ Ã¡n.
* Má»—i feature sau nÃ y cáº§n Ä‘Æ°á»£c láº­p káº¿ hoáº¡ch, triá»ƒn khai, review vÃ  commit rÃµ rÃ ng.

---

## [2026-06-14] - Khá»Ÿi táº¡o backend Express

### Added
- Khá»Ÿi táº¡o thÆ° má»¥c `backend/` vá»›i Node.js vÃ  ES Modules.
- CÃ i Ä‘áº·t package cÆ¡ báº£n: express, mongoose, dotenv, cors, morgan, nodemon.
- Tá»• chá»©c cáº¥u trÃºc thÆ° má»¥c backend: config, middleware, routes, utils.
- ThÃªm API `GET /api/health` tuÃ¢n thá»§ format Ä‘á»‹nh sáºµn.
- ThÃªm cÆ¡ cháº¿ cho phÃ©p backend cháº¡y cáº£nh bÃ¡o thay vÃ¬ crash náº¿u thiáº¿u `MONGODB_URI`.

---

## [2026-06-14] - Redesign giao diá»‡n Khu canh tÃ¡c

### Changed
- Thiáº¿t káº¿ láº¡i toÃ n bá»™ trang `/cultivation-areas` theo phong cÃ¡ch hiá»‡n Ä‘áº¡i, Ä‘á»“ng bá»™ vá»›i trang Tá»•ng quan.
- Táº¡o `CultivationHero.jsx`: hero section dÃ¹ng áº£nh local `cultivation-hero-bg.png`, overlay gradient, 4 stat cards dáº¡ng kÃ­nh má».
- Táº¡o `CultivationFilterBar.jsx`: thanh lá»c cÃ³ search, 3 dropdown filter, toggle view grid/list, nÃºt báº£n Ä‘á»“.
- Thiáº¿t káº¿ láº¡i `CultivationAreaCard.jsx`: thumbnail áº£nh local tá»«ng loáº¡i cÃ¢y, hover zoom, badge tráº¡ng thÃ¡i, 3 nÃºt action.
- Táº¡o `CultivationPagination.jsx`: phÃ¢n trang, chá»n sá»‘ dÃ²ng / trang.
- Viáº¿t láº¡i `CultivationAreaListPage.jsx`: tÃ­ch há»£p táº¥t cáº£ component, filter client-side, empty state.

---

## [2026-06-14] - ThÃªm giao diá»‡n form táº¡o khu canh tÃ¡c

### Added
- Frontend: Táº¡o trang `CultivationAreaCreatePage.jsx` táº¡i route `/cultivation-areas/create`.
- Frontend: Táº¡o component `CultivationAreaForm.jsx` vá»›i 2 card (ThÃ´ng tin cÆ¡ báº£n, ThÃ´ng tin bá»• sung).
- Frontend: Táº¡o component `CultivationImageUpload.jsx` há»— trá»£ preview áº£nh local báº±ng `URL.createObjectURL`.
- Frontend: Táº¡o component `CultivationFormSummary.jsx` hiá»ƒn thá»‹ tÃ³m táº¯t thÃ´ng tin realtime tá»« form state.
- Frontend: Layout 2 cá»™t (form trÃ¡i ~65%, panel pháº£i ~35%), responsive mobile 1 cá»™t.
- Frontend: Validation JS thuáº§n (khÃ´ng thÃªm thÆ° viá»‡n), hiá»ƒn thá»‹ lá»—i dÆ°á»›i tá»«ng field báº¯t buá»™c.
- Frontend: Mock submit `console.log` dá»¯ liá»‡u, alert thÃ´ng bÃ¡o há»£p lá»‡. ChÆ°a gá»i API.
- Frontend: Form state Ä‘Ã£ thiáº¿t káº¿ cáº¥u trÃºc sáºµn sÃ ng ná»‘i backend CRUD.

### Changed
- Cáº­p nháº­t `CultivationHero.jsx`: nÃºt "ThÃªm khu canh tÃ¡c má»›i" dÃ¹ng `useNavigate` thay vÃ¬ prop callback.
- Cáº­p nháº­t `CultivationAreaListPage.jsx`: nÃºt "ThÃªm khu canh tÃ¡c má»›i" vÃ  empty state Ä‘iá»u hÆ°á»›ng sang `/cultivation-areas/create`.
- Cáº­p nháº­t `Sidebar.jsx`: active state dÃ¹ng `startsWith` Ä‘á»ƒ highlight Ä‘Ãºng khi á»Ÿ sub-route nhÆ° `/cultivation-areas/create`.
- Cáº­p nháº­t `App.jsx`: thÃªm route `/cultivation-areas/create` trong ProtectedRoute + MainLayout.

### Notes
- ChÆ°a gá»i API backend. Táº¥t cáº£ dá»¯ liá»‡u lÃ  mock/local.
- Form state structure: `{ name, cropType, areaSize, areaUnit, plantCount, location, coordinates, currentStage, startDate, expectedHarvestDate, waterSource, farmingMethod, note, imageFile }`.
- Sáºµn sÃ ng Ä‘á»ƒ ná»‘i Axios khi backend CRUD khu canh tÃ¡c hoÃ n thiá»‡n.

---


## [2026-06-14] - Cáº£i thiá»‡n giao diá»‡n Tá»•ng quan vÃ  Khu canh tÃ¡c

### Changed
- Äá»•i tÃªn khÃ¡i niá»‡m vÃ  trang Dashboard thÃ nh Tá»•ng quan (`OverviewPage.jsx`). Cáº­p nháº­t URL `/overview`.
- Thiáº¿t káº¿ láº¡i layout trang Tá»•ng quan: thÃªm tháº» Hero cÃ³ áº£nh minh há»a nÃ´ng nghiá»‡p (`farm-overview.svg`), thay Ä‘á»•i cÃ¡ch hiá»ƒn thá»‹ widget thá»‘ng kÃª vÃ  cáº£nh bÃ¡o.
- Thiáº¿t káº¿ láº¡i trang Khu canh tÃ¡c (`CultivationAreaListPage.jsx`): thÃªm banner phÃ­a trÃªn, thÃªm dáº£i sá»‘ liá»‡u tÃ³m táº¯t nhanh.
- NÃ¢ng cáº¥p `CultivationAreaCard.jsx`: card cÃ³ header dÃ¹ng minh há»a Ä‘á»“ há»a, cÃ¡c nÃºt thao tÃ¡c rÃµ rÃ ng báº±ng text thay vÃ¬ chá»‰ icon.
- Tá»‘i Æ°u hÃ³a UI Sidebar (mÃ u ná»n nháº¡t, active state má»m máº¡i hÆ¡n) vÃ  Topbar (thÃªm thanh search giáº£ láº­p, hiá»ƒn thá»‹ rÃµ vai trÃ² user, nÃºt Ä‘Äƒng xuáº¥t ná»•i báº­t).

---

## [2026-06-14] - ThÃªm giao diá»‡n danh sÃ¡ch khu canh tÃ¡c

### Added
- Frontend: Táº¡o trang `CultivationAreaListPage.jsx` hiá»ƒn thá»‹ danh sÃ¡ch khu canh tÃ¡c (dáº¡ng mock data).
- Frontend: Táº¡o component `CultivationAreaCard.jsx` hiá»ƒn thá»‹ thÃ´ng tin tá»«ng khu vá»±c canh tÃ¡c (diá»‡n tÃ­ch, giai Ä‘oáº¡n, tráº¡ng thÃ¡i, nháº­t kÃ½).
- ThÃªm chá»©c nÄƒng lá»c danh sÃ¡ch theo Loáº¡i cÃ¢y trá»“ng vÃ  TÃ¬m kiáº¿m theo tÃªn (frontend-only).
- Cáº­p nháº­t React Router Ä‘á»ƒ há»— trá»£ path `/cultivation-areas`.
- Cáº­p nháº­t `Sidebar.jsx` trá» menu "Khu canh tÃ¡c" tá»›i Ä‘Ãºng trang tÆ°Æ¡ng á»©ng.

---

## [2026-06-14] - ThÃªm Auth state, ProtectedRoute vÃ  Logout

### Added
- Backend: ThÃªm `authMiddleware.js` há»— trá»£ xÃ¡c thá»±c JWT qua Bearer token.
- Backend: ThÃªm API `GET /api/auth/me` Ä‘á»ƒ láº¥y thÃ´ng tin user hiá»‡n táº¡i.
- Frontend: Cáº¥u hÃ¬nh `apiClient.js` tá»± Ä‘á»™ng gáº¯n `Authorization` header vÃ  xá»­ lÃ½ lá»—i 401 (Ä‘Ã¡ vá» login).
- Frontend: Táº¡o `authStorage.js` vÃ  `AuthContext.jsx` Ä‘á»ƒ quáº£n lÃ½ global state ngÆ°á»i dÃ¹ng.
- Frontend: Bá»c `/dashboard` báº±ng `ProtectedRoute.jsx` (chÆ°a Ä‘Äƒng nháº­p sáº½ bá»‹ Ä‘áº©y vá» `/login`).
- Frontend: Cáº­p nháº­t `LoginPage.jsx` Ä‘iá»u hÆ°á»›ng tá»›i `/dashboard` sau khi Ä‘Äƒng nháº­p thÃ nh cÃ´ng.
- Frontend: Cáº­p nháº­t `Topbar.jsx` hiá»ƒn thá»‹ Ä‘Ãºng user tháº­t vÃ  thÃªm chá»©c nÄƒng ÄÄƒng xuáº¥t.

---

## [2026-06-14] - ThÃªm giao diá»‡n MainLayout vÃ  Dashboard mock

### Added
- Frontend: Táº¡o layout chÃ­nh `MainLayout.jsx` dÃ¹ng sau khi Ä‘Äƒng nháº­p.
- ThÃªm component `Sidebar.jsx` vá»›i cÃ¡c menu quáº£n lÃ½ canh tÃ¡c.
- ThÃªm component `Topbar.jsx` hiá»ƒn thá»‹ tÃªn ngÆ°á»i dÃ¹ng vÃ  avatar giáº£ láº­p.
- ThÃªm trang `DashboardPage.jsx` vá»›i dá»¯ liá»‡u tÄ©nh (mock data) hiá»ƒn thá»‹ tá»•ng quan canh tÃ¡c, thá»‘ng kÃª chi phÃ­, vÃ  cáº£nh bÃ¡o.
- Cáº­p nháº­t React Router Ä‘á»ƒ há»— trá»£ path `/dashboard` bÃªn trong `MainLayout`.

---

## [2026-06-14] - ThÃªm chá»©c nÄƒng Ä‘Äƒng nháº­p tÃ i khoáº£n

### Added
- Cáº­p nháº­t `authController.js` á»Ÿ backend Ä‘á»ƒ thÃªm hÃ m `loginUser`.
- ThÃªm logic kiá»ƒm tra tÃ i khoáº£n, so sÃ¡nh máº­t kháº©u, cáº¥p JWT token.
- Táº¡o API `POST /api/auth/login`.
- Frontend: Cáº­p nháº­t `authService.js` thÃªm hÃ m `login`.
- Táº¡o trang `LoginPage.jsx` vá»›i giao diá»‡n mÃ u xanh emerald, liÃªn káº¿t sang trang Ä‘Äƒng kÃ½.
- Cáº­p nháº­t route trÃªn React Router Ä‘á»ƒ há»— trá»£ path `/login`.
- ÄÄƒng nháº­p thÃ nh cÃ´ng sáº½ lÆ°u token vÃ  thÃ´ng tin user vÃ o `localStorage`.

---

## [2026-06-14] - ThÃªm chá»©c nÄƒng Ä‘Äƒng kÃ½ tÃ i khoáº£n

### Added
- CÃ i Ä‘áº·t `bcryptjs` vÃ  `jsonwebtoken` á»Ÿ backend.
- Táº¡o model `User.js` trong database vá»›i pre-save hook dÃ¹ng bcrypt Ä‘á»ƒ hash password.
- Táº¡o helper `generateToken.js` Ä‘á»ƒ táº¡o JWT.
- Táº¡o API `POST /api/auth/register` vá»›i logic validate email, fullName, máº­t kháº©u (tá»‘i thiá»ƒu 6 kÃ½ tá»±).
- Frontend: ThÃªm trang `RegisterPage.jsx` vÃ  `authService.js` Ä‘á»ƒ gá»­i yÃªu cáº§u Ä‘Äƒng kÃ½.
- Cáº­p nháº­t route trÃªn React Router Ä‘á»ƒ há»— trá»£ path `/register`.

---

## [2026-06-14] - Khá»Ÿi táº¡o frontend React Vite

### Added
- Khá»Ÿi táº¡o thÆ° má»¥c `frontend/` vá»›i React vÃ  Vite.
- CÃ i Ä‘áº·t Tailwind CSS v4 báº±ng Vite plugin (`@tailwindcss/vite`).
- CÃ i Ä‘áº·t cÃ¡c thÆ° viá»‡n cáº§n thiáº¿t: `axios`, `react-router-dom`, `lucide-react`.
- Táº¡o cáº¥u trÃºc thÆ° má»¥c tá»‘i thiá»ƒu: pages, services.
- Viáº¿t trang `HealthCheckPage.jsx` hiá»ƒn thá»‹ káº¿t ná»‘i backend.
- Táº¡o `apiClient.js` vÃ  `healthService.js`.
- Cáº¥u hÃ¬nh file `.env.example` vá»›i `VITE_API_BASE_URL`.

---

## 5. Máº«u changelog cho cÃ¡c bÆ°á»›c sau

### Khi thÃªm module backend

```md
## [YYYY-MM-DD] - ThÃªm backend cho module quáº£n lÃ½ khu canh tÃ¡c

### Added
- ThÃªm model `CultivationArea`.
- ThÃªm controller xá»­ lÃ½ CRUD khu canh tÃ¡c.
- ThÃªm routes `/api/cultivation-areas`.
- ThÃªm validate dá»¯ liá»‡u khu canh tÃ¡c.
- Cáº­p nháº­t `docs/API_SPEC.md`.
- Cáº­p nháº­t `docs/DATABASE.md`.

### Security
- ThÃªm kiá»ƒm tra JWT cho API khu canh tÃ¡c.
- ThÃªm kiá»ƒm tra quyá»n sá»Ÿ há»¯u dá»¯ liá»‡u trÆ°á»›c khi sá»­a hoáº·c xÃ³a.

### Notes
- Farmer chá»‰ Ä‘Æ°á»£c quáº£n lÃ½ khu canh tÃ¡c cá»§a chÃ­nh mÃ¬nh.
```

---

### Khi thÃªm mÃ n hÃ¬nh frontend

```md
## [YYYY-MM-DD] - ThÃªm giao diá»‡n quáº£n lÃ½ khu canh tÃ¡c

### Added
- ThÃªm trang danh sÃ¡ch khu canh tÃ¡c.
- ThÃªm form táº¡o vÃ  cáº­p nháº­t khu canh tÃ¡c.
- ThÃªm tráº¡ng thÃ¡i loading, empty, error vÃ  success.
- ThÃªm káº¿t ná»‘i API khu canh tÃ¡c.

### Notes
- Giao diá»‡n sá»­ dá»¥ng tiáº¿ng Viá»‡t cho ngÆ°á»i dÃ¹ng cuá»‘i.
- CÃ¡c field ká»¹ thuáº­t nhÆ° `ownerId` khÃ´ng hiá»ƒn thá»‹ trá»±c tiáº¿p trÃªn UI.
```

---

### Khi sá»­a lá»—i

```md
## [YYYY-MM-DD] - Sá»­a lá»—i validate chi phÃ­ mÃ¹a vá»¥

### Fixed
- Sá»­a lá»—i cho phÃ©p nháº­p chi phÃ­ Ã¢m.
- ThÃªm thÃ´ng bÃ¡o lá»—i khi sá»‘ tiá»n khÃ´ng há»£p lá»‡.

### Notes
- Chi phÃ­ pháº£i lÃ  sá»‘ khÃ´ng Ã¢m.
- Lá»£i nhuáº­n váº«n cÃ³ thá»ƒ Ã¢m Ä‘á»ƒ thá»ƒ hiá»‡n mÃ¹a vá»¥ bá»‹ lá»—.
```

---

### Khi cáº­p nháº­t tÃ i liá»‡u

```md
## [YYYY-MM-DD] - Cáº­p nháº­t tÃ i liá»‡u API

### Changed
- Bá»• sung endpoint má»›i trong `docs/API_SPEC.md`.
- Cáº­p nháº­t request body vÃ  response máº«u.
- Bá»• sung error cases cho API.

### Notes
- Frontend vÃ  backend cáº§n tuÃ¢n thá»§ API spec má»›i.
```

---

## 6. Quy táº¯c cáº­p nháº­t changelog

Khi phÃ¡t triá»ƒn dá»± Ã¡n, cáº§n cáº­p nháº­t changelog trong cÃ¡c trÆ°á»ng há»£p:

* ThÃªm module má»›i.
* Sá»­a module Ä‘Ã£ cÃ³.
* ThÃªm hoáº·c Ä‘á»•i API.
* ThÃªm hoáº·c Ä‘á»•i database model.
* ThÃªm mÃ n hÃ¬nh frontend.
* Sá»­a lá»—i quan trá»ng.
* ThÃªm middleware báº£o máº­t.
* Thay Ä‘á»•i cáº¥u trÃºc thÆ° má»¥c.
* ThÃªm tÃ­ch há»£p bÃªn ngoÃ i nhÆ° Cloudinary, AI API, Weather API.
* Deploy frontend hoáº·c backend.

KhÃ´ng cáº§n cáº­p nháº­t changelog cho cÃ¡c thay Ä‘á»•i quÃ¡ nhá» nhÆ°:

* Sá»­a lá»—i chÃ­nh táº£ nhá» trong comment.
* Format code khÃ´ng áº£nh hÆ°á»Ÿng logic.
* Äá»•i khoáº£ng tráº¯ng khÃ´ng Ä‘Ã¡ng ká»ƒ.

---

## 7. Ghi chÃº

`CHANGELOG.md` nÃªn Ä‘Æ°á»£c cáº­p nháº­t thÆ°á»ng xuyÃªn Ä‘á»ƒ pháº£n Ã¡nh Ä‘Ãºng tiáº¿n Ä‘á»™ phÃ¡t triá»ƒn dá»± Ã¡n.

TÃ i liá»‡u nÃ y giÃºp dá»± Ã¡n dá»… theo dÃµi, dá»… review vÃ  dá»… trÃ¬nh bÃ y trong quÃ¡ trÃ¬nh báº£o vá»‡ Ä‘á»“ Ã¡n tá»‘t nghiá»‡p.

## [2026-07-06] - Sá»­a lá»—i Cast to ObjectId trong Cháº©n Ä‘oÃ¡n AI

### Fixed
- Chá»‰nh sá»­a dropdown chá»n khu canh tÃ¡c trong trang Cháº©n Ä‘oÃ¡n AI gá»­i ObjectId há»£p lá»‡ thay vÃ¬ tÃªn khu.
- ThÃªm validation ObjectId trong \iDiagnosisController\ Ä‘á»ƒ trÃ¡nh lá»—i CastError khi lÆ°u database.

## [2026-07-06] - Gia cố ổn định module Chẩn đoán AI

### Fixed
- Bổ sung validation khu canh tác, xử lý lỗi Gemini/Cloudinary và fallback thân thiện khi dịch vụ AI không khả dụng, tránh hiển thị raw error ra giao diện.


## [2026-08-04] - Cải thiện UX form Thêm/Chỉnh sửa khu canh tác

### Changed
- Ẩn ô nhập Vĩ độ / Kinh độ thủ công khỏi giao diện chính của form tạo/sửa khu canh tác.
- Tích hợp nút bấm "Dùng vị trí hiện tại" sử dụng Browser Geolocation API để tự động lấy tọa độ GPS cho khu vườn.
- Thêm mục Accordion/Collapsible "Tùy chọn nâng cao (Tọa độ tự động)" chỉ phục vụ xem/tinh chỉnh, hoàn toàn không bắt buộc.
- Cập nhật tóm tắt thông tin CultivationFormSummary hiển thị trực quan trạng thái định vị.
- Đảm bảo backend xử lý tọa độ linh hoạt, đồng bộ trường latitude/longitude và coordinates, cho phép tạo/sửa khu canh tác chỉ với địa chỉ văn bản thân thiện.

## [2026-08-04] - Tích hợp vị trí Khu Canh Tác vào Module Thời Tiết

### Added
- Thêm thanh trạng thái trực quan trên trang Thời tiết: hiển thị rõ ràng khu canh tác đang xem, loại cây trồng và tình trạng định vị (Đã có vị trí chính xác / Chưa có vị trí chính xác).
- Thêm cảnh báo thân thiện và nút chuyển hướng trực tiếp đến trang chỉnh sửa khu canh tác để cập nhật GPS nếu khu đó chưa có tọa độ.

### Changed
- Nâng cấp bộ chọn khu canh tác trên trang Thời tiết: hiển thị nhãn nhận diện `[Đã có GPS]`, tự động truyền `cultivationAreaId` về backend.
- Backend `weatherController.js` tự động ưu tiên lấy tọa độ chính xác của khu canh tác (`latitude`/`longitude` hoặc `coordinates`), đồng thời trả về cờ `hasPreciseCoordinates` và thông điệp cảnh báo dễ hiểu khi khu chỉ có địa chỉ văn bản.
- Loại bỏ hoàn toàn việc bắt buộc nông dân nhập thông số kỹ thuật vĩ độ / kinh độ trên toàn bộ trang Thời tiết.

## [2026-08-29] - Đồng bộ toàn diện hệ thống và chuẩn hóa theo báo cáo đồ án

### Added
- Thêm trường liên kết `season` (ObjectId tham chiếu `Season`) vào các model `Expense`, `Harvest`, `FarmingLog`.
- Bổ sung đầy đủ các endpoint CRUD và Archive cho Season: `GET /api/cultivation-areas/:cultivationAreaId/seasons/:id`, `PUT .../:id`, `PATCH .../:id/archive`, `DELETE .../:id`.
- Thêm dropdown chọn mùa vụ canh tác (Season) trong các modal/form `ExpenseFormModal`, `HarvestFormModal`, `FarmingLogForm` ở frontend khi khu canh tác có các mùa vụ đang hoạt động.
- Thêm endpoint alias `PATCH /api/ai-diagnosis/:id/archive` và `PATCH /api/diagnoses/:id/archive` để chuẩn hóa thao tác lưu trữ chẩn đoán AI.

### Changed
- Đồng bộ route chẩn đoán AI giữa frontend và backend: frontend gọi `/api/ai-diagnosis`, đồng thời backend mount chung router cho cả `/api/ai-diagnosis` và `/api/diagnoses` để đảm bảo áp dụng `aiLimiter` (10 request/giờ/user) và JWT auth nhất quán.
- Chuẩn hóa tính toán sản lượng thu hoạch tại `dashboardController.js` và `harvest.controller.js`: tự động quy đổi các đơn vị (tấn, tạ) về `kg` chuẩn để tránh sai lệch cộng dồn số lượng.
- Sửa logic cảnh báo khu canh tác tại `dashboardController.js`: thay vì query trường `status: 'warning'` không tồn tại, hệ thống kiểm tra các khu bị tạm ngưng (`paused`), các khu quá hạn thu hoạch dự kiến, và các khu có chẩn đoán sâu bệnh nặng/nguy kịch (`severity: high/critical`) trong 14 ngày gần nhất.
- Kích hoạt lại và hoàn thiện cơ chế lưu nháp ngoại tuyến (IndexedDB draft) trên các modal `ExpenseFormModal` và `HarvestFormModal`.
- Cập nhật tài liệu `docs/API_SPEC.md` và `docs/DATABASE_SCHEMA.md` phản ánh đúng mô hình và API thực tế.

## [2026-08-29] - Khắc phục sự cố màn hình trắng (#root rỗng) & Ổn định Mobile UI

### Added
- Bổ sung `ErrorBoundary` component tại tầng root (`frontend/src/components/common/ErrorBoundary.jsx`) để bẫy toàn bộ lỗi render bất ngờ, hiển thị giao diện báo lỗi thân thiện kèm nút "Tải lại trang" và "Xóa dữ liệu tạm & Đăng nhập lại".
- Bổ sung modal tạo/sửa mùa vụ `SeasonFormModal.jsx` và tích hợp đầy đủ vào `SeasonListSection.jsx`.
- Thêm cơ chế tự động unregister các service worker cũ trong môi trường development (`import.meta.env.DEV`) tại `main.jsx`.

### Fixed
- Sửa lỗi Temporal Dead Zone (TDZ) `ReferenceError: Cannot access 'form' before initialization` trong `ExpenseFormModal.jsx`.
- Gia cố an toàn `authStorage.js` với `try/catch` toàn diện khi đọc `localStorage`, tự động xóa auth data nếu JSON bị hỏng để chống sập ứng dụng.
- Gia cố an toàn phòng vệ cho `CostsHarvestsPage.jsx` khi truy cập danh sách chi phí, thu hoạch và khu canh tác rỗng/chưa tải xong.
- Sửa các cảnh báo React key trong `FarmingLogTable.jsx`, thêm fallback `value ?? ''` trong `CultivationAreaForm.jsx`, và cấu hình `minHeight` cho Recharts `ResponsiveContainer` trong `ReportsPage.jsx`.


## [2026-10-05] - Sửa C12: kiểm tra quan hệ mùa vụ

### Fixed
- Kiểm tra ID, quyền sở hữu, khu canh tác và archivedAt của mùa vụ khi tạo/cập nhật nhật ký, chi phí và thu hoạch; kiểm tra nhật ký trước khi upload ảnh.
- Giữ mùa vụ tùy chọn, giữ liên kết khi cập nhật không gửi trường mùa vụ và không cấm completed/cancelled.

### Notes
- Thêm kiểm tra controller bằng mock trong backend/tests/seasonRelations.test.cjs; không nạp cấu hình env, không kết nối database hoặc dịch vụ thật.

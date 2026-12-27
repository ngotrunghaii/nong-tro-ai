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
- `POST /api/auth/google`: Đăng nhập hoặc đăng ký bằng Google. Body `{ credential }` là ID token do Google Identity Services trả về; các trường khác bị bỏ qua. Trả `{ user, token }` như đăng nhập thường: 201 nếu tạo tài khoản mới (role `farmer`), 200 nếu đã liên kết.
- `POST /api/auth/google/link`: Liên kết Google với tài khoản mật khẩu có cùng email. Body `{ credential, password }`, `password` là mật khẩu hiện tại.
- Giới hạn đăng nhập (15 phút, dùng chung cho `/login` và `/google/link`): 10 lần sai theo IP + tài khoản, 30 lần sai theo IP, 50 lần sai theo tài khoản từ mọi IP (IP đã đăng nhập đúng tài khoản đó trong 30 ngày không bị tính giới hạn này), 100 yêu cầu mỗi IP. Đăng nhập đúng không tính là lần sai. Đăng ký (60 phút, theo IP): 20 tài khoản tạo mới, 60 yêu cầu. Quá giới hạn trả 429 kèm `Retry-After` (giây). Bộ đếm nằm trong RAM của từng tiến trình.
  - Mã lỗi Google: 401 `GOOGLE_TOKEN_INVALID`; 403 `GOOGLE_EMAIL_UNVERIFIED`; 403 `ACCOUNT_LOCKED`; 409 `GOOGLE_LINK_REQUIRED` (email đã có tài khoản mật khẩu, cần gọi `/google/link`); 409 `GOOGLE_ACCOUNT_CONFLICT` (đã liên kết với tài khoản khác); 401 `CURRENT_PASSWORD_INVALID`; 503 `GOOGLE_UNAVAILABLE` (thiếu `GOOGLE_CLIENT_ID` hoặc không tải được khóa công khai của Google).
  - Tài khoản chưa có mật khẩu có thêm `user.hasPassword: false`. Đổi mật khẩu trả 400 `PASSWORD_NOT_SET`; người dùng tạo mật khẩu qua luồng quên mật khẩu bằng email.
- `GET /api/auth/me`: Lấy thông tin user hiện tại (Dùng token).
- `PATCH /api/auth/profile`: Yêu cầu phiên hợp lệ; JSON hoặc multipart nhận `fullName`, `phone`. Chỉ thay avatar bằng một file multipart tên `avatar`; URL/avatar trong JSON không được dùng để thay ảnh. Không cập nhật email, role, isActive, authVersion hay trường reset/bảo mật từ body.
- Hồ sơ: fullName tùy chọn nhưng nếu gửi phải là chuỗi không rỗng sau trim; phone tùy chọn là chuỗi, trim và cho phép xóa bằng chuỗi rỗng. Avatar JPEG/PNG/WebP phải giải mã được bằng sharp trước upload; tối đa 5 MiB = 5.242.880 byte, bao gồm đúng ngưỡng. Lưu `avatar` và `avatarPublicId`; cleanup chỉ ID/nguồn đã xác minh và không còn được User tham chiếu, không đoán ID từ basename ảnh legacy.
- `PATCH /api/auth/change-password`: Đổi mật khẩu tài khoản.
- `POST /api/auth/forgot-password`: Yêu cầu gửi email đặt lại mật khẩu.
- `POST /api/auth/reset-password/:token`: Đặt lại mật khẩu qua token email.

#### Email password reset contract (2026-10-18)

- Public endpoints: POST /api/auth/forgot-password (body: email string), POST /api/auth/reset-password/:token (body: newPassword and confirmPassword).
- Eligible existing, unknown and locked accounts receive the same generic HTTP 200 JSON from forgot-password. SMTP failure, activation-write failure and cleanup-write failure also receive that same response. Malformed input remains 400; initial database lookup/issuance failure remains generic 500 under the existing infrastructure-error contract.
- Forgot password responds right after the pending token is saved and contacts SMTP afterwards, so response time does not depend on mail delivery. The user's name is HTML-escaped in the email.
- Store only SHA-256 of a crypto.randomBytes(32) token, with a 15-minute expiry and resetPasswordState=pending. Activate by conditional write only after sendMail resolves with SMTP acknowledgement. The filter includes user id, the same hash, pending state, active account and unexpired token.
- Cleanup is best effort and conditional on that request's pending hash. A residual pending token, or a legacy token without state, is invalid regardless of cleanup success. Request a new link for legacy tokens.
- Reset requires active state at lookup AND final atomic password save. Invalid, pending, expired, consumed or locked-account links return 400 RESET_TOKEN_INVALID. A successful reset clears token, expiry and state, changes the real bcrypt password and advances authVersion atomically; competing reset loses without writing credentials.
- Only fixed allowlisted error codes and an integer SMTP status in classes 2..5 may be logged. Do not log error.message, response, addresses, reset links/tokens/hashes, credentials or MIME.
- A lost SMTP ACK is uncertain delivery, not confirmed send: its token stays pending or is removed. If an activation write commits but its DB acknowledgement is lost, SMTP was already confirmed; an active token can remain usable. The application does not claim an atomic SMTP+MongoDB transaction.
- Executable evidence: qa/diagnosis-check/smtp-activation.cjs and the native SMTP matrix; previous double-failure500 runtime is retained as historical evidence, not rewritten.

#### Hợp đồng khôi phục mật khẩu bằng SMS OTP (2026-10-21)

- Hai endpoint công khai: `POST /api/auth/forgot-password-phone` nhận `{ phone }`; `POST /api/auth/reset-password-phone` nhận `{ phone, otp, password }`. Số điện thoại phải là chuỗi di động Việt Nam hợp lệ theo normalizer hiện có; các dạng 0/84/+84 và dấu phân cách được đối chiếu cùng số. Không chọn tùy tiện nếu nhiều tài khoản cùng số.
- API chỉ bật khi `ENABLE_SMS_OTP === "true"`; ngoài ra trả 503 và hướng sang email. UI chỉ hiện lựa chọn SMS khi `VITE_ENABLE_SMS_OTP === "true"`; hai cờ độc lập. Không suy ra cấu hình production từ QA.
- Với phone hợp lệ, yêu cầu gửi trả cùng HTTP 200 JSON `{ success: true, message: "Nếu số điện thoại tồn tại, mã khôi phục sẽ được gửi.", data: {} }` cho tài khoản đủ điều kiện, không tồn tại, bị khóa, trùng số, còn cooldown, lỗi provider hoặc DB. 200 không xác nhận số có tài khoản hay SMS đã đến điện thoại. Dữ liệu sai trả 400; limiter chung vẫn có thể trả 429.
- OTP ngẫu nhiên 6 chữ số từ `crypto.randomInt`, chỉ lưu SHA-256; hết hạn sau 5 phút. Claim cooldown nguyên tử 60 giây/tài khoản lưu `pending`; chỉ chuyển `active` bằng ghi có điều kiện sau khi provider chấp nhận gửi. Cleanup chỉ đụng hash pending của chính request; cleanup DB lỗi không biến pending thành mã hợp lệ. Gửi lại thay hash cũ; request cũ không kích hoạt/xóa mã mới. Không cam kết giao dịch nguyên tử giữa provider và MongoDB.
- Xác minh nhận OTP chuỗi đúng 6 chữ số và password chuỗi từ 6 ký tự, tối đa 72 byte UTF-8. UI xác nhận mật khẩu, API không thêm trường confirmPassword. Đếm nguyên tử tối đa 5 lần sai cho một OTP; từ chối mã pending, thiếu trạng thái, sai/hết hạn/đã dùng, hết lượt thử, chủ không xác định hoặc tài khoản khóa bằng cùng lỗi công khai 400. Lỗi hạ tầng reset trả 500 an toàn, không tiêu thụ mã nếu ghi chưa thành công.
- Khi thành công: save hook bcrypt thật, kiểm lại tài khoản/phone/hash/active/expiry/số lần thử tại ghi cuối; đổi password, ghi passwordChangedAt, tăng authVersion và tiêu thụ OTP cùng lần save. Hai reset đồng thời chỉ một thành công; JWT phiên bản cũ bị từ chối kể cả cùng giây. Không tự mở khóa tài khoản, không nhận owner/role/trạng thái quản trị từ body. UI chuyển sang login; không phát JWT mới qua reset.
- Giữ limiter `authLimiter` hiện có: 10 request/15 phút/IP, dùng chung với đổi mật khẩu và email reset. Store mặc định trong bộ nhớ từng process; chưa bảo đảm quota chung nhiều worker/restart. Cooldown và số lần thử nằm trong MongoDB. Response không chứa OTP/hash/token; log SMS chỉ nhận code thuộc allowlist và HTTP status số nguyên hợp lệ, không ghi message/response, số điện thoại đầy đủ hoặc nội dung SMS.
- OTP legacy thiếu `resetOtpState` không hợp lệ: yêu cầu mã mới (chờ cooldown nếu còn), không tự gán active hay di trú DB thật. UI guard mounted/sequence/phiên cho success/catch/finally; không có countdown hoặc timer điều hướng trễ. QA dùng cờ tổng hợp và Twilio boundary mock, không kiểm chứng giao SMS thật.

### 3.2. Dashboard & Overview APIs
- `GET /api/dashboard/overview`: Lấy thống kê tổng hợp (KPI, cảnh báo, hoạt động gần đây) cho trang chủ Tổng quan. Mỗi `recentActivities` loại `expense` và `harvest` có thêm `amount` (số tiền chi hoặc doanh thu, số VND).

### 3.3. Cultivation Area APIs (Khu canh tác)
- `GET /api/cultivation-areas/stats`: Thống kê tất cả khu của user có `status != archived`, gồm cả `active` và `paused`; không chỉ khu đang chọn. Trả `totalAreas`, `totalAreaM2`, `totalAreaHa` (m² / 10000, làm tròn 2 chữ số thập phân), `uniqueCropTypes`. Độc lập với phân trang và bộ lọc danh sách; chưa có khu trả 0. Route đặt trước `/:id`.
- `GET /api/cultivation-areas`: Lấy danh sách khu canh tác có phân trang của user (tối đa 50 bản ghi/trang; hỗ trợ lọc `cropType`, `status`, `currentStage`, tìm kiếm `search` và sắp xếp `sort`). Bộ lọc không phải chuỗi trả 400.
- Mọi tham số tìm kiếm danh sách (`search`, `keyword`, `q`) là văn bản literal tối đa 100 ký tự, không phân biệt hoa/thường, dấu tiếng Việt, `đ`/`d` và khoảng trắng thừa; tìm trên toàn bộ dữ liệu trước khi phân trang. Chuỗi rỗng hoặc chỉ có khoảng trắng nghĩa là không lọc. Chi phí và thu hoạch sắp xếp theo ngày, `createdAt` rồi `_id` để ổn định qua trang.
- `POST /api/cultivation-areas`: Tạo khu canh tác mới (yêu cầu mã enum `cropType` hợp lệ; kiểm tra cặp tọa độ vĩ độ/kinh độ hợp lệ trước khi upload ảnh lên Cloudinary). Tạo và cập nhật trả 400 khi diện tích quy đổi ra m² vượt `Number.MAX_SAFE_INTEGER` vì không còn tính chính xác.
- `GET /api/cultivation-areas/:id`: Lấy chi tiết một khu canh tác.
- `PUT /api/cultivation-areas/:id`: Cập nhật thông tin khu (giữ nguyên tọa độ nếu bỏ qua, cho phép xóa cả cặp về null, từ chối cập nhật lẻ 1 bên nếu cặp kết quả không hoàn chỉnh; kiểm tra kiểu và miền giá trị tọa độ trước khi upload ảnh; dọn dẹp ảnh cũ khi thay ảnh thành công và rollback ảnh mới nếu cập nhật cơ sở dữ liệu thất bại).
- `PATCH /api/cultivation-areas/:id/archive`: Lưu trữ (xóa mềm) khu canh tác.
- Chống xóa từ danh sách cũ: các `PATCH .../archive` của khu, mùa vụ, chi phí, thu hoạch và nhật ký nhận `version` tùy chọn trong body. `version` khác bản hiện tại trả 409 và không xóa; sai định dạng trả 400; không gửi `version` thì giữ hành vi cũ. Giao diện luôn gửi `version` của dòng đang hiển thị và tải lại danh sách khi nhận 409.
- Chống tạo trùng: `POST /api/cultivation-areas` và `POST /api/cultivation-areas/:cultivationAreaId/seasons` nhận header tùy chọn `Idempotency-Key` (UUID v4), dùng chung cơ chế `draftsubmissions` với ba form có nháp. Cùng mã và cùng nội dung trả 201 kèm bản ghi đã tạo; cùng mã nhưng khác nội dung trả 409 `DRAFT_SUBMISSION_CONFLICT`; lượt trước chưa xong trả 409 `DRAFT_SUBMISSION_PENDING`. Mỗi lần lưu mới có mã mới nên hai bản ghi giống nội dung vẫn tạo được. Hai kind này không có endpoint đối soát riêng.

### 3.4. Season APIs (Mùa vụ canh tác)
*Được thiết kế dưới dạng Sub-resource của Cultivation Area.*
- `GET /api/cultivation-areas/:cultivationAreaId/seasons`: Lấy danh sách mùa vụ của 1 khu canh tác.
- `POST /api/cultivation-areas/:cultivationAreaId/seasons`: Tạo mùa vụ mới cho khu canh tác.
- `GET /api/cultivation-areas/:cultivationAreaId/seasons/:id`: Lấy chi tiết một mùa vụ.
- `PUT /api/cultivation-areas/:cultivationAreaId/seasons/:id`: Cập nhật thông tin mùa vụ.
- `PATCH /api/cultivation-areas/:cultivationAreaId/seasons/:id/archive` hoặc `DELETE .../:id`: Xóa mềm mùa vụ.

#### Hợp đồng CRUD mùa vụ thực tế (2026-10-20)

- Model Season dùng collection seasons với user/cultivationArea; khác bản schema đề xuất crop_seasons trong DATABASE. Mọi thao tác yêu cầu khu thuộc user và chưa archived; khu/vụ khác chủ hoặc không tồn tại trả 404, ID sai trả 400.
- Bắt buộc name 2–120 ký tự sau trim, startDate và expectedEndDate. Ngày phải tồn tại; expectedEndDate/actualEndDate không trước startDate, bằng nhau hợp lệ. actualEndDate tùy chọn/null. seasonCode tối đa50, note tối đa1000. expectedYield/estimatedBudget là số hữu hạn không âm; không ép boolean/object/array thành số. Đơn vị lưu kg/ton/quintal/bag/piece/other, UI hiển thị nhãn tiếng Việt.
- Tạo chỉ planned/active (API mặc định planned); cropType bỏ qua lấy từ khu. Sửa cho phép cả planned/active/completed/cancelled; chưa có ma trận cấm chuyển trạng thái, không tự ghi actualEndDate khi completed. UI hiện chưa có ô nhập actualEndDate. Không nhận owner/khu/archive hoặc trường bảo mật từ body.
- Danh sách lọc search literal/status/cropType trên toàn bộ dữ liệu; page/limit nguyên dương, mặc định10/tối đa50. Sort thêm _id để ổn định qua trang. UI có phân trang, search/status từ server. Optimistic save cạnh tranh thua trả409, không lộ lỗi Mongoose/DB.
- PATCH archive và DELETE đều chỉ ghi archivedAt, không xóa vật lý hoặc cascade nhật ký/chi phí/thu hoạch. Liên kết cũ giữ nguyên; không tạo liên kết mới đến vụ archived.
- Guard UI theo mounted/sequence/phiên/khu/vụ, khóa submit đồng bộ đến hết delay thành công700ms; hủy timer khi rời ngữ cảnh. Timeout/mất response không chứng minh chưa lưu: form báo chưa xác nhận, cần đối chiếu danh sách trước khi gửi lại. Chưa có idempotency cho tạo mùa vụ.

#### Chống ghi đè bản sửa mùa vụ cũ (2026-11-27)

- GET danh sách/chi tiết trả version của Season. PUT phải gửi version số nguyên an toàn, không âm, lấy từ bản người dùng đã mở. Không gửi __v thay thế.
- Thiếu/sai kiểu version trả400 và không ghi. Version khác hiện tại trả409, giữ bản đã lưu. Optimistic concurrency của model vẫn chặn hai request cùng vượt kiểm tra trước khi ghi.
- Khi409, form giữ nội dung đang sửa. Chỉ nút Tải lại bản mới thay nội dung bằng dữ liệu server, với thông báo trước. Tải lỗi giữ bản đang sửa và cho retry; tải thành công thì lần lưu dùng version mới.
- Không tự retry ghi đè hoặc tự ghép hai bản. Giữ guard phiên/request, kiểm chủ sở hữu, validation, trạng thái và chống gửi lặp. POST tạo dùng `Idempotency-Key`, archive kiểm tra `version` như mô tả ở mục khu canh tác.
- Client PUT cũ thiếu version cần GET lại và gửi đúng version. Không di trú database thật; dữ liệu production/legacy chưa được kiểm chứng bằng vòng QA này.

### 3.5. Expense & Harvest APIs (Chi phí và Thu hoạch)
*Được thiết kế dưới dạng Sub-resource của Cultivation Area, hỗ trợ liên kết với Season.*
- `GET /api/cultivation-areas/ledger-summary` tổng hợp chi phí và thu hoạch của tài khoản đăng nhập. Chỉ tính các khu và giao dịch chưa lưu trữ. Tham số tùy chọn `q` lọc theo tiêu đề, ghi chú, nhà cung cấp hoặc người mua như hai bảng giao dịch. Kết quả bao gồm toàn bộ khu, không phân trang.
  - Phản hồi `{ success: true, data: { areas: [{ id, totalExpenses, totalRevenue, monthlyComparison: [{ month, expenses, revenue }] }] } }`. Các tổng theo khu tính trên toàn bộ thời gian. Số tiền tính bằng đồng.
  - `monthlyComparison` gồm sáu tháng `YYYY-MM` theo thứ tự tăng dần, kết thúc ở tháng hiện tại tại Việt Nam. Nhóm theo `expenseDate` và `harvestDate` với mốc UTC như Báo cáo. Tháng trống có giá trị 0. Tài khoản chưa có khu nhận `areas: []`.
- `GET /api/cultivation-areas/:id/expenses`: Lấy danh sách chi phí của 1 khu (hỗ trợ lọc theo `category`, `paymentStatus`, `seasonId`, `fromDate`, `toDate`, `q`).
- `POST /api/cultivation-areas/:id/expenses`: Tạo ghi nhận chi phí (chấp nhận `seasonId`).
- `PUT` / `PATCH .../archive`: Sửa hoặc xóa mềm chi phí.
- `GET /api/cultivation-areas/:id/harvests`: Lấy danh sách thu hoạch của 1 khu (quy đổi sản lượng chuẩn về `kg`, hỗ trợ lọc `seasonId`).
- `POST /api/cultivation-areas/:id/harvests`: Tạo ghi nhận thu hoạch (chấp nhận `seasonId`).
- `PUT` / `PATCH .../archive`: Sửa hoặc xóa mềm thu hoạch.

### 3.5.1. Tạo từ bản nháp và idempotency (Chi phí, Thu hoạch, Nhật ký)

- Ba form tạo từ nháp gửi header `Idempotency-Key` là UUID v4, lưu bền trong cùng bản nháp IndexedDB trước POST. Autosave đổi revision nhưng giữ mã gửi theo khu; retry và reload dùng lại mã của khu đó. Metadata submissionIds giữ bảng khu → UUID: đổi A→B cấp mã B độc lập, quay lại A dùng mã A cũ. Sau khi lưu và xóa nháp thành công, hoặc bỏ nháp rõ ràng, nháp mới có mã mới. Nếu chưa lưu được mã nháp, UI giữ form và cho thử lưu lại trước khi gửi.
- Backend phân biệt theo tài khoản + loại bản ghi + mã gửi; fingerprint ràng buộc khu, body (khóa object được sắp xếp) và danh sách/nội dung file. Không dùng IP hay khóa nút làm bảo đảm.
- Claim MongoDB có `_id` duy nhất được nhận trước controller/upload. Bản ghi đích có ObjectId đã cấp trong claim: khi đã commit, gửi lại trả 201 với cùng bản ghi, không upload lại hay cộng tổng lần nữa. API cũ không có header giữ hành vi tạo hiện có; idempotency cần header.
- Request cùng mã chưa có kết quả xác nhận trả 409 `DRAFT_SUBMISSION_PENDING`, giữ nháp và mã để đối soát. Mã đã commit với khu/nội dung/file khác trả 409 `DRAFT_SUBMISSION_CONFLICT`; không trả nhầm kết quả cũ và không tự đổi mã gửi.
- Lỗi xác định chưa tạo bản ghi cho phép retry claim; payload có thể sửa khi claim retryable và chưa có bản ghi. Ảnh đã được bản ghi tham chiếu không bị xóa khi mất ACK insert. Claim không rõ kết quả giữ processing; không tự hết hạn/chiếm quyền. Nếu tiến trình chết trước commit, cần đối soát claim chưa có bản ghi; chưa có cơ chế tự phục hồi tình huống này. Xem quy trình đối soát chỉ đọc bên dưới.
- UI bỏ nhãn “Đã lưu” ngay trong sự kiện sửa; chỉ xác nhận sau IndexedDB transaction hoàn tất. Quota/abort báo chưa xác nhận và có nút thử lưu lại. Không có đồng bộ offline tự động hay bảo đảm chống mất điện/crash.


- `GET /api/cultivation-areas/:areaId/{expenses|harvests|farming-logs}/submissions/:submissionKey`: yêu cầu phiên hợp lệ, khu thuộc tài khoản và đúng mã/loại. Chỉ đọc, `Cache-Control: no-store`; không ghi claim, không upload, không xóa nháp/ảnh. Trả 200 với `data.status`: `saved` (đã thấy bản ghi, kèm recordId), `not_saved_retryable` (controller trước đã kết thúc lỗi và xác nhận chưa lưu), hoặc `unknown` (chưa thấy bản ghi tại checkedAt nhưng vẫn có thể còn request/ghi đang chạy). `recordObserved:false` không phải bằng chứng chắc chắn chưa lưu. Mã sai: 400; không có claim/không đúng chủ/khu: cùng 404, không được hiểu là chưa từng gửi. Lỗi DB: lỗi nội bộ công khai chuẩn, không kết luận thành công.
- 409 `DRAFT_SUBMISSION_PENDING` giữ mã tương thích nhưng thông báo kết quả **chưa xác định**, không khẳng định tiến trình còn chạy. UI có nút “Kiểm tra kết quả đã gửi”; đối soát không tự đóng form hoặc xóa nháp. Khi saved, gửi lại **cùng payload và mã** để hoàn tất luồng; payload/khu khác trả 409 CONFLICT, không replay nhầm. Lỗi mạng/timeout cũng hiển thị chưa xác định và cho đối soát. Handler đối soát cũ không cập nhật UI sau unmount/đổi phiên hoặc mở khóa lượt kiểm tra mới.
- Đối soát vận hành khi unknown: (1) ngừng nhận tạo cho phạm vi liên quan, dừng/drain **tất cả** worker có thể còn giữ request, xác nhận không còn writer; (2) đọc claim và truy vấn bản ghi theo đúng recordId + user, kể cả archived, trên nguồn DB có thẩm quyền; (3) nếu có bản ghi, giữ claim/ảnh và đối chiếu bản ghi, không tạo mã mới; (4) nếu chắc chắn không còn writer và không có bản ghi, mới kết luận chưa lưu tại thời điểm đối soát. Với nhật ký, đối chiếu thêm log upload của provider bằng publicId/nguồn chính xác, kiểm tra mọi tham chiếu trước cleanup. Không suy ID ảnh từ basename, không xóa ảnh khi chưa chắc. Hệ thống chưa có lệnh tự mở claim hoặc tự phục hồi; thao tác sửa dữ liệu vận hành cần quy trình riêng, không thực hiện trong QA này.
- Giới hạn crash: sau upload nhưng trước lưu DB có thể còn ảnh mồ côi. Claim processing chặn retry upload và không có TTL; chưa có journal ảnh bền qua crash nên không tự cleanup/đoán ảnh để giải phóng claim. Claim legacy thiếu area và chưa có bản ghi không đủ bằng chứng ràng buộc khu: API đối soát trả 404 chưa kết luận, cần đối soát vận hành.


### 3.6. Farming Log APIs (Nhật ký canh tác)
- `GET /api/cultivation-areas/:id/farming-logs`: Lấy danh sách nhật ký (hỗ trợ lọc `activityType`, `dateFrom`, `dateTo`, `keyword`, `seasonId`).
- `POST /api/cultivation-areas/:id/farming-logs`: Tạo nhật ký (hỗ trợ multipart/form-data upload ảnh Cloudinary, chấp nhận `seasonId`).
- `PUT` / `PATCH .../archive`: Sửa hoặc xóa mềm nhật ký.

### 3.7. Weather APIs (Thời tiết & Khuyến cáo canh tác)
- `GET /api/weather/forecast`: Lấy dự báo thời tiết chi tiết (thời tiết hiện tại, dự báo 5–7 ngày, chuỗi 24 giờ, chỉ số rủi ro tổng hợp `riskLevel` và danh sách khuyến cáo canh tác thông minh). Hỗ trợ query params: `cultivationAreaId`, `lat`, `lng` (từ GPS), `q`, `location`, `province`, `district`. Có cơ chế Fallback Mock data thông minh khi thiếu API key hoặc API bên ngoài lỗi, và trả về thông báo 404 thân thiện khi không tìm thấy địa danh.
- `GET /api/weather/popular-locations`: Lấy danh mục các tỉnh thành và trung tâm nông nghiệp gợi ý.
- `GET /api/weather/overview`: (Tương thích ngược) Lấy dữ liệu thời tiết tổng quan.
- `GET /api/weather/area/:areaId`: (Tương thích ngược) Lấy dữ liệu thời tiết theo khu canh tác cụ thể.

- Thời tiết dùng OpenWeather Current và 5-day/3-hour Forecast; chỉ hiển thị số ngày thực có trong response, không tự tạo thêm ngày dự báo live. Thời gian/nhóm ngày theo Asia/Ho_Chi_Minh, nhiệt độ °C và gió km/h (quy đổi từ m/s).
- Mọi Weather API yêu cầu phiên hợp lệ. Tọa độ phải đủ cặp và hợp lệ; khu phải thuộc người dùng, chưa archive. Lỗi đầu vào trả 400, khu/địa danh không tồn tại trả 404, lỗi DB trả 500 và lỗi dịch vụ tìm địa điểm trả 502 với thông báo công khai an toàn.
- Provenance nằm trong `data.location`: `dataSource=live|mixed|mock`, `currentSource=live|mock`, `forecastSource=live|mock`, `isFallback`. Thiếu key, provider lỗi hoặc payload hỏng vẫn dùng fallback mô phỏng theo hợp đồng (200); nhánh mixed giữ current live nhưng đánh dấu forecast mock và có warning. Không coi mock là dự báo thật.
- Không có cache dữ liệu thời tiết trong service hiện tại. localStorage chỉ lưu lựa chọn vị trí theo người dùng, không lưu số liệu thời tiết. Đổi phiên/unmount/vị trí vô hiệu hóa request cũ; cùng vị trí chỉ có một lượt tải đang chờ.
- `GET /api/weather/geocode?q=...`: tìm địa điểm qua Nominatim tại backend; query chuỗi không rỗng, tối đa 255 ký tự theo giới hạn địa chỉ model.
- Khuyến cáo dùng chung điều kiện mưa (xác suất ≥60% hoặc lượng mưa ≥15 mm), nắng nóng (nhiệt độ ≥35°C hoặc cảm nhận ≥38°C) và gió (≥20 km/h); giữ nguyên ngưỡng và cách làm tròn hiện có. Không đưa khuyến cáo thuận lợi khi điều kiện mưa/nắng nóng/gió này đang cảnh báo; xác suất 0% không vô hiệu hóa lượng mưa 30 mm.
- `alerts` tổng hợp mọi khuyến cáo mức medium/high, giữ mức ưu tiên của khuyến cáo, gồm gió và độ ẩm. Chỉ trả “Thời tiết ổn định” khi không có khuyến cáo rủi ro medium/high.
- Sai lệch tài liệu cần QA/product chốt riêng: PRD mô tả độ ẩm kèm mưa nhiều/nắng nóng kéo dài, còn source hiện đánh giá ngưỡng hiện tại; vòng sửa tính nhất quán không thêm các điều kiện nghiệp vụ này.

### 3.8. AI Diagnosis APIs (Chẩn đoán sâu bệnh)
- `GET /api/ai-diagnosis` (alias: `GET /api/diagnoses`): Lấy lịch sử chẩn đoán của user, có phân trang `page`/`limit` (mặc định 20, tối đa 100), mới nhất trước và ổn định khi trùng thời điểm tạo.
- `POST /api/ai-diagnosis` (alias: `POST /api/diagnoses`): Gửi tối đa 3 ảnh, `cropType` (mã loại cây chuẩn; tên tiếng Việt vẫn được nhận) và mô tả triệu chứng. Lịch sử lưu tên tiếng Việt của loại cây. Áp dụng Rate Limiter (tối đa 10 request/giờ/user). Backend gọi Cloudinary lưu ảnh và gọi Gemini AI phân tích bệnh. Trả về kết quả chẩn đoán, tỉ lệ tin cậy và gợi ý xử lý.
- `GET /api/ai-diagnosis/health`: Endpoint kiểm tra trạng thái khả dụng của Gemini AI.
- `PATCH /api/ai-diagnosis/:id/archive` (alias: `PATCH /api/diagnoses/:id/archive`): Xóa mềm lịch sử chẩn đoán.

### 3.9. Report APIs (Báo cáo)
- `GET /api/reports/overview`: Lấy dữ liệu thống kê tài chính chi tiết (doanh thu, chi phí, lợi nhuận) cho trang báo cáo theo thời gian và khu vực.

### 3.10. Hướng dẫn và Phản hồi

- `/help` yêu cầu phiên đăng nhập hợp lệ. Hướng dẫn liên kết đến các route hiện có; ảnh minh chứng thuộc Nhật ký, không có upload ảnh Chi phí. Tài khoản khóa không dùng được form yêu cầu đăng nhập; không hứa tự mở khóa hoặc gửi email hỗ trợ.
- `POST /api/feedback`: category thuộc TECHNICAL / ACCOUNT / WEATHER / AI_DIAGNOSIS / DATA / SUGGESTION / OTHER; subject là chuỗi sau trim dài 1–100, message là chuỗi sau trim dài 10–1000 (đơn vị length của JavaScript, khớp maxlength hiện có). Từ chối null, object, array và kiểu không phải chuỗi. Tạo thành công trả 201; trường user/contactEmail lấy từ phiên, status mặc định NEW. Không nhận owner, role, status, adminNote hoặc resolvedAt do client tự cấp.
- Limiter hiện có giữ nguyên: 5 request POST/30 phút theo IP, sau protect; quá ngưỡng trả 429. Request validation lỗi cũng thuộc ngân sách này. Không đổi sang quota theo user.
- `GET /api/feedback/my-feedback`: chỉ lịch sử của tài khoản hiện tại, mới nhất trước; chưa phân trang. UI lịch sử hiện hiển thị tiêu đề, trạng thái và ghi chú admin; chưa có UI xem đầy đủ nội dung hoặc API để người dùng tự sửa/xóa/xem chi tiết từng phản hồi.
- Admin: `GET /api/admin/feedback` trả feedbacks + pagination, mặc định page=1, limit=10. page/limit phải là số nguyên dương an toàn; limit không vượt số nguyên 32 bit mà MongoDB chấp nhận, skip phải là số nguyên an toàn. Không tự đặt quota danh sách mới. Bộ lọc status/category dùng enum model, search là văn bản literal theo subject/contactEmail, sort chỉ dùng field của schema và thêm _id để phân trang ổn định.
- `GET /api/admin/feedback/:id` tải chi tiết hiện tại; `PATCH /api/admin/feedback/:id` chỉ nhận status (NEW / IN_PROGRESS / RESOLVED / CLOSED) và adminNote tùy chọn tối đa 1000. Chuỗi rỗng hoặc null có thể xóa ghi chú theo khả năng API hiện có. RESOLVED/CLOSED ghi resolvedAt; không tự đặt chính sách chuyển trạng thái mới. Admin có quyền xử lý phản hồi mọi tài khoản; người dùng thường bị 403 FORBIDDEN. ID sai trả 400, không tồn tại trả 404.
- Validation lỗi trả 400, lỗi DB thật trả 500 với thông báo công khai chuẩn, không trả TypeError/Mongoose/stack. Dữ liệu user populate trong phản hồi admin chỉ gồm _id/fullName/email, thêm phone ở chi tiết; không xuất metadata Auth. Nội dung được hiển thị dạng text trong React, không chạy HTML/script.
- UI khóa submit đồng bộ; tải lịch sử, danh sách, chi tiết và cập nhật đều guard theo mounted, sequence, phiên và tài nguyên. Đổi phiên xóa form/dữ liệu cũ và đặt lại khóa; response cũ không toast, xóa form hoặc đóng modal mới. API lỗi có retry; tìm kiếm/lọc danh sách admin về trang 1.
- Chưa có idempotency cho phản hồi: timeout/mất response sau commit vẫn có thể đã tạo bản ghi. UI giữ input, báo chưa xác định và cho tải lại lịch sử trước khi quyết định gửi lại; không tự POST lại hoặc hứa chống trùng qua retry/reload. Không có email/thông báo ngoài hệ thống được bổ sung trong vòng này.
- Thông báo trong ứng dụng (cần đăng nhập; mỗi tài khoản chỉ thấy và chỉ đánh dấu được thông báo của mình):
  - `GET /api/notifications`: trả `{ items, unread }`. `items` gồm tối đa 20 thông báo mới nhất `{ type, feedbackId, subject, senderName?, at, read }`; `unread` đếm toàn bộ thông báo chưa đọc. `FEEDBACK_NEW`: có phản hồi mới, chỉ admin nhận. `FEEDBACK_REPLY`: admin đã trả lời, chỉ người gửi phản hồi đó nhận.
  - `POST /api/notifications/read` với `{ type, feedbackId }`: đánh dấu một thông báo; gọi lặp lại vẫn trả 200. Dữ liệu sai trả 400; nông hộ dùng `FEEDBACK_NEW` trả 403 FORBIDDEN.
  - `POST /api/notifications/read-all` với `{ before }` (thời điểm ISO của thông báo mới nhất đang hiển thị): thông báo đến sau thời điểm này vẫn chưa đọc.
  - Admin lưu ghi chú khác nội dung cũ mới tạo thông báo trả lời. Chỉ đổi trạng thái hoặc lưu lại ghi chú cũ thì không.
  - Giao diện tự hỏi lại mỗi 20 giây khi tab đang hiển thị và có mạng, và ngay khi quay lại tab hoặc có mạng lại. Không có thông báo đẩy khi ứng dụng đã đóng.

### 3.11. Quản trị hiện có

- Chỉ admin qua protect + authorizeAdmin truy cập GET /api/admin/dashboard, /health, /users, /users/:id, /cultivation-areas, /cultivation-areas/:id, /activities và /activities/:id. PATCH /api/admin/users/:id/status chỉ ghi isActive boolean; không đổi role, mật khẩu hoặc thông tin bảo mật. Không cho đổi trạng thái chính mình hoặc admin khác. Chưa có API/UI đổi quyền, sửa tài khoản hay sửa/xóa nhật ký quản trị.
- Chưa đăng nhập: 401 SESSION_INVALID; nông dân: 403 FORBIDDEN, giữ phiên. Tài khoản khóa: login 401 generic như sai thông tin; request có JWT trả 403 ACCOUNT_LOCKED và frontend dọn phiên. Khóa không tăng authVersion: mở khóa xong, JWT cũ chưa hết hạn vẫn có thể qua backend. Đây là hành vi hiện có đã đối chứng, không phải cam kết thu hồi JWT vĩnh viễn.
- Danh sách user/khu mặc định 10/trang, nhật ký 20/trang. Tổng theo toàn bộ bộ lọc; sort thêm _id để ổn định. Tìm kiếm literal; query/ID/enum/kiểu sai trả 400, ID hợp lệ không tồn tại 404. Ngày lọc nhật ký YYYY-MM-DD theo UTC+7; ngày sai/thứ tự đảo bị từ chối. Không đặt quota danh sách mới ngoài giới hạn kỹ thuật MongoDB.
- DTO user/owner chỉ xuất trường công khai cần hiển thị; không xuất password/hash/reset/OTP/authVersion/avatarPublicId. Lỗi DB thật trả 500 công khai an toàn. Dashboard users loại admin; các số liệu khu/chi phí/thu hoạch/nhật ký/chẩn đoán là số bản ghi toàn hệ thống, kể cả archived theo hành vi cũ, không phải tổng tiền. Chi tiết khu tính tiền/sản lượng từ bản ghi chưa archived, sản lượng nhóm theo đơn vị gốc.
- Bốn trang quản trị guard theo mounted, sequence, phiên và tài nguyên; đổi phiên xóa panel/modal/bộ lọc và đặt lại khóa. Khóa submit đồng bộ; lỗi có retry; timeout cập nhật không khẳng định DB chưa lưu. Không đổi phần Phản hồi ở mục 3.10.

### 3.12. Chatbot (Trợ lý)

- POST /api/chatbot/ask yêu cầu protect; nông dân/admin có thể hỏi, token khóa/hết hạn bị xử lý theo Auth/session hiện có. Không có endpoint lấy lịch sử hoặc thao tác dữ liệu qua chat.
- message là chuỗi không rỗng sau trim; tối đa 2000 đơn vị UTF-16 (JavaScript length), bao gồm đúng ngưỡng, kiểm trước trim như code cũ. history tùy chọn là mảng; xử lý 10 tin cuối, role user/assistant, content chuỗi không rỗng. Sai kiểu/trường trả 400 INVALID_INPUT; không chuyển object/array content vào SDK. Body JSON giới hạn 100 KiB (102400 byte), quá dung lượng 413. Không đặt thêm quota nội dung lịch sử ngoài giới hạn body hiện có.
- Có luồng gọi Gemini qua SDK; lời chào/gợi ý là tĩnh. Khi discovery lỗi, chat có thể dùng danh sách tên model tĩnh nhưng vẫn phải gọi generateContent; không có câu trả lời fallback giả AI. Thiếu key trả 503 NO_API_KEY, provider429 trả 429 AI_RATE_LIMIT, không khả dụng/timeout trả 503; output rỗng/sai kiểu trả 502 AI_INVALID_RESPONSE thay vì thành công.
- Sau protect, limiter theo user._id: mặc định 20 POST/phút/tài khoản, kể cả validation/lỗi/busy; đổi IP không né quota, hai user cùng IP có quota riêng. Quá quota trả 429 CHAT_RATE_LIMIT và Retry-After; không gọi SDK. Cấu hình CHAT_RATE_WINDOW_MS=60000, CHAT_RATE_MAX_REQUESTS=20. Đây là ngưỡng bảo vệ kỹ thuật riêng chat, không lấy quota chẩn đoán AI.
- Giới hạn công việc SDK: CHAT_MAX_CONCURRENT_PER_USER=1, CHAT_MAX_CONCURRENT_TOTAL=8; vượt trả 429 CHAT_BUSY, Retry-After=1, không xếp hàng. Biến cấu hình là số nguyên dương, sai sẽ từ chối khởi động. Quota/concurrency dùng bộ nhớ theo tiến trình, reset khi restart; chưa có quota chia sẻ nhiều worker/replica. Trước khi scale cần shared store và distributed semaphore, không coi cap8 là giới hạn toàn cụm.
- Giữ maxOutputTokens=1000; tối đa 3 model, 3 lần thử/model, backoff 2/4 giây. SDK retryOptions.attempts=1 để không retry ngầm. Discovery riêng chat: một lần list, một trang tối đa 20 model, không tự phân trang/retry; lỗi discovery chỉ dùng tên model tĩnh khi lượt còn hợp lệ. Deadline 30 giây toàn lượt gồm discovery/backoff; timeout HTTP SDK theo thời gian còn lại; Axios 35 giây riêng chat.
- Chat không đọc DB canh tác, không lấy thời tiết trực tiếp và không có tools ghi/sửa/xóa. Server stateless với lịch sử do client gửi; không xác nhận quyền sở hữu của nội dung người dùng tự cung cấp. UI giữ RAM theo phiên, đổi phiên/logout xóa, reload mất lịch sử. Đóng/mở giữ các tin đã hoàn tất cùng phiên; đóng/reset vô hiệu response đang chờ và mở khóa đúng lượt. Retry không nhân đôi câu hỏi lỗi trong context.
- HTML/script không được thực thi, ảnh Markdown ngoài không tự tải. Chỉ liên kết nội bộ an toàn hoặc http/https/mailto; liên kết ngoài có noopener/noreferrer. Lỗi công khai và log không chứa raw provider message/status không hợp lệ, key/token/config.
- Hết deadline hoặc client ngắt kết nối: hủy signal SDK cả list/generate, xóa/đánh thức backoff; không khởi tạo generation, retry, model fallback hoặc log provider sau đó. UI hủy Axios khi đóng/reset/đổi phiên/unmount. SDK chỉ hủy phía client, không bảo đảm Gemini ngừng tính toán/tính phí. Nếu SDK phớt lờ hủy/timeout, giữ slot đến khi operation thực sự settle; số operation còn lại vẫn bị chặn bởi cap, có thể giảm khả dụng. QA mock SDK boundary, không xác minh mạng/provider thật hoặc chất lượng tư vấn.

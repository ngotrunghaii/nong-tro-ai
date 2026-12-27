# Hướng dẫn Triển khai (Deployment Guide)

Tài liệu này hướng dẫn cách cấu hình và triển khai Nông Trợ AI lên môi trường production thật.

## 1. Yêu cầu trước khi deploy
- Tài khoản MongoDB Atlas (Database).
- Tài khoản Cloudinary (Upload ảnh).
- Tài khoản OpenWeather (Dữ liệu thời tiết).
- Tài khoản Google Gemini (Dịch vụ AI).
- Node.js đáp ứng engines của package/lock và native binary theo OS/kiến trúc; bản cách ly đã kiểm dùng Node 24.20.0, npm 11.19.0 trên Windows x64. Backend có thể chạy trên Render/Railway với runtime phù hợp.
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
GOOGLE_CLIENT_ID=
```

## 3. Biến môi trường Frontend cần khai báo
Trên nền tảng hosting của Frontend (Vercel, Netlify,...), cần thêm biến môi trường:
```env
VITE_API_BASE_URL=https://<domain-cua-backend>/api
VITE_GOOGLE_CLIENT_ID=
```

### Đăng nhập Google
1. Trong Google Cloud Console, cấu hình màn hình đồng ý OAuth (External) với tên ứng dụng, email hỗ trợ và tên miền, rồi chuyển sang trạng thái phát hành.
2. Tạo OAuth Client ID loại **Web application**. Ở **Authorized JavaScript origins**, thêm địa chỉ gốc của frontend (đúng `https`, đúng `www`, không có đường dẫn). Khi phát triển, thêm `http://localhost` và `http://localhost:5173`. Không cần redirect URI.
3. Đặt cùng một Client ID vào `GOOGLE_CLIENT_ID` (backend) và `VITE_GOOGLE_CLIENT_ID` (frontend). Không dùng Client Secret.
4. Triển khai backend trước, sau đó build lại frontend vì biến `VITE_` được nhúng lúc build. Nếu thiếu biến frontend, nút Google bị ẩn; nếu thiếu biến backend, API Google trả 503.
5. Máy chủ backend cần truy cập được `https://www.googleapis.com` để tải khóa công khai.

## 4. Build command Frontend
Khi deploy frontend, sử dụng các lệnh sau:
- **Build Command:** `npm run build`
- **Output Directory:** `dist`

## 5. Start command Backend
Khi deploy backend, sử dụng lệnh sau:
- **Build Command:** `npm ci`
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

Nếu không nhận được email, xem log backend ở dòng `Reset email send/activation failed`: `ECONFIG` là thiếu biến `EMAIL_*`, `EAUTH` là sai tài khoản SMTP (Gmail cần Mật khẩu ứng dụng), `ETIMEDOUT`/`ESOCKET`/`ECONNREFUSED` thường là nhà cung cấp máy chủ chặn cổng SMTP. Dòng `Reset email disabled` nghĩa là `FRONTEND_URL` thiếu hoặc không phải HTTPS.

## 9. Cách kiểm tra upload ảnh
Đăng nhập, vào trang Cập nhật hồ sơ và tải lên avatar mới. Nếu tải lên thành công và ảnh hiển thị đúng, Cloudinary đã hoạt động bình thường.

## 10. Checklist sau deploy
- [ ] Truy cập trang chủ Frontend bằng HTTPS, không có lỗi màn hình trắng.
- [ ] Console của trình duyệt không có lỗi màu đỏ (như 404, CORS).
- [ ] `/api/health` trả về kết quả OK.
- [ ] Đăng ký / Đăng nhập hoạt động bình thường.
- [ ] Đăng nhập bằng một tài khoản Google thật trên máy tính và điện thoại thành công.
- [ ] Lấy dữ liệu thời tiết (Weather API) hoạt động bình thường.
- [ ] Chẩn đoán AI (Gemini API) phản hồi bình thường, không báo lỗi.
- [ ] Cập nhật hồ sơ và avatar (Cloudinary) thành công.
- [ ] Gửi yêu cầu quên mật khẩu, nhận được email, và đường link trỏ đúng về trang Frontend.
- [ ] Tải lại trang (F5/Reload) ở các route như `/overview` hoặc `/reports` không bị lỗi 404 (đã xử lý bằng `vercel.json`).
- [ ] Cài đặt thử PWA trên điện thoại / máy tính thành công.

## 10.1. VPS với Nginx và systemd

Backend production chạy bằng dịch vụ systemd `nongtro-backend`, không dùng PM2. Các lệnh dưới đây do người quản trị tự chạy; chưa được diễn tập trên VPS.

### Yêu cầu chung

- Triển khai backend trước, frontend ngay sau đó. Giao diện cũ không gửi `version` nên các thao tác sửa bị API mới từ chối cho đến khi người dùng tải bản giao diện mới.
- Node.js từ 20.19.0 trên VPS. Trên Vercel cần Node 20.19 trở lên hoặc 22.12 trở lên.
- Nginx: `client_max_body_size` ít nhất 30 MB (nhật ký có tối đa 5 ảnh, mỗi ảnh 5 MB); `proxy_read_timeout` ít nhất 60 giây, nên đặt `180s`; gửi `X-Forwarded-For` và `X-Forwarded-Proto`.
- Backend đặt `trust proxy = 1`, đúng với một lớp proxy. Nếu có thêm CDN phía trước, giới hạn tần suất sẽ tính theo địa chỉ của CDN. Không mở cổng Node ra Internet.
- Giới hạn tần suất và dung lượng ảnh nằm trong bộ nhớ từng tiến trình. Chỉ chạy một dịch vụ, một tiến trình Node; không chạy thêm PM2 song song.
- Dịch vụ phải đặt `Restart=always`. Khi gặp lỗi nghiêm trọng, `server.js` tự tắt với mã thoát 0; `Restart=on-failure` coi đó là tắt bình thường và **không khởi động lại**.
- Không chạy `backend/src/scripts/seedDemoData.js` trên production: script đặt lại mật khẩu cố định cho tài khoản mẫu.
- Không chạy `systemctl cat`, `systemctl show` không kèm `-p`, `printenv` hoặc đọc `/proc/<pid>/environ` rồi gửi kết quả cho người khác, vì có thể lộ thông tin xác thực.

### Bước 1. Đặt biến cho phiên SSH

Đặt lại mỗi khi mở phiên SSH mới. `NEW` là commit cần triển khai.

```bash
SVC=nongtro-backend
NEW=00cb951d80abd95bf6a77e454e5fbf61e3f82fd4
BE=$(systemctl show "$SVC" -p WorkingDirectory --value); echo "$BE"
PORT=5000
```

`BE` phải là thư mục chứa `package.json` của backend. Nếu trống hoặc sai thì dừng lại và tự đặt đúng đường dẫn. Sửa `PORT` nếu backend dùng cổng khác.

### Bước 2. Kiểm tra trước khi triển khai (chỉ đọc)

```bash
systemctl show "$SVC" -p ActiveState -p SubState -p UnitFileState -p NRestarts -p Restart -p User -p WorkingDirectory -p EnvironmentFiles -p StandardOutput -p ExecMainStartTimestamp
PID=$(systemctl show "$SVC" -p MainPID --value)
sudo "$(sudo readlink "/proc/$PID/exe")" -v
node -v; npm -v
sudo ss -ltnp | grep -E ":$PORT\b"
df -h /; free -h
cd "$BE"; stat -c 'chu so huu: %U' .; whoami
git rev-parse HEAD; git status -sb; git log -g -1 --format='lan doi ma gan nhat: %gd' --date=iso
sudo nginx -t
```

| Mục | Đạt khi |
|---|---|
| Dịch vụ | `active`, `running`, `enabled`; `NRestarts` không tăng |
| `Restart` | `always`; nếu khác thì xem Bước 3 |
| Node.js | Phiên bản dịch vụ đang dùng từ 20.19.0 và trùng với `node -v` |
| Cổng | Chỉ một tiến trình Node lắng nghe |
| Chủ sở hữu | Chạy `git` và `npm` bằng đúng tài khoản sở hữu thư mục |
| Git | Không có file đã theo dõi bị sửa. Nếu có thì dừng lại, không dùng `reset --hard` |
| Mã đang chạy | `ExecMainStartTimestamp` sau lần đổi mã gần nhất |

Kiểm tra biến môi trường, chỉ in số lượng, không in giá trị (`1` là có, `0` là thiếu, từ `2` là trùng). Nếu `EnvironmentFiles` ở trên có đường dẫn thì đặt `ENVF` theo đường dẫn đó.

```bash
ENVF="$BE/.env"
for v in NODE_ENV MONGODB_URI JWT_SECRET FRONTEND_URL GOOGLE_CLIENT_ID GEMINI_API_KEY OPENWEATHER_API_KEY CLOUDINARY_CLOUD_NAME CLOUDINARY_API_KEY CLOUDINARY_API_SECRET EMAIL_HOST EMAIL_PORT EMAIL_USER EMAIL_PASS EMAIL_FROM; do
  echo "$v: $(sudo grep -cE "^${v}=[\"']?[^\"'[:space:]]" "$ENVF")"
done
echo "bien khai bao trong unit: $(sudo systemctl show "$SVC" -p Environment --value | grep -c .)"
```

Biến khai báo trong unit hoặc `EnvironmentFile` được ưu tiên hơn `.env`. Không đổi `JWT_SECRET`, vì mọi người sẽ bị đăng xuất.

### Bước 3. Bảo đảm dịch vụ tự khởi động lại

Chỉ cần làm nếu `Restart` chưa phải `always`. Chạy `sudo systemctl edit "$SVC"`, thêm:

```ini
[Service]
Restart=always
RestartSec=5
```

Lưu lại, chạy `sudo systemctl daemon-reload`, rồi xem lại bằng `systemctl show "$SVC" -p Restart`. Có hiệu lực ngay, không cần khởi động lại backend.

### Bước 4. Ghi điểm quay lui và sao lưu

```bash
cd "$BE"; git rev-parse HEAD | tee ~/nongtro-commit-cu.txt
```

- Ghi lại bản production hiện tại trên Vercel và sao lưu `.env` ra nơi an toàn.
- Sao lưu MongoDB Atlas. Gói miễn phí không có sao lưu tự động nên cần `mongodump`:

```bash
umask 077; mkdir -p ~/backup-nongtro; T=$(date +%Y%m%d-%H%M)
sudo sed -nE 's/^MONGODB_URI=["'\'']?([^"'\'']*)["'\'']?$/uri: "\1"/p' "$ENVF" > ~/backup-nongtro/dump.yaml
mongodump --config="$HOME/backup-nongtro/dump.yaml" --gzip --archive="$HOME/backup-nongtro/db-$T.gz" 2> ~/backup-nongtro/dump-$T.log
echo "ma thoat: $?"; rm ~/backup-nongtro/dump.yaml
grep 'done dumping' ~/backup-nongtro/dump-$T.log
sha256sum ~/backup-nongtro/db-$T.gz
```

Đạt khi mã thoát là `0`, có đủ `users`, `cultivationareas`, `seasons`, `expenses`, `harvests`, `farminglogs`, và đã khôi phục thử thành công vào MongoDB trên máy cá nhân. Không khôi phục thử vào cụm production.

### Bước 5. Đẩy mã

1. Trên Vercel, tắt tự gán tên miền production (Auto-assign Custom Production Domains).
2. Đẩy nhánh `fix/production-qa-v2`, chưa đụng `main`. Trên GitHub, nhánh phải chứa commit `NEW`; commit đứng sau chỉ sửa tài liệu này, không đổi mã chạy.

### Bước 6. Cài thử ở thư mục riêng, backend cũ vẫn chạy

```bash
cd "$BE"; git fetch origin
git worktree add ~/nongtro-thu "$NEW"
cd ~/nongtro-thu/backend && npm ci --omit=dev && npm audit --omit=dev && node -e "import('sharp').then(()=>console.log('sharp OK'))"
```

Đạt khi hiện `found 0 vulnerabilities` và `sharp OK`. Không chạy server ở thư mục này. Xong thì dọn bằng `cd "$BE" && git worktree remove --force ~/nongtro-thu`.

### Bước 7. Cập nhật backend

Làm lúc ít người dùng. API ngừng hoạt động từ lệnh `stop` đến khi khởi động xong.

```bash
cd "$BE"; sudo systemctl stop "$SVC"
# Chạy lại lệnh sao lưu ở Bước 4 tại đây
git checkout --detach "$NEW" && npm ci --omit=dev && sudo systemctl start "$SVC"
```

Nếu `git checkout` hoặc `npm ci` lỗi, dịch vụ sẽ không khởi động: chuyển sang phần Quay lui.

### Bước 8. Kiểm tra backend

Chờ tối đa 30 giây để kết nối database.

```bash
systemctl show "$SVC" -p ActiveState -p SubState -p NRestarts
git -C "$BE" rev-parse HEAD
sudo journalctl -u "$SVC" --since "5 min ago" --no-pager -o cat | grep -oE 'MongoDB Connected|MongoDB Connection Error|Server is running|Reset email disabled'
curl -s https://api.nongtroai.id.vn/api/health; echo
curl -s -o /dev/null -w '%{http_code}\n' -X POST -H 'Content-Type: application/json' -d '{}' https://api.nongtroai.id.vn/api/auth/google
```

- Phải có `active`, `running` và `MongoDB Connected`. Chỉ `/api/health` báo OK thì chưa đủ, vì backend vẫn chạy khi mất database.
- Lệnh Google: `404` là mã cũ, `503` là thiếu `GOOGLE_CLIENT_ID`; mã `4xx` khác `404` là đạt.
- Nếu journal trống, xem `StandardOutput` ở Bước 2: log có thể đang ghi ra file.

### Bước 9. Cập nhật frontend ngay sau đó

1. Kiểm tra trên Vercel: `VITE_API_BASE_URL`, `VITE_GOOGLE_CLIENT_ID` (giống `GOOGLE_CLIENT_ID` của backend) và phiên bản Node.js.
2. Đưa nhánh vào `main`, chờ Vercel build xong rồi bấm **Promote**.
3. Mở `https://www.nongtroai.id.vn/privacy-policy` khi chưa đăng nhập, rồi làm checklist ở mục 10.
4. Theo dõi 30 phút bằng `systemctl show "$SVC" -p NRestarts -p MemoryCurrent`.

### Quay lui

Dùng khi dịch vụ `failed` hoặc `NRestarts` tăng liên tục, không kết nối được database, không đăng nhập hoặc không lưu được dữ liệu.

```bash
cd "$BE"; sudo systemctl stop "$SVC"; sudo systemctl reset-failed "$SVC"
git checkout --detach "$(cat ~/nongtro-commit-cu.txt)" && npm ci --omit=dev && sudo systemctl start "$SVC"
curl -s "http://127.0.0.1:$PORT/api/health"
```

- Nếu frontend đã đổi, dùng **Instant Rollback** trên Vercel để lùi cả hai phía.
- Sau bản phát hành thông báo (mục 10.2), **không** quay về thẳng `a0686bb`; dùng bản quay lui ở mục 10.2.
- Không cần khôi phục database khi lùi mã. Chỉ khôi phục nếu dữ liệu hỏng, vì sẽ mất bản ghi mới.
- Tài khoản tạo bằng Google mà chưa có mật khẩu không đăng nhập được trên bản cũ.

## 10.2. Phát hành PWA và thông báo phản hồi

Làm theo mục 10.1 với các khác biệt sau. Bản đang chạy trước khi phát hành là `a0686bb`.

### Biến cho bản này

```bash
SVC=nongtro-backend
PORT=5000
BE=$(systemctl show "$SVC" -p WorkingDirectory --value); echo "$BE"
SAFE=e65bbd3efae16492e37164650edbe8f40f324102
cd "$BE"; git fetch origin
NEW=$(git rev-parse origin/integration/pwa-notifications); echo "$NEW"
git cat-file -t "$SAFE"
```

- `NEW` phải trùng commit đã duyệt trong báo cáo. Khác thì dừng lại.
- Lệnh cuối phải in `commit`. Nếu báo lỗi thì nhánh `rollback/a0686bb-safe` chưa có trên GitHub: chưa có đường quay lui an toàn nên **chưa triển khai**.

### Triển khai

1. Làm Bước 2, 4, 6, 7 và 8 của mục 10.1. Không có biến môi trường mới, `package-lock.json` không đổi, không cần migration.
2. Khi khởi động, backend tự tạo hai chỉ mục không unique trên `feedbacks`: `user_1_repliedAt_-1` và `createdAt_-1`. Xem trong Atlas: Collections → `feedbacks` → Indexes.
3. Kiểm tra API mới. `401` là đúng, `404` là vẫn chạy mã cũ:

```bash
curl -s -o /dev/null -w '%{http_code}\n' https://api.nongtroai.id.vn/api/notifications
```

4. Giao diện cũ chạy bình thường với backend mới, nên có thể kiểm tra backend trước rồi mới đưa vào `main`. Đẩy `main` sẽ phát hành giao diện trên Vercel.

### Quay lui

- **Chỉ giao diện lỗi:** dùng Instant Rollback trên Vercel, giữ nguyên backend mới. Không ảnh hưởng dữ liệu.
- **Backend lỗi:** lùi giao diện trước nếu đã phát hành, rồi chạy bản quay lui:

```bash
cd "$BE"; sudo systemctl stop "$SVC"; sudo systemctl reset-failed "$SVC"
git checkout --detach "$SAFE" && npm ci --omit=dev && sudo systemctl start "$SVC"
curl -s "http://127.0.0.1:$PORT/api/health"
```

- `SAFE` là `a0686bb` cộng một thay đổi trong `backend/src/models/Feedback.js`. Bản `a0686bb` gốc trả kèm `seenByAdmins`, `repliedAt`, `replySeenAt` trong API phản hồi.
- Không xóa ba trường trên, không xóa hai chỉ mục, không khôi phục database. Khi nâng cấp lại, trạng thái đã đọc giữ nguyên.
- Phản hồi gửi hoặc trả lời trong lúc chạy bản quay lui vẫn được lưu, nhưng không tạo thông báo sau khi nâng cấp lại. Hãy xem trong trang Phản hồi người dùng.
- Nâng cấp lại: đặt `NEW` rồi làm Bước 7 và 8.

## 11. Bàn giao logger và dependency từ HEAD 118d2993 (2026-10-21)

### Request log an toàn

- `backend/src/middleware/requestLogger.js` thay Morgan dev bằng JSON chỉ gồm method, route template an toàn, status và durationMs. Logger chạy trước CORS/body parser để ghi cả nhánh lỗi sớm.
- Không ghi URL đầu vào, query, giá trị params, body hoặc headers; token reset kể cả mã hóa, OTP, password và Authorization không được đưa vào request log. Route không xác định dùng nhãn an toàn; không cam kết bộ lọc này bảo vệ mọi logger khác hoặc log reverse proxy/hosting.
- Marker tổng hợp được kiểm trên stdout/stderr thô của ứng dụng, không chỉ che đầu ra QA; giữ các runtime FAIL trước sửa.

### Dependency và audit đã đối chiếu

- Backend: chỉ vá lock follow-redirects 1.16.0 → 1.16.1 trong vòng này. Production: 0 advisory. Dev: còn 4 package high (nodemon, chokidar, braces, brace-expansion), từ 7 advisory duy nhất; chưa thay nodemon hoặc tự áp dụng audit fix.
- Sáu advisory brace-expansion: GHSA-3jxr-9vmj-r5cp, GHSA-mh99-v99m-4gvg, GHSA-rgw5-rvv9-x895, GHSA-q2hr-2g5m-vwhr, GHSA-qhr7-859c-m2p7, GHSA-6j4f-fj2g-mc7p. Advisory braces: GHSA-vfj7-8cjw-p6xm. Đây là nhánh công cụ dev; không cộng số package thành số advisory.
- Frontend: Axios 1.20.0; react-router/react-router-dom 7.18.2; Vite 8.1.6; Sharp 0.35.5; follow-redirects 1.16.1. Các bản vá gián tiếp: DOMPurify 3.4.16, PostCSS 8.5.23, nanoid 3.3.18, source-map-js 1.2.2, Browserslist 4.28.7, baseline-browser-mapping 2.11.0, fast-uri 3.1.8; mọi bản sao brace-expansion lên 1.1.21/2.1.7/5.0.12 theo range cha.
- Closure cần thiết gồm Rolldown/native bindings 1.1.5, @oxc-project/types 0.139.0, Sharp native 0.35.5/libvips package 1.3.4 và các dependency WASM theo ràng buộc cha. Lock cuối không có override thường trực, không thêm dependency gián tiếp thành trực tiếp; npm ci không đổi lock.
- Bỏ XLSX 0.18.5 vì không có import sử dụng trong app, script hoặc QA; export giữ ExcelJS 4.4.0. Điều kiện chia chunk chứa chuỗi xlsx không phải import thư viện.
- Frontend production và audit toàn cây cùng còn 2 package moderate (ExcelJS → uuid 8.3.2), từ 1 advisory [GHSA-w5hq-g745-h8pq](https://github.com/uuidjs/uuid/security/advisories/GHSA-w5hq-g745-h8pq); không có advisory bổ sung trong cây dev, không còn high/critical frontend ở lần kiểm này.
- Bản vá uuid 11.1.1 nằm ngoài range ^8.3.0 của ExcelJS 4.4.0; chưa có bản cha phát hành tương thích được chọn. Không ép override khác major hoặc hạ ExcelJS để đưa audit về 0. Advisory liên quan v3/v5/v6 với buffer; mã ExcelJS đã rà chỉ import v4. Hiện chưa thấy đường gọi bị ảnh hưởng trong export ứng dụng, không kết luận tuyệt đối không khai thác được; cần đánh giá lại khi dependency/đường dùng thay đổi.

### Chạy lại trong QA cách ly

- Công cụ đã kiểm: Node 24.20.0, npm 11.19.0, Windows x64, Playwright 1.64.0/Chromium 156.0.8078.4. Cài theo lock bằng npm ci tại backend, frontend và qa/browser; kiểm engines/peer và native binary theo OS/kiến trúc trước khi dùng môi trường khác.
- Bốn module mới tái sử dụng guard trước import, MongoDB QA riêng và các module SMTP/SDK/PWA đã tracked; không nạp .env*, không gọi provider thật. Build của deploy-check/pwa-run dùng envFile:false và server loopback riêng.
- Chạy từ gốc repo:
  - `node qa/diagnosis-check/request-log-check.cjs`
  - `node qa/diagnosis-check/http-redirect-check.cjs`
  - `node qa/diagnosis-check/frontend-image-scripts.cjs`
  - `node qa/diagnosis-check/deploy-check.cjs`
  - `node qa/diagnosis-check/pwa-run.cjs`
  - `node qa/diagnosis-check/dependency-sdk.cjs` khi kiểm lại boundary SDK/HTTP backend.
- MongoDB/Chromium là công cụ cài ngoài mã nguồn; không đưa executable/node_modules vào Git. Harness còn đường dẫn máy cố định D:/nong-tro-ai cho MongoDB QA/Git fallback và cần Git object 8c4825d cho cấu hình PWA legacy; chưa sửa cơ chế cấu hình binary trong vòng này. Không trỏ harness vào DB thật.
- Lượt frontend cuối: 66 ID duy nhất, 64 PASS, 0 FAIL, 1 BLOCKED, 1 NOT RUN (HTTP 12, ảnh 3, tích hợp build 27, PWA 22 PASS + 1 BLOCKED + 1 NOT RUN). Giữ assertion HTTP-FRONTEND-AXIOS; nguồn runner khớp snapshot kiểm chứng. Logger độc lập 12 PASS và boundary SDK 7 PASS đã có bằng chứng ở lượt trước, không cộng các lượt chạy lặp thành ca mới.
- File Excel/PDF tải thật, login/đổi phiên/điều hướng, Sharp/script ảnh và PWA update/cache đã kiểm; không pageerror hoặc request ngoài contract trong lượt tích hợp cuối. Runtime/build/file tải/ảnh bằng chứng giữ ngoài tập commit.
- PWA-NO-BACKGROUND-SYNC vẫn BLOCKED do Chromium báo Background Sync is disabled.; PWA-NATIVE-OS-INSTALL vẫn NOT RUN vì chưa cài/khởi chạy qua OS. Xem ARCHITECTURE mục 6; không chuyển hai ca thành PASS, không tuyên bố đã kiểm hosting/thiết bị/dịch vụ thật hoặc đủ điều kiện deploy production.

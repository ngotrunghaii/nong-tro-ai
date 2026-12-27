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

> Bản phát hành PWA và thông báo: dùng mục 10.2, đã đủ các bước.

### Bước 1. Đặt biến cho phiên SSH

Chạy khối ở mục 10.2, Bước 1 (SSH cổng 24700), rồi đặt `NEW` là mã đầy đủ của commit cần triển khai:

```bash
NEW=00cb951d80abd95bf6a77e454e5fbf61e3f82fd4
```

Node.js và npm nằm trong môi trường của tài khoản `nongtro`, nên mọi lệnh `git`, `node`, `npm` phải chạy qua `as_app`.

### Bước 2. Kiểm tra trước khi triển khai (chỉ đọc)

```bash
systemctl show "$SVC" -p ActiveState -p SubState -p UnitFileState -p NRestarts -p Restart -p User -p WorkingDirectory -p EnvironmentFiles -p StandardOutput -p ExecMainStartTimestamp
PID=$(systemctl show "$SVC" -p MainPID --value)
sudo "$(sudo readlink "/proc/$PID/exe")" -v
sudo ss -ltnp | grep -E ":$PORT\b"
df -h /; free -h
sudo stat -c 'chu so huu: %U' "$BE"
as_app git -C "$BE" rev-parse HEAD; as_app git -C "$BE" status -sb; as_app git -C "$BE" log -g -1 --format='lan doi ma gan nhat: %gd' --date=iso
sudo nginx -t
```

| Mục | Đạt khi |
|---|---|
| Dịch vụ | `active`, `running`, `enabled`; `NRestarts` không tăng |
| `Restart` | `always`; nếu khác thì xem Bước 3 |
| Node.js | Phiên bản dịch vụ đang dùng từ 20.19.0 và trùng với `as_app node -v` |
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
as_app git -C "$BE" rev-parse HEAD | tee ~/nongtro-commit-cu.txt
```

- Ghi lại bản production hiện tại trên Vercel và sao lưu `.env` ra nơi an toàn.
- Sao lưu MongoDB Atlas và khôi phục thử theo mục 10.2, Bước 5. Không khôi phục thử vào cụm production.

### Bước 5. Đẩy mã

1. Trên Vercel, tắt tự gán tên miền production (Auto-assign Custom Production Domains).
2. Đẩy nhánh `fix/production-qa-v2`, chưa đụng `main`. Trên GitHub, nhánh phải chứa commit `NEW`; commit đứng sau chỉ sửa tài liệu này, không đổi mã chạy.

### Bước 6. Cài thử ở thư mục riêng, backend cũ vẫn chạy

```bash
as_app git -C "$BE" fetch origin
as_app git -C "$BE" worktree add /home/nongtro/nongtro-thu "$NEW"
as_app bash -c 'cd /home/nongtro/nongtro-thu/backend && npm ci --omit=dev && npm audit --omit=dev && node -e "import(\"sharp\").then(()=>console.log(\"sharp OK\"))"'
```

Đạt khi hiện `found 0 vulnerabilities` và `sharp OK`. Không chạy server ở thư mục này. Xong thì dọn bằng `as_app git -C "$BE" worktree remove --force /home/nongtro/nongtro-thu`.

### Bước 7. Cập nhật backend

Làm lúc ít người dùng. API ngừng hoạt động từ lệnh `stop` đến khi khởi động xong.

```bash
sao_luu && doi_ma "$NEW" && sudo systemctl stop "$SVC" && as_app bash -c "cd '$BE' && npm ci --omit=dev" && sudo systemctl start "$SVC"
```

Nếu sao lưu hoặc đổi mã lỗi, bản cũ vẫn chạy. Nếu `npm ci` lỗi, dịch vụ không khởi động và Nginx trả 502: chuyển ngay sang phần Quay lui. Khi `package-lock.json` không đổi thì không cần dừng dịch vụ và không cần `npm`, làm như mục 10.2.

### Bước 8. Kiểm tra backend

Chờ tối đa 30 giây để kết nối database.

```bash
systemctl show "$SVC" -p ActiveState -p SubState -p NRestarts
as_app git -C "$BE" rev-parse HEAD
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
doi_ma "$(cat ~/nongtro-commit-cu.txt)" && sudo systemctl stop "$SVC" && as_app bash -c "cd '$BE' && npm ci --omit=dev" && { sudo systemctl reset-failed "$SVC"; sudo systemctl start "$SVC" && wait_up; }
curl -s "http://127.0.0.1:$PORT/api/health"
```

- Nếu frontend đã đổi, dùng **Instant Rollback** trên Vercel để lùi cả hai phía.
- Sau bản phát hành thông báo (mục 10.2), **không** quay về thẳng `a0686bb`; dùng bản quay lui ở mục 10.2.
- Không cần khôi phục database khi lùi mã. Chỉ khôi phục nếu dữ liệu hỏng, vì sẽ mất bản ghi mới.
- Tài khoản tạo bằng Google mà chưa có mật khẩu không đăng nhập được trên bản cũ.

## 10.2. Phát hành PWA và thông báo phản hồi

Mục này đủ để triển khai, không cần đọc kèm mục 10.1. Người quản trị tự chạy từng khối lệnh. **Khối nào không đạt thì dừng lại.** Đến hết Bước 5, bản đang chạy chưa bị thay đổi gì.

| Phiên bản | Commit |
|---|---|
| Đang chạy | `a0686bb57b2801bb1fb876cfea5f6193971fde2d` |
| Bản mới (nhánh `integration/pwa-notifications`) | `da63a22697570be6335bb87cb3fe6198185d5876` |
| Bản quay lui (nhánh `rollback/a0686bb-safe`) | `e65bbd3efae16492e37164650edbe8f40f324102` |

Hai lỗi cần tránh:

- **`npm: command not found`:** Node.js và npm chỉ có trong môi trường của tài khoản `nongtro`. Thư viện của ba phiên bản trên giống hệt nhau, nên lần này **không chạy `npm ci`**. Lệnh `git` và `node` chạy qua `as_app`. Đường dẫn Node.js được ghi lại để dùng cả khi backend đã ngừng.
- **HTTP 502:** Nginx trả 502 khi không có gì lắng nghe ở cổng 10000. Vì vậy đổi mã trong lúc bản cũ vẫn chạy, rồi mới khởi động lại một lần. Đổi mã không thành công thì không khởi động lại. Backend chỉ mở cổng sau khi kết nối xong database, nên có thể có 502 trong vài giây; nếu database không kết nối được, thời gian này kéo dài khoảng 30 giây.

### Bước 1. Đặt biến (làm lại mỗi khi mở phiên SSH mới)

SSH dùng cổng 24700: `ssh -p 24700 TAI_KHOAN@DIA_CHI_VPS`. Dùng tài khoản có quyền `sudo`. Lần đầu làm khi dịch vụ đang chạy. Chạy `sudo -v` riêng và nhập mật khẩu trước khi dán khối dưới.

```bash
cd /
SVC=nongtro-backend
PORT=10000
BE=/home/nongtro/nong-tro-ai/backend
OLD=a0686bb57b2801bb1fb876cfea5f6193971fde2d
NEW=da63a22697570be6335bb87cb3fe6198185d5876
SAFE=e65bbd3efae16492e37164650edbe8f40f324102

# Tim Node.js: tien trinh dang chay, duong dan da ghi lan truoc, cau hinh dich vu, moi truong cua nongtro
find_node() {
  local d pid; pid=$(systemctl show "$SVC" -p MainPID --value)
  for d in \
    "$([ "${pid:-0}" -gt 0 ] && dirname "$(sudo readlink "/proc/$pid/exe")")" \
    "$(cat ~/nongtro-node-bin 2>/dev/null)" \
    "$(systemctl show "$SVC" -p ExecStart --value | grep -oE 'path=[^ ;]+' | head -1 | cut -d= -f2 | xargs -r dirname)" \
    "$(sudo -H -u nongtro bash -lc '[ -s "$HOME/.nvm/nvm.sh" ] && . "$HOME/.nvm/nvm.sh"; dirname "$(command -v node)"' 2>/dev/null </dev/null | tail -1)"
  do [ -n "$d" ] && sudo test -x "$d/node" && { echo "$d"; return 0; }; done
  return 1
}
as_app() { sudo -H -u nongtro env PATH="${NODE_BIN:+$NODE_BIN:}/usr/local/bin:/usr/bin:/bin" "$@"; }
code() { curl -s -o /dev/null -m 15 -w '%{http_code}\n' "$@"; }
wait_up() { for i in $(seq 1 60); do [ "$(code "http://127.0.0.1:$PORT/api/health")" = 200 ] && { echo "DA CHAY sau $i lan thu"; return 0; }; sleep 1; done; echo "CHUA CHAY"; return 1; }

# Chi bao thanh cong khi HEAD dung commit va khong co file nao bi sua
doi_ma() {
  as_app git -C "$BE" checkout --detach "$1" && [ "$(as_app git -C "$BE" rev-parse HEAD)" = "$1" ] && as_app git -C "$BE" diff --quiet HEAD && { echo "DA DOI MA"; return 0; }
  echo "DOI MA THAT BAI: khong khoi dong lai dich vu"; return 1
}

# Dang nhap roi doc du lieu; chi in ma HTTP va so ban ghi, khong in token hay noi dung
doc_api() {
  local e p; read -rp 'Email: ' e; read -rsp 'Mat khau: ' p; echo
  printf '%s\n%s\n' "$e" "$p" | as_app env API="http://127.0.0.1:$PORT/api" node -e '
    const [email, password] = require("fs").readFileSync(0, "utf8").split("\n"), B = process.env.API;
    (async () => {
      const l = await fetch(B + "/auth/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email, password }) });
      const t = (await l.json().catch(() => ({}))).data?.token;
      console.log("dang nhap", l.status);
      if (!t) return;
      for (const u of ["/cultivation-areas", "/feedback/my-feedback", "/notifications"]) {
        const r = await fetch(B + u, { headers: { authorization: "Bearer " + t } }), d = (await r.json().catch(() => ({}))).data;
        const n = Array.isArray(d) ? d.length : d?.pagination?.total ?? d?.pagination?.totalItems ?? d?.items?.length;
        console.log(u, r.status, n === undefined ? "" : n + " ban ghi");
      }
    })().catch((e) => console.log("LOI", e.message));'
}

NODE_BIN=$(find_node) && echo "$NODE_BIN" | tee ~/nongtro-node-bin
as_app node -v; as_app npm -v
```

Đạt khi in ra thư mục Node.js và hai phiên bản. Đường dẫn được lưu ở `~/nongtro-node-bin`, nên khối này vẫn chạy được khi backend đã ngừng.

### Bước 2. Kiểm tra hiện trạng (chỉ đọc)

```bash
systemctl show "$SVC" -p ActiveState -p SubState -p UnitFileState -p NRestarts -p Restart -p User -p WorkingDirectory -p NeedDaemonReload -p ExecMainStartTimestamp
sudo ss -ltnp | grep ":$PORT "
sudo grep -rhE '^\s*proxy_pass' /etc/nginx/sites-enabled /etc/nginx/conf.d; sudo nginx -t
sudo stat -c '.env sua lan cuoi: %y' "$BE/.env"
systemctl show "$SVC" -p EnvironmentFiles
echo "MONGODB_URI: trong .env $(sudo grep -c '^MONGODB_URI=' "$BE/.env"), trong unit $(sudo systemctl show "$SVC" -p Environment --value | grep -c MONGODB_URI)"
as_app git -C "$BE" rev-parse HEAD
as_app git -C "$BE" status --short --untracked-files=no
code "http://127.0.0.1:$PORT/api/health"; code https://api.nongtroai.id.vn/api/health
df -h /home; free -h
```

| Mục | Đạt khi |
|---|---|
| Dịch vụ | `active`, `running`, `enabled`; `User=nongtro`; `WorkingDirectory` đúng là `BE` |
| `Restart` | `always`. Nếu khác, làm Bước 3 ở mục 10.1 trước |
| `NeedDaemonReload` | `no` |
| `.env` | Sửa lần cuối **trước** `ExecMainStartTimestamp`. Nếu sau, lần khởi động lại sẽ nạp giá trị chưa từng chạy thử |
| `MONGODB_URI` | `trong .env 1, trong unit 0`; `EnvironmentFiles` trống hoặc là chính `.env` này. Nếu khác, Bước 5 có thể sao lưu nhầm database: dừng lại |
| Cổng | Đúng một tiến trình `node` ở cổng 10000; `proxy_pass` trỏ về cổng 10000 |
| Mã | `HEAD` là `a0686bb…`; lệnh `status` không in gì |
| API | Cả hai địa chỉ trả `200` |

Rồi chạy riêng lệnh dưới, đăng nhập bằng một tài khoản nông hộ của chính bạn có mật khẩu và có dữ liệu. **Ghi lại số bản ghi** để so ở Bước 7.

```bash
doc_api
```

Đạt khi `dang nhap 200`, hai đường dẫn đầu `200` kèm số bản ghi, `/notifications 404` (bản cũ chưa có).

### Bước 3. Tải mã mới về, chưa áp dụng

```bash
as_app git -C "$BE" fetch origin
for c in "$NEW" "$SAFE"; do as_app git -C "$BE" cat-file -t "$c"; done
for c in "$NEW" "$SAFE"; do as_app git -C "$BE" diff --quiet "$OLD" "$c" -- package.json package-lock.json && echo "THU VIEN KHONG DOI"; done
```

Đạt khi có hai dòng `commit` và hai dòng `THU VIEN KHONG DOI`. Nếu thiếu dòng nào thì dừng lại. Nhánh `integration/pwa-notifications` có thêm commit chỉ sửa tài liệu sau `NEW`; vẫn triển khai đúng `NEW`.

### Bước 4. Chạy thử hai bản, cách ly hoàn toàn với production

Mỗi bản chạy trong thư mục riêng và trong **không gian mạng riêng của Linux, chỉ có địa chỉ nội bộ**: không ra được Internet, Atlas hay backend đang chạy. Ngoài ra, bản chạy thử không có `.env`, không nhận biến môi trường nào của phiên SSH và không có địa chỉ database.

```bash
try_run() {
  local d=/home/nongtro/nongtro-thu
  as_app git -C "$BE" worktree add --detach "$d" "$1" >/dev/null 2>&1 || { echo "KHONG TAO DUOC $d"; return 1; }
  if sudo test -e "$d/backend/.env"; then echo "CO FILE .env: khong chay thu"
  else
    as_app ln -s "$BE/node_modules" "$d/backend/node_modules"
    sudo unshare --net bash -c '
      ip link set lo up || exit 1
      c() { curl -s -o /dev/null -m 5 -w "%{http_code}" "$1"; }
      cd "$1/backend" || exit 1
      runuser -u nongtro -- env -i PATH="$2:/usr/bin:/bin" PORT=10099 MONGODB_URI= JWT_SECRET=chay-thu timeout 20 node src/server.js >/dev/null 2>&1 &
      sleep 12
      echo "mang ngoai $(c https://api.nongtroai.id.vn/api/health)  health $(c http://127.0.0.1:10099/api/health)  thong bao $(c http://127.0.0.1:10099/api/notifications)"
      wait' _ "$d" "$NODE_BIN"
    as_app rm "$d/backend/node_modules"
  fi
  as_app git -C "$BE" worktree remove --force "$d"
}
try_run "$NEW"; try_run "$SAFE"
```

Đạt khi in đúng hai dòng:

- Bản mới: `mang ngoai 000  health 200  thong bao 401`
- Bản quay lui: `mang ngoai 000  health 200  thong bao 404`

`mang ngoai` khác `000` nghĩa là chưa cách ly: dừng lại. Nếu VPS không cho phép `unshare`, backend thử không được khởi động; không bỏ `unshare` để chạy tiếp.

### Bước 5. Sao lưu và khôi phục thử

**5a. Sao lưu trên VPS.** Gói Atlas miễn phí không có sao lưu tự động. Kiểm tra `mongodump --version` trước; nếu chưa có, xem cuối bước này.

`mongodump` đọc từng bộ sưu tập ở các thời điểm hơi khác nhau. Để chắc chắn bản sao nhất quán, hàm dưới sao lưu liên tiếp cho đến khi **hai lần giống hệt nhau từng byte**, tức là không có gì được ghi ở giữa hai lần.

```bash
sao_luu() (
  umask 077; D="$HOME/backup-nongtro"; T=$(date +%Y%m%d-%H%M%S)
  L=; C=; trap '[ -n "$C" ] && rm -f "$C"; [ -n "$L" ] && rm -rf "${L:?}"' EXIT; trap 'exit 1' INT TERM HUP
  mkdir -p "$D" && chmod 700 "$D" && L=$(mktemp -d "$D/tam.XXXXXX") && C=$(mktemp /dev/shm/nongtro.XXXXXX) || { echo "KHONG TAO DUOC FILE TAM"; exit 1; }
  sudo sed -nE 's/^MONGODB_URI=["'\'']?([^"'\'']*)["'\'']?\s*$/uri: "\1"/p' "$BE/.env" > "$C"
  [ "$(wc -l < "$C")" = 1 ] || { echo "KHONG DOC DUOC MONGODB_URI"; exit 1; }
  dump() {
    rm -rf "${L:?}/${1:?}"; mkdir "$L/$1"
    timeout 600 mongodump --config="$C" --out="$L/$1/dump" 2> "$L/$1.log" || { echo "MONGODUMP LOI"; tail -3 "$L/$1.log" | sed -E 's#mongodb(\+srv)?://[^ ]+#[da an]#g; s#[A-Za-z0-9.-]+\.mongodb\.net#[da an]#g'; exit 1; }
    (cd "$L/$1" && find dump -type f | LC_ALL=C sort | xargs -d '\n' sha256sum > SHA256SUMS)
  }
  dump a; truoc=a; sau=b
  for n in 1 2 3 4 5; do
    dump $sau
    if cmp -s "$L/a/SHA256SUMS" "$L/b/SHA256SUMS"; then
      sed -nE 's/.*done dumping `?([^ `]+)`? \(([0-9]+) document.*/\1 \2/p' "$L/$sau.log" | sort | tee "$L/$sau/SO_BAN_GHI"
      awk '{s+=$2} END {print "TONG BAN GHI:", s}' "$L/$sau/SO_BAN_GHI"
      tar -czf "$D/db-$T.tgz" -C "$L/$sau" . && gzip -t "$D/db-$T.tgz" || { echo "NEN LOI"; exit 1; }
      echo "NHAT QUAN: hai lan sao luu giong het nhau"; ls -lh "$D/db-$T.tgz"; sha256sum "$D/db-$T.tgz"; exit 0
    fi
    echo "lan $n: du lieu vua thay doi, cho 5 giay roi sao luu lai"; sleep 5; x=$truoc; truoc=$sau; sau=$x
  done
  echo "CHUA NHAT QUAN: du lieu dang duoc ghi lien tuc, khong tao ban sao luu"; exit 1
)
sao_luu
```

Đạt khi hiện `NHAT QUAN` và danh sách có đủ `users`, `cultivationareas`, `seasons`, `expenses`, `harvests`, `farminglogs`, `feedbacks`. Ghi lại **tên file** và mã `sha256`. Nếu hiện `CHUA NHAT QUAN`, chạy lại lúc ít người dùng hơn. Nếu không kết nối được database, hàm tự dừng sau tối đa 10 phút.

Bảo vệ thông tin kết nối: địa chỉ database chỉ nằm trong một file tạm trên RAM, chỉ bạn đọc được, và bị xóa khi hàm kết thúc. Nó không xuất hiện trên màn hình, trong lịch sử lệnh, danh sách tiến trình hay file sao lưu. Khi kết nối lỗi, `mongodump` in cả chuỗi kết nối kèm mật khẩu; hàm đã che phần này, nên không chạy `mongodump` trực tiếp để dò lỗi và không dùng `set -x`. Bản sao lưu chứa dữ liệu thật của người dùng, không gửi cho người khác.

**5b. Khôi phục thử trên máy Windows cá nhân, không bao giờ trên Atlas.** Cần `mongodump.exe` và `mongorestore.exe` trong bộ [MongoDB Database Tools cho Windows](https://fastdl.mongodb.org/tools/db/mongodb-database-tools-windows-x86_64-100.14.0.zip). Mở PowerShell, thay các giá trị ở đầu khối:

```powershell
$May = 'TAI_KHOAN@DIA_CHI_VPS'
$File = 'TEN_FILE.tgz'
$Ma = 'MA_SHA256'
$Tools = 'THU_MUC_TOOLS\bin'
$Mongod = 'C:\Program Files\MongoDB\Server\9.0\bin\mongod.exe'
& {
  $ErrorActionPreference = 'Stop'
  $T = 'D:\khoi-phuc-thu-' + (Get-Date -Format 'yyyyMMdd-HHmmss')
  if (Test-Path $T) { throw "Da co $T" }
  if (Get-NetTCPConnection -LocalPort 27099 -State Listen -ErrorAction SilentlyContinue) { throw 'Cong 27099 dang duoc dung' }
  New-Item -ItemType Directory "$T\data", "$T\goc", "$T\lai" | Out-Null
  icacls $T /inheritance:r /grant:r "$(whoami):(OI)(CI)F" | Out-Null
  scp -P 24700 "${May}:backup-nongtro/$File" "$T\db.tgz"
  if ((Get-FileHash "$T\db.tgz" -Algorithm SHA256).Hash -ne $Ma) { throw 'Sai ma SHA256' }
  & "$env:SystemRoot\System32\tar.exe" -xzf "$T\db.tgz" -C "$T\goc"
  if ($LASTEXITCODE) { throw 'Giai nen loi' }
  $db = Start-Process -PassThru -WindowStyle Hidden $Mongod "--dbpath `"$T\data`" --port 27099 --bind_ip 127.0.0.1"
  try {
    $ok = $false
    foreach ($i in 1..30) { Start-Sleep 1; if ((Get-NetTCPConnection -LocalPort 27099 -State Listen -ErrorAction SilentlyContinue).OwningProcess -eq $db.Id) { $ok = $true; break } }
    if (-not $ok) { throw 'mongod tam khong khoi dong' }
    & "$Tools\mongorestore.exe" --quiet --uri 'mongodb://127.0.0.1:27099' --stopOnError --nsExclude 'admin.*' --dir "$T\goc\dump"
    if ($LASTEXITCODE) { throw 'Khoi phuc loi' }
    & "$Tools\mongodump.exe" --quiet --uri 'mongodb://127.0.0.1:27099' --out "$T\lai"
    if ($LASTEXITCODE) { throw 'Doc lai loi' }
    $n = 0; $sai = 0
    foreach ($f in Get-ChildItem "$T\goc\dump" -Recurse -Filter *.bson | Where-Object { $_.Directory.Name -ne 'admin' }) {
      $g = Join-Path "$T\lai" (Join-Path $f.Directory.Name $f.Name); $n++
      $a, $b = $f.FullName, $g | ForEach-Object { ((Get-Content ($_ -replace '\.bson$', '.metadata.json') -Raw | ConvertFrom-Json).indexes.name | Sort-Object) -join ',' }
      if ((Get-FileHash $f.FullName).Hash -ne (Get-FileHash $g).Hash -or $a -ne $b) { $sai++; "KHAC: $($f.BaseName)" }
    }
    Get-Content "$T\goc\SO_BAN_GHI"
    if ($n -gt 0 -and $sai -eq 0) { "KHOI PHUC DAT: $n bo suu tap khop tung byte, du chi muc. Thu muc: $T" } else { "KHONG DAT: $sai/$n bo suu tap khac" }
  } finally { if (-not $db.HasExited) { Stop-Process -Id $db.Id } }
}
```

Đạt khi dòng cuối là `KHOI PHUC DAT`. Mỗi lần chạy tạo một thư mục mới theo ngày giờ, và chỉ khôi phục vào đúng tiến trình MongoDB vừa mở, nên không trộn với dữ liệu có sẵn. Thư mục này chứa dữ liệu thật: chỉ tài khoản Windows của bạn mở được, xóa khi không cần nữa.

**Nếu VPS chưa có `mongodump`:** tải bản không cần cài đặt, dùng `ubuntu2404` thay cho `ubuntu2204` nếu VPS chạy Ubuntu 24.04 (xem bằng `lsb_release -rs`). Nếu VPS dùng chip ARM thì thay `x86_64` bằng `arm64`.

```bash
mkdir -p ~/mongo-tools
curl -fsSL https://fastdl.mongodb.org/tools/db/mongodb-database-tools-ubuntu2204-x86_64-100.14.0.tgz | tar -xz -C ~/mongo-tools --strip-components=1
export PATH="$HOME/mongo-tools/bin:$PATH"; mongodump --version
```

### Bước 6. Triển khai

Làm lúc ít người dùng, sau khi Bước 1 đến 5 đều đạt.

```bash
doi_ma "$NEW" && sudo systemctl restart "$SVC" && wait_up
```

Nếu hiện `DOI MA THAT BAI`, dịch vụ không bị khởi động lại và bản cũ vẫn chạy; xem phần Đổi mã thất bại. `DA CHAY` chưa đủ để kết luận: backend vẫn mở cổng khi mất database, nên phải làm tiếp Bước 7. Nếu hiện `CHUA CHAY`, làm ngay phần Quay lui.

### Bước 7. Kiểm tra sau triển khai

```bash
systemctl show "$SVC" -p ActiveState -p SubState -p NRestarts
echo "ma chua dang nhap (401):  $(code http://127.0.0.1:$PORT/api/notifications)"
echo "database tra loi (401):   $(code -X POST -H 'Content-Type: application/json' -d '{"email":"kiem-tra@example.invalid","password":"sai-mat-khau"}' http://127.0.0.1:$PORT/api/auth/login)"
echo "qua Nginx (200, 401):     $(code https://api.nongtroai.id.vn/api/health) $(code https://api.nongtroai.id.vn/api/notifications)"
sudo journalctl -u "$SVC" --since '3 min ago' --no-pager -o cat | grep -oE 'MongoDB Connected|MongoDB Connection Error|Server is running on port [0-9]+|Uncaught Exception|Unhandled Rejection'
```

Rồi chạy riêng lệnh dưới, bằng đúng tài khoản đã dùng ở Bước 2:

```bash
doc_api
```

- Phải có `dang nhap 200`, cả ba đường dẫn `200`, số khu canh tác và phản hồi **bằng số đã ghi ở Bước 2**. Đây là bằng chứng backend đọc được dữ liệu thật; `/api/health` trả `200` cả khi mất database.
- Kết quả phải đúng như số ghi trong ngoặc; journal phải có `MongoDB Connected`. Dòng database trả `500` nghĩa là backend chạy nhưng mất kết nối database.
- Trên Atlas, mở Collections → `feedbacks` → Indexes: có thêm `user_1_repliedAt_-1` và `createdAt_-1`. Backend tự tạo, không unique, không cần migration.
- Mở `https://www.nongtroai.id.vn`: đăng nhập, xem khu canh tác, gửi một phản hồi, trả lời bằng tài khoản quản trị. Giao diện cũ chạy bình thường với backend mới; chuông thông báo chỉ hoạt động sau khi phát hành giao diện.
- Chạy lại dòng đầu sau 30 phút: `NRestarts` không tăng.

Chỉ sau khi các mục trên đạt mới đưa nhánh vào `main`; đẩy `main` sẽ phát hành giao diện trên Vercel.

### Khi gặp HTTP 502

| Kiểm tra | Ý nghĩa và cách xử lý |
|---|---|
| `wait_up` | Vừa khởi động lại thì chờ tối đa 60 giây |
| `systemctl show "$SVC" -p ActiveState -p ExecMainStatus -p NRestarts` | Không phải `active` hoặc `NRestarts` tăng liên tục: quay lui |
| `sudo ss -ltnp \| grep node` | Backend chạy ở cổng khác 10000: biến `PORT` không được nạp. Không sửa Nginx, quay lui rồi kiểm tra cấu hình dịch vụ |
| `code http://127.0.0.1:$PORT/api/health` | Trả `200` mà bên ngoài vẫn 502: lỗi ở Nginx, chạy `sudo nginx -t` |

### Quay lui

**Chỉ giao diện lỗi:** dùng Instant Rollback trên Vercel, giữ nguyên backend mới.

**Backend lỗi:** lùi giao diện trước nếu đã phát hành, rồi chạy khối dưới. Nếu là phiên SSH mới, làm lại Bước 1 trước; Bước 1 tìm được Node.js cả khi backend đã ngừng.

```bash
doi_ma "$SAFE" && { sudo systemctl reset-failed "$SVC"; sudo systemctl restart "$SVC" && wait_up; } && echo "ban quay lui (404): $(code http://127.0.0.1:$PORT/api/notifications)"
```

Sau đó chạy `doc_api`: đăng nhập và hai đường dẫn đầu phải `200`, `/notifications` là `404`.

- `SAFE` là `a0686bb` cộng một thay đổi trong `backend/src/models/Feedback.js`. **Không** quay về `a0686bb` gốc: bản đó trả kèm `seenByAdmins`, `repliedAt`, `replySeenAt` trong API phản hồi.
- Không khôi phục database, không xóa ba trường trên hay hai chỉ mục. Khi nâng cấp lại, trạng thái đã đọc giữ nguyên. Chỉ khôi phục từ bản sao lưu nếu dữ liệu thật sự hỏng, vì sẽ mất mọi bản ghi mới.
- Phản hồi gửi hoặc trả lời trong lúc chạy bản quay lui vẫn được lưu, nhưng không tạo thông báo sau khi nâng cấp lại.
- Nâng cấp lại: làm Bước 1, 6 và 7.

### Đổi mã thất bại

Không khởi động lại dịch vụ cho đến khi `doi_ma` báo `DA DOI MA`. Xem nguyên nhân bằng `as_app git -C "$BE" status --short --untracked-files=no` và `df -h /home`.

| Thông báo | Cách xử lý |
|---|---|
| `local changes would be overwritten`, hoặc `status` có in file | Có người sửa mã trực tiếp trên VPS. Lưu lại bằng `as_app git -C "$BE" diff` rồi hỏi người phụ trách; không dùng `reset --hard` |
| `index.lock` | Có lệnh `git` khác đang chạy. Chờ xong rồi chạy lại |
| `unable to read tree`, `reference is not a tree` | Chưa tải commit. Làm lại Bước 3 |
| `No space left` | Giải phóng ổ đĩa rồi chạy lại |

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

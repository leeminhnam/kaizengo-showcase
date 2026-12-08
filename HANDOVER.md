# Bàn giao tiến độ và cách chạy project

Ngày bàn giao: 2026-12-08.

## 1. Trạng thái hiện tại

- Nhánh: `feature/backend-foundation`.
- Code chưa commit/push; nhiều file backend/Docker mới vẫn untracked. Người dùng tự quản lý commit/push.
- Các dịch vụ verification đã dừng, volumes được giữ lại. Không có tunnel hoặc production deployment nào được bật trong phiên này.
- Không dùng các file `server/.env.test`, `server/.env.verify`, `server/.env.iam.verify` để chạy môi trường của bạn. Đó là credentials và tài nguyên test biệt lập.

| Hạng mục | Tiến độ |
|---|---|
| Backend Go feature-first | Đã triển khai controller/service/repository/model/DTO theo nghiệp vụ |
| PostgreSQL | Đúng 4 bảng, 34 cột theo bảng mô tả SRS; migration SQL, pgxpool, UTC |
| Auth | JWT 7 ngày, cookie HttpOnly, Argon2id 8-128 ký tự, thu hồi phiên; không login rate limiting |
| CRUD Admin | Danh mục hai cấp, demo/config, tài khoản, đổi mật khẩu và các guard đồng thời |
| Public API | Danh mục, danh sách/chi tiết demo, tìm kiếm/lọc/phân trang, visibility kế thừa |
| Test Connection & LAN | Kiểm tra kết nối trước/sau khi lưu, quét LAN `/24` có bảo vệ (tối đa 8 cổng, chặn cổng DB/PLC), DNS/IP pinning |
| Proxy viewer | Reverse proxy theo path `/demo/{slug}/` cho static web demo (không iframe), chỉ GET/HEAD; gắn CSP chặn gọi `/api/v1/admin/*`, không chuyển cookie/Authorization Admin |
| Media | MinIO private (tự dọn ảnh cũ khi xóa/đổi demo), upload ảnh và tự động tạo thumbnail (Chromium/FFmpeg chọn khung sáng bằng `thumbnail=n=30`), chuẩn hóa WebP 960x540 |
| Frontend | Login/logout, Admin CRUD + kéo thả thứ tự + Quét LAN + tự tạo thumbnail khi lưu, thư viện, `/demo/{slug}/` và `/video/{slug}` dùng API thật |
| Docker | Frontend, Go API, PostgreSQL, MinIO (`storage-init` tự tạo bucket/user/policy), `cloudflared` (profile `tunnel`) và `Makefile` triển khai gọn |

### Kết quả kiểm chứng trước khi xóa test

Đây là kết quả lịch sử. Sau đó, chủ dự án yêu cầu xóa các file test và ghi quy ước không tự thêm lại vào `AGENTS.md`; repository hiện không còn các suite dưới đây.

- Backend unit/integration với `-race`, timezone tiến trình khác UTC: PASS.
- Backend vet và build: PASS.
- Frontend regression tests: 4/4 PASS; typecheck và production build: PASS.
- Docker build frontend/backend và live CRUD/auth/upload/health/proxy/generate: PASS.
- CRUD đi qua Next production rewrite: PASS.
- MinIO IAM giới hạn: upload/read/generate thành công; quyền quản trị và tạo bucket bị từ chối.
- Browser: login thật, tạo category/demo, generate thumbnail, hiển thị thư viện, logout; mobile 375 px không tràn ngang.
- Node test runner còn cảnh báo experimental TypeScript loader; không có test thất bại.

Chi tiết: `docs/backend/verification-crud.md` và `docs/backend/verification-features.md`. Thư mục docs hiện bị Git ignore theo cấu hình sẵn có.

## 2. Giới hạn cần biết trước khi vận hành

- Proxy theo path `/demo/{slug}/` chỉ hỗ trợ GET/HEAD cho static web demo (không iframe), chưa hỗ trợ POST/WebSocket hoặc session của ứng dụng nguồn. Không rewrite HTML/assets nên static web demo cần dùng đường dẫn tài nguyên tương đối (ví dụ `base: './'`) hoặc `basePath` `/demo/{slug}/`. Vì chạy chung origin với `/admin`, chỉ proxy các web tĩnh nội bộ tin cậy.
- Chưa mở Cloudflare Tunnel, deploy production, load test hoặc kiểm chứng các nguồn LAN/CDN thật.
- Generate web chỉ dùng same-origin GET resources, không login, workers, frames hoặc socket. Trang có các yêu cầu đó có thể không chụp đúng.
- Generate chạy đồng bộ, tối đa 60 giây và dùng chung 2 slot với upload, không queue/job bền vững.
- Khi xóa demo, đổi/xóa `thumbnail_url` hoặc upload/generate đè ảnh mới, backend tự dọn file `.webp` cũ trong MinIO nếu không còn demo nào khác tham chiếu (lỗi xóa object chỉ ghi log cảnh báo).
- Chromium cần kernel hỗ trợ user namespace sandbox. Profile seccomp trong repository đã được chủ dự án cho phép; vẫn giữ non-root, drop ALL capabilities và no-new-privileges. Không dùng `--no-sandbox`, privileged hoặc CAP_SYS_ADMIN để xử lý lỗi.

## 3. Cách chạy khuyến nghị: toàn bộ bằng Docker

### 3.1. Điều kiện

- Docker Desktop/Engine đang chạy, có Docker Compose v2 (và `make` nếu dùng lệnh rút gọn từ root repo).
- Không cần cài Node, Go hay `mc` trên server deploy: `storage-init` tự tạo bucket, user giới hạn và policy MinIO.
- Docker cần đủ RAM cho API giới hạn 2 GiB, frontend 512 MiB và PostgreSQL/MinIO.
- Kiểm tra các cổng mặc định chưa bị chiếm: frontend 3000, API 8080, PostgreSQL 55433, MinIO 9000/9001.

### Triển khai nhanh bằng `Makefile` (chạy tại root repository)

Sau khi tạo `server/.env` (mục 3.2):
- Lần đầu dựng máy mới: `make init` -> `make admin` -> `make up` (local) hoặc `make up-prod` (kèm Cloudflare Tunnel).
- Cập nhật code những lần sau: `make deploy-local` (local) hoặc `make deploy` (production kèm Cloudflare Tunnel).
- Chỉ cập nhật lại bucket/user/policy MinIO: `make storage-init`.
- Xem trạng thái / logs / dừng: `make status`, `make logs`, `make stop`.

Để bật **Cloudflare Tunnel** cho production (ví dụ `https://showcase.kaizengo.vn`):
1. Tạo Tunnel trên Cloudflare Zero Trust, lấy Token điền vào `CLOUDFLARE_TUNNEL_TOKEN` trong `server/.env`.
2. Thêm 1 Public Hostname `showcase.kaizengo.vn` trỏ sang Service `HTTP` `frontend:3000`.
3. Trong `server/.env`, đặt `APP_ENV=production` và `ALLOWED_ORIGINS=https://showcase.kaizengo.vn`, rồi chạy `make up-prod` (hoặc `make deploy`).

Nếu muốn chạy thủ công từng lệnh Docker tại thư mục `server/`, xem chi tiết các mục 3.2 - 3.8 bên dưới:

```bash
cd server
```

### 3.2. Tạo cấu hình riêng

Chỉ tạo `.env` nếu chưa có; lệnh sau không ghi đè cấu hình hiện có:

```bash
cp -n .env.example .env
```

Mở `.env`, điền ít nhất:

| Biến | Cách đặt |
|---|---|
| APP_ENV | development cho local HTTP |
| ALLOWED_ORIGINS | http://localhost:3000 nếu giữ frontend port mặc định |
| DB_PASSWORD | Secret riêng cho PostgreSQL |
| JWT_SECRET | Ít nhất 32 byte ngẫu nhiên, không placeholder |
| MINIO_ROOT_USER | Tên root operator MinIO, không dùng làm API user |
| MINIO_ROOT_PASSWORD | Secret riêng cho root operator |
| MINIO_ACCESS_KEY | Tên user ứng dụng riêng, ví dụ showcase-app |
| MINIO_SECRET_KEY | Secret riêng cho user ứng dụng |
| MINIO_BUCKET | Giữ thumbnails để khớp IAM policy có sẵn |

Sinh một secret riêng cho mỗi mục, không tái sử dụng cùng một giá trị:

```bash
openssl rand -hex 32
```

Giữ `JWT_EXPIRES_IN=168h`. Không điền bất kỳ secret thật nào vào `.env.example`, tài liệu hoặc Git. Nếu secret có ký tự đặc biệt, quote đúng khi đặt trong `.env`.

Trong Compose, DB_HOST/DB_PORT và MINIO_ENDPOINT được ghi đè bằng địa chỉ service nội bộ. Các giá trị loopback trong `.env.example` dành cho chạy native.

### 3.3. Kiểm tra cấu hình và build

Lệnh kiểm tra không in secret ra màn hình:

```bash
docker compose --env-file .env config --quiet
```

```bash
docker compose --env-file .env build api frontend
```

Lần đầu cần tải dependencies, Chromium và FFmpeg nên build sẽ lâu hơn các lần sau.

### 3.4. Khởi động PostgreSQL và MinIO

```bash
docker compose --env-file .env up -d postgres minio
```

```bash
docker compose --env-file .env ps
```

Chờ PostgreSQL healthy, MinIO khởi động xong trước khi khởi tạo bucket. MinIO console local: http://localhost:9001, đăng nhập bằng root operator bạn vừa cấu hình.

### 3.5. Khởi tạo schema và bucket

Migration initial chỉ dùng khi database/schema chưa có các bảng nghiệp vụ. Không chạy lại để cập nhật database đã khởi tạo và không xóa volumes để vượt qua lỗi.

```bash
docker compose --env-file .env run --rm api migrate
```

Tạo bucket private, user ứng dụng giới hạn và áp policy tự động bằng root operator qua service setup riêng (không cần cài `mc`):

```bash
docker compose --env-file .env --profile setup run --rm storage-init
```

Lệnh này an toàn khi chạy lại (idempotent), tự tạo bucket `MINIO_BUCKET`, tạo/cập nhật user `MINIO_ACCESS_KEY`/`MINIO_SECRET_KEY` và gắn policy `showcase-thumbnails` (chỉ `GetBucketLocation`, `ListBucket`, `GetObject`, `PutObject`, `DeleteObject` trong prefix `thumbnails/`). Server không tự tạo bucket hoặc tự cấp quyền khi serve.

### 3.6. (Tùy chọn) Provision MinIO thủ công bằng `mc`

Nếu đã chạy `storage-init` ở mục 3.5 (hoặc `make init` / `make storage-init`), **bỏ qua mục này**. Chỉ dùng khi operator muốn thao tác thủ công bằng `mc`:

Đọc và export `.env` vào terminal hiện tại để các biến trong lệnh mc có giá trị. Chỉ source file local do bạn quản lý:

```bash
set -a; . ./.env; set +a
```

Thiết lập alias local, điều chỉnh port nếu bạn đã đổi MINIO_API_PORT:

```bash
mc alias set showcase-local "http://127.0.0.1:${MINIO_API_PORT}" "$MINIO_ROOT_USER" "$MINIO_ROOT_PASSWORD"
```

```bash
mc admin user add showcase-local "$MINIO_ACCESS_KEY" "$MINIO_SECRET_KEY"
```

```bash
mc admin policy create showcase-local showcase-thumbnails deploy/minio-app-policy.json
```

```bash
mc admin policy attach showcase-local showcase-thumbnails --user "$MINIO_ACCESS_KEY"
```

Policy cho bucket `thumbnails`, object prefix `thumbnails/`, chỉ get/put/delete và bucket lookup/list cần thiết, không có quyền quản trị bucket/user. Nếu đổi MINIO_BUCKET, sửa đúng ARN trong policy trước khi áp dụng. API dùng MINIO_ACCESS_KEY/SECRET_KEY, không dùng root credentials.

mc lưu alias/credentials trong cấu hình local của operator; bảo vệ file đó. Không đưa file cấu hình này vào repository.

### 3.7. Tạo Admin đầu tiên

```bash
docker compose --env-file .env run --rm api create-admin --username admin
```

Nhập mật khẩu tại prompt ẩn: 8-128 ký tự Unicode, không trim. Không có mật khẩu mặc định. Lệnh bootstrap chỉ thành công khi bảng users trống; sau đó quản lý tài khoản qua giao diện.

### 3.8. Chạy ứng dụng

```bash
docker compose --env-file .env up -d api frontend
```

```bash
docker compose --env-file .env exec api showcase health
```

Mở:

| Địa chỉ | Mục đích |
|---|---|
| http://localhost:3000 | Trang chủ |
| http://localhost:3000/library | Thư viện |
| http://localhost:3000/admin/login | Đăng nhập bằng Admin vừa tạo |
| http://localhost:8080/healthz | Kiểm tra HTTP process |
| http://localhost:8080/readyz | Kiểm tra DB và MinIO bằng credentials ứng dụng |

Thao tác trên giao diện frontend, không gọi Admin API khác origin từ browser. Browser sử dụng `/api/v1`, `/media/thumbnails` và `/demo/{slug}/` qua Next rewrite/middleware; video phát tại `/video/{slug}`; không lưu JWT trong localStorage/sessionStorage.

Nếu đổi FRONTEND_PORT, đổi ALLOWED_ORIGINS tương ứng và dùng đúng hostname. http://localhost:3000 khác origin với http://127.0.0.1:3000.

## 4. Cách chạy những lần sau

Không chạy lại migrate/create-admin trên database đã có dữ liệu:

```bash
docker compose --env-file .env up -d postgres minio api frontend
```

Xem trạng thái:

```bash
docker compose --env-file .env ps
```

Xem logs khi cần:

```bash
docker compose --env-file .env logs --tail=100 api frontend
```

Sau khi sửa source và muốn cập nhật bản Docker:

```bash
docker compose --env-file .env build api frontend
```

```bash
docker compose --env-file .env up -d api frontend
```

Dừng service, giữ nguyên dữ liệu:

```bash
docker compose --env-file .env stop
```

Không dùng `down -v` trừ khi bạn chủ động muốn xóa database và object storage.

## 5. Thêm demo thật và bật viewer

1. Tạo danh mục trong Admin.
2. Cấu hình allowlist ở server/.env rồi recreate API.
3. Tạo demo web có target/config, hoặc video có source HTTPS CDN được cho phép.
4. Dùng Test Connection cho config đã lưu. Tạo thumbnail hoặc upload thủ công từ màn sửa demo.
5. Demo active và category/cha active mới xuất hiện Public.

Các biến allowlist trong `server/.env` sẽ **tự động siết cứng** khi có khai báo. Khi để trống: `DEMO_ALLOWED_*` chỉ cho phép IP mạng LAN private (`10.x`, `172.16-31.x`, `192.168.x`), tự chặn loopback/link-local/public IP, dịch vụ nội bộ của Showcase (`postgres`/`minio`) và cổng hạ tầng/PLC; `CDN_ALLOWED_ORIGINS` cho phép mọi URL video HTTPS công khai; riêng `MEDIA_ALLOWED_ORIGINS` mặc định từ chối:

| Biến | Phạm vi |
|---|---|
| DEMO_ALLOWED_HOSTS | (Tùy chọn, khuyến nghị ở production) Hostname target chính xác, không wildcard |
| DEMO_ALLOWED_CIDRS | (Tùy chọn, khuyến nghị ở production) CIDR cho IP literal và DNS answers của target |
| DEMO_ALLOWED_PORTS | (Tùy chọn, khuyến nghị ở production) Port target được phép, kể cả 80/443 |
| CDN_ALLOWED_ORIGINS | (Tùy chọn) Giới hạn origin HTTPS cho source video; để trống cho phép mọi HTTPS công khai |
| MEDIA_ALLOWED_ORIGINS | HTTPS origin chính xác cho thumbnail ngoài hệ thống |

Không copy IP LAN/domain minh họa hoặc cấu hình verification làm allowlist vận hành. Chỉ khai báo các đích bạn kiểm soát và được phép công khai.

Đổi env API không cần rebuild image, nhưng cần recreate container:

```bash
docker compose --env-file .env up -d api
```

Demo web active có config được phục vụ trực tiếp toàn trang qua reverse proxy tại `/demo/{slug}/` (API trả `embed_url="/demo/{slug}/"`, truy cập `/demo/{slug}` tự redirect sang `/demo/{slug}/`); demo video phát tại `/video/{slug}`. Không cần cấu hình subdomain wildcard hay `DEMO_PROXY_ORIGIN`.

Chưa bật cloudflared. Chỉ vận hành tunnel sau khi xác định domain/ingress được phép; ingress ứng dụng trỏ tới frontend (đã rewrite `/api/v1/*`, `/media/thumbnails/*` và `/demo/*` sang Go API). Không public PostgreSQL, MinIO S3 hoặc console.

## 6. Nếu chưa có mc trên máy

Go 1.27.x có thể chạy MinIO client từ module. Cách này đã được dùng để provision IAM trong verification; không cần thêm mc vào dependencies của ứng dụng.

Sau khi export .env như mục 3.6, dùng các lệnh thay thế:

```bash
go run github.com/minio/mc@latest alias set showcase-local "http://127.0.0.1:${MINIO_API_PORT}" "$MINIO_ROOT_USER" "$MINIO_ROOT_PASSWORD"
```

```bash
go run github.com/minio/mc@latest admin user add showcase-local "$MINIO_ACCESS_KEY" "$MINIO_SECRET_KEY"
```

```bash
go run github.com/minio/mc@latest admin policy create showcase-local showcase-thumbnails deploy/minio-app-policy.json
```

```bash
go run github.com/minio/mc@latest admin policy attach showcase-local showcase-thumbnails --user "$MINIO_ACCESS_KEY"
```

Lần đầu cần tải/build client; các lần sau dùng cache. Trong môi trường kiểm soát chặt phiên bản, operator nên pin phiên bản client đã duyệt thay vì latest. Image minio/mc:latest và đường binary dl.min.io truyền thống không còn tải được tại thời điểm kiểm chứng; không dùng chúng làm bước bắt buộc của quy trình này.

## 7. Chạy frontend dev khi sửa giao diện

Backend/PostgreSQL/MinIO vẫn có thể chạy Docker. Không chạy service frontend Docker và Next dev trên cùng một port.

Từ server, dừng riêng frontend Docker nếu đang dùng port 3000:

```bash
docker compose --env-file .env stop frontend
```

Chuyển sang frontend:

```bash
cd ../frontend
```

```bash
cp -n .env.example .env.local
```

Đặt INTERNAL_API_BASE_URL trong .env.local theo API_PORT thực tế, mặc định `http://127.0.0.1:8080/api/v1`. Node.js 24 LTS được khuyến nghị.

```bash
npm ci
```

```bash
npm run dev
```

Mở http://localhost:3000. Thay đổi rewrite/internal backend env cần restart Next dev. Không khôi phục mock login khi chưa tạo Admin backend.

## 8. Tự kiểm tra nhanh

Các file test tự động, fixture và cấu hình chạy test đã được xóa theo yêu cầu chủ dự án. Quy ước không tự thêm lại test được ghi tại [AGENTS.md](AGENTS.md).

Trong frontend:

```bash
npm run typecheck
```

```bash
npm run build
```

Trong server:

```bash
go vet ./...
```

```bash
go build -o bin/showcase ./cmd/showcase
```

Các lệnh trên kiểm tra kiểu dữ liệu, phân tích tĩnh và biên dịch, không thay thế kiểm chứng hành vi hoặc regression tests. Không cần rebuild Docker mỗi lần chỉ sửa nội dung tài liệu.

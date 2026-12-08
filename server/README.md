# Backend Showcase

Backend Go tổ chức **feature-first**, có phân tầng trong từng feature. Đã có Auth, schema SRS, CRUD Admin, Public API, Test Connection, path-based reverse proxy `/demo/{slug}/` cho static web demo và MinIO/upload/tạo thumbnail. Frontend Next.js đã dùng API thật qua cùng origin.

## Cấu trúc

```text
internal/
  auth/        controller, service, DTO, routes, auth middleware
  users/       CRUD tài khoản, đổi mật khẩu, model/repository dùng chung với auth
  categories/  CRUD danh mục hai cấp, khóa transaction bảo vệ cây
  demos/       CRUD, Public read, health-check, proxy, upload/tạo/đọc ảnh
  storage/     MinIO client dùng chung
  security/    Argon2id và JWT
  config/      cấu hình env được validation
  database/    pgxpool và SQL migration
  httpx/       response, query/pagination, cookie và middleware HTTP dùng chung
  validation/  PATCH phân biệt thiếu/null/false, giá trị dùng chung
  networkpolicy/  allowlist URL, DNS/IP pinning, guarded transport không proxy env
  bootstrap/   khởi tạo dependencies
```

Controller không viết SQL; service không biết Gin/cookie; repository không xử lý HTTP. Auth dùng repository users, không sao chép model/repository. Demo configs nằm trong feature demos.

## Quy tắc chính

- PostgreSQL lưu TIMESTAMPTZ, mọi database session và thao tác backend dùng UTC. API trả RFC 3339 hậu tố Z; frontend chỉ chuyển múi giờ khi hiển thị.
- Mật khẩu mới 8-128 ký tự Unicode, không trim/normalize, băm Argon2id.
- JWT sống đúng 7 ngày (604800 giây), cookie HttpOnly host-only/SameSite=Lax, Secure trong production. Không refresh token hoặc lưu token trong browser storage.
- Logout thu hồi mọi phiên của tài khoản. Token cũ không thể thu hồi phiên đăng nhập mới.
- Không rate limit login theo IP/tài khoản hoặc số lần thử. Tối đa 2 phép băm đồng thời để giới hạn CPU/RAM, quá năng lực tạm thời trả 503.
- Schema đúng 4 bảng/34 trường theo bảng mô tả SRS. Initial migration chỉ áp dụng vào schema trống; không auto-migrate khi serve, không tự reset/upgrade database đã có bảng.

## Docker Compose

Yêu cầu Docker Compose v2. MinIO dùng đúng image `cgr.dev/chainguard/minio:latest`; PostgreSQL 17; Go image có `cwebp` để chuẩn hóa thumbnail. Binary chạy non-root, filesystem API read-only, thư mục tạm có giới hạn.

Chạy các lệnh ở thư mục `server/`.

### 1. Cấu hình

Sao chép `.env.example` thành `.env`, điền DB_PASSWORD, JWT_SECRET, MINIO_ROOT_USER/PASSWORD và MINIO_ACCESS_KEY/SECRET_KEY. Không dùng root credentials MinIO cho API trong môi trường vận hành. `.env` không được commit hoặc đưa vào Docker build context.

Sinh một secret cho từng mục cần thiết, không tái sử dụng:

```bash
openssl rand -hex 32
```

`ALLOWED_ORIGINS` là các origin frontend chính xác, phân cách bằng dấu phẩy, không có trailing slash; production phải HTTPS. `TRUSTED_PROXIES` chỉ điền IP/CIDR proxy thực sự kiểm soát, không wildcard hoặc mặc định tin mọi proxy.

### 2. Build và khởi động phụ thuộc

```bash
docker compose --env-file .env build api
```

```bash
docker compose --env-file .env up -d postgres minio
```

Ports mặc định chỉ bind loopback: API 8080, PostgreSQL 55433, MinIO S3 9000, console 9001. Named volumes tách riêng cho PostgreSQL/MinIO; không xóa volume để sửa lỗi cấu hình.

### 3. Khởi tạo schema và bucket

Review [SQL migration](internal/database/migrations/001_initial.sql) và xác nhận đúng database trước khi chạy:

```bash
docker compose --env-file .env run --rm api migrate
```

Sau khi MinIO sẵn sàng, chạy setup command dùng root credentials để tự động tạo bucket riêng tư, tạo/cập nhật user ứng dụng giới hạn (`MINIO_ACCESS_KEY`/`MINIO_SECRET_KEY`) và gắn policy `showcase-thumbnails` (`GetBucketLocation`, `ListBucket`, `GetObject`, `PutObject`, `DeleteObject` trong prefix `thumbnails/`):

```bash
docker compose --env-file .env --profile setup run --rm storage-init
```

Lệnh này an toàn khi chạy lại (idempotent), không cần cài `mc` trên máy chủ. Tại root dự án có thể dùng ngắn gọn `make init`, `make admin`, `make up-prod`, `make deploy` (xem [Makefile](../Makefile)).

### 4. (Tùy chọn) Cấp tài khoản MinIO thủ công bằng `mc`

Chỉ cần khi không dùng `storage-init` tự động ở bước 3:

Operator dùng MinIO admin client `mc` để tạo một user riêng và gắn [policy ứng dụng](deploy/minio-app-policy.json). Policy mặc định dành cho bucket `thumbnails`, prefix `thumbnails/` (get/put/delete); nếu đổi MINIO_BUCKET thì sửa ARN tương ứng trước khi áp dụng. Không có quyền quản lý user hoặc bucket khác.

Nếu có `mc` trên máy quản trị, export secrets từ nguồn an toàn rồi chạy từng lệnh sau. Các giá trị trong biến là bí mật thực, không ghi vào source hoặc log:

```bash
mc alias set local-minio http://127.0.0.1:9000 "$MINIO_ROOT_USER" "$MINIO_ROOT_PASSWORD"
```

```bash
mc admin user add local-minio "$MINIO_ACCESS_KEY" "$MINIO_SECRET_KEY"
```

```bash
mc admin policy create local-minio showcase-thumbnails deploy/minio-app-policy.json
```

```bash
mc admin policy attach local-minio showcase-thumbnails --user "$MINIO_ACCESS_KEY"
```

`mc` lưu alias/credentials trong cấu hình local của operator; bảo vệ file đó. Các lệnh này dùng quyền quản trị tường minh, không tự thực thi khi server khởi động.

### 5. Tạo Admin đầu tiên và chạy API

Mật khẩu được nhập ẩn từ terminal; không truyền qua argv hoặc cấu hình mặc định:

```bash
docker compose --env-file .env run --rm api create-admin --username admin
```

```bash
docker compose --env-file .env up -d api
```

```bash
docker compose --env-file .env exec api showcase health
```

`/healthz` kiểm tra process HTTP; `/readyz` kiểm tra PostgreSQL và bucket MinIO qua credentials API. Readiness lỗi khi bucket/permissions chưa sẵn sàng. Server không tự migration hoặc cấp quyền.

### Cloudflare Tunnel

Service `cloudflared` nằm trong profile `tunnel`, **không chạy theo mặc định**. Chỉ bật sau khi operator thiết lập token và ingress/domain được phép. Cần định tuyến `/api/v1/*`, `/media/thumbnails/*`, `/demo/*` và các trang frontend vào đúng dịch vụ cùng origin. Không mở MinIO S3, console hoặc PostgreSQL qua tunnel.

Frontend có Dockerfile standalone và service `frontend` trong Compose, mặc định loopback cổng 3000. Browser gọi `/api/v1`, `/media/thumbnails` và `/demo/*` cùng origin; Next rewrite/middleware chuyển vào `api:8080`. Khi bật tunnel, ingress chính trỏ tới frontend. Chưa bật profile tunnel trong kiểm thử.

## API đã triển khai

| Method | Path | Quyền |
|---|---|---|
| POST | `/api/v1/auth/login` | Origin hợp lệ, JSON username/password |
| GET | `/api/v1/auth/me` | Cookie Admin hợp lệ |
| POST | `/api/v1/auth/logout` | Origin hợp lệ; xóa cookie và thu hồi phiên nếu token còn hợp lệ |
| GET/POST | `/api/v1/admin/categories` | Danh sách/tạo danh mục |
| GET/PATCH/DELETE | `/api/v1/admin/categories/{id}` | Đọc/sửa/xóa danh mục |
| GET/POST | `/api/v1/admin/demos` | Danh sách có meta/tạo demo và config |
| GET/PATCH/DELETE | `/api/v1/admin/demos/{id}` | Đọc/sửa/xóa demo và config |
| GET/POST | `/api/v1/admin/users` | Danh sách có meta/tạo tài khoản |
| GET/PATCH/DELETE | `/api/v1/admin/users/{id}` | Đọc/sửa/xóa tài khoản |
| PATCH | `/api/v1/admin/users/{id}/password` | Đổi mật khẩu, thu hồi mọi phiên của tài khoản |
| POST | `/api/v1/admin/demos/{id}/thumbnail` | Cookie Admin và Origin hợp lệ |
| POST | `/api/v1/admin/demos/{id}/thumbnail/generate` | Tạo ảnh khi reference đang null |
| POST | `/api/v1/admin/demos/{id}/health-check` | Kiểm tra cấu hình đã lưu và cập nhật trạng thái trong DB |
| POST | `/api/v1/admin/demos/health-check` | Kiểm tra nhanh kết nối từ form trước khi lưu (không ghi DB) |
| POST | `/api/v1/admin/demos/discover` | Quét dịch vụ HTTP LAN tối đa `/24` và 8 cổng (1 slot, cooldown 5s, siết theo allowlist nếu `.env` có khai báo) |
| GET | `/api/v1/categories`, `/api/v1/demos`, `/api/v1/demos/{slug}` | Public, lọc visibility trước đếm/phân trang |
| GET/HEAD | `/media/thumbnails/{key}` | Public nếu demo/danh mục/cha đang active; Admin được xem ảnh đang ẩn |
| GET/HEAD | `/demo/{slug}/*` | Reverse proxy theo path cho demo web active (tự redirect `/demo/{slug}` sang `/demo/{slug}/`) |
| GET | `/healthz`, `/readyz` | Health/readiness, không có dữ liệu quản trị |

JSON thành công `{ "data": ... }`; lỗi `{ "code", "message", "errors": [] }`. Login không trả token JSON. URL ảnh là đường dẫn cùng origin `/media/thumbnails/{random-key}.webp`, không phải URL S3/LAN hoặc presigned URL. Bucket luôn private.

### CRUD và allowlist URL

Tất cả `/api/v1/admin/*` cần cookie Admin active; mọi POST/PATCH/DELETE cần Origin được cho phép. POST trả 201 và Location, PATCH trả 200, DELETE/đổi mật khẩu trả 204. Không nhận trường lạ, query lặp hoặc PATCH rỗng. `null` chỉ dùng cho trường nullable, `false` không bị coi là trường bị bỏ qua.

- Danh mục tối đa hai cấp, không tự làm cha hoặc tạo chu kỳ. Chặn xóa khi có con/demo, kể cả dữ liệu ẩn.
- Demo web cần config; video cần source URL và không có config. Chuyển loại và ghi config là một transaction. Chỉ đổi target/path/timeout mới reset health status về unknown/null. Không health-check khi đọc hoặc ghi CRUD.
- Danh sách demo nhận q/type/category_id/is_active/page/page_size, tài khoản chỉ page/page_size. Mặc định 1/20, page_size tối đa 100; `%`/`_` trong q là ký tự thường. Demo lấy config bằng JOIN, không N+1.
- Username chuẩn hóa ASCII trước ghi, không đổi password ngoài endpoint riêng. Không tự xóa/vô hiệu hóa mình hoặc Admin active cuối cùng. Đổi username/trạng thái/password thu hồi mọi phiên qua updated_at; tự đổi username/password xóa cookie hiện tại.

Các allowlist phân cách bằng dấu phẩy và **tự động siết cứng** khi có khai báo. Khi để trống: `DEMO_ALLOWED_*` chỉ cho phép IP LAN private RFC1918 (tự chặn loopback, link-local, IP public, dịch vụ nội bộ Showcase `postgres`/`minio` và danh sách cổng DB/hạ tầng/PLC); `CDN_ALLOWED_ORIGINS` cho phép mọi URL video HTTPS công khai; `MEDIA_ALLOWED_ORIGINS` mặc định từ chối:

| Env | Phạm vi |
|---|---|
| DEMO_ALLOWED_CIDRS | (Tùy chọn, khuyến nghị ở production) CIDR cho IP target literal và mọi IP phân giải từ hostname target |
| DEMO_ALLOWED_HOSTS | (Tùy chọn, khuyến nghị ở production) Hostname chính xác cho target URL, không wildcard |
| DEMO_ALLOWED_PORTS | (Tùy chọn, khuyến nghị ở production) Port được phép, kể cả 80/443 |
| CDN_ALLOWED_ORIGINS | (Tùy chọn) Origin HTTPS chính xác cho source_url video; để trống cho phép mọi HTTPS công khai |
| MEDIA_ALLOWED_ORIGINS | Origin HTTPS chính xác cho thumbnail ngoài hệ thống |

Thumbnail cũng nhận `/assets/...` và managed URL `/media/thumbnails/{key}.webp`. CRUD không DNS lookup hoặc kết nối nguồn. Health-check/proxy/media dùng guarded transport riêng: kiểm tra mọi IP phân giải, từ chối cả tập nếu có IP bị cấm, rồi dial IP literal; TLS vẫn xác minh hostname gốc. Không dùng proxy từ env, không tự follow redirect. Target cần cả host/port/CIDR phù hợp; CDN chỉ được tới IP public, không private/link-local/loopback. Lưu URL thành công không chứng minh nguồn online.

### Upload thumbnail

- Multipart có duy nhất một file field `file`; tối đa 5 MiB file/6 MiB request và 20 megapixel.
- Nhận JPEG/PNG/WebP tĩnh; kiểm tra nội dung thực, từ chối SVG, ảnh động và file giả ảnh.
- Fit giữ tỷ lệ vào khung trắng 960x540, encode WebP bằng `cwebp`; tên object ngẫu nhiên, không dùng filename client.
- Upload MinIO thành công rồi mới cập nhật DB bằng snapshot updated_at/thumbnail_url; xung đột trả 409, không ghi đè ảnh mới.
- Lỗi DB sau khi upload sẽ tự xóa object vừa đẩy lên; khi xóa demo, đổi/xóa `thumbnail_url` hoặc upload đè ảnh mới, backend tự xóa ảnh cũ trong MinIO nếu không còn bản ghi nào khác tham chiếu (lỗi xóa object chỉ ghi log cảnh báo, không làm hỏng thao tác DB).
- Upload và generate dùng chung hai slot xử lý, không hàng đợi nền; timeout tổng 60 giây.
- Tạo demo bằng CRUD trước rồi upload thumbnail theo ID. Không seed dữ liệu giả vào database vận hành.

### Test Connection, proxy và tạo ảnh

- Test Connection chỉ đọc cấu hình đã lưu, timeout theo config, đọc tối đa 64 KiB và không follow redirect. Hai slot health-check riêng; snapshot ngăn kết quả cũ ghi vào config mới.
- Demo web active có config trả `embed_url="/demo/{slug}/"` và được phục vụ trực tiếp qua path-based reverse proxy (không dùng `DEMO_PROXY_ORIGIN` hay subdomain riêng). Truy cập `/demo/{slug}` thiếu dấu `/` cuối sẽ redirect 302 sang `/demo/{slug}/`.
- Proxy phiên bản này chỉ GET/HEAD cho static web demo, không WebSocket hoặc mutation/session ứng dụng nguồn. Strip cookie/Authorization, không nhận upstream URL từ query, kiểm tra visibility mỗi request. Redirect cùng target được map về prefix `/demo/{slug}`; redirect ngoài origin bị chặn. Không rewrite HTML/assets nên static web demo cần dùng đường dẫn tương đối (ví dụ `base: './'`) hoặc `basePath: '/demo/{slug}/'`. Vì chạy chung origin với frontend/Admin, chỉ proxy các ứng dụng tĩnh nội bộ tin cậy.
- Generate chỉ chạy khi thumbnail_url=null, không ghi đè ảnh có sẵn. Web dùng Chromium profile tạm, intercept GET resource cùng origin qua Go, chặn DNS/egress trực tiếp, workers/frames/sockets; tối đa 64 resources, 8 MiB/resource, 32 MiB tổng. Video tải tối đa 64 MiB từ CDN qua Go, FFprobe/FFmpeg chỉ đọc file local với protocol/format whitelist (fast-seek `min(3s, 20% duration)` + filter `thumbnail=n=30`, tự fallback về khung đầu nếu video siêu ngắn); không đưa URL vào FFmpeg.
- Chromium vẫn bật sandbox. Profile seccomp được chủ dự án duyệt, cho phép user-namespace sandbox nhưng không privileged/CAP_SYS_ADMIN/seccomp=unconfined. Chi tiết và nguồn tại [chromium-seccomp.md](deploy/chromium-seccomp.md). Host không hỗ trợ sandbox trả 503, không tự fallback `--no-sandbox`.
- API image có Chromium/FFmpeg/cwebp, chạy non-root, read-only và giới hạn RAM 2 GiB cho tối đa hai tác vụ media. Đo tải thực tế trước khi tăng concurrency.

## Kiểm tra build

Các file test tự động, fixture và cấu hình chạy test đã được xóa theo yêu cầu chủ dự án. Không tự thêm lại khi chưa được yêu cầu; xem [AGENTS.md](../AGENTS.md).

Native Go cần Go 1.27.x, `cwebp`, `ffmpeg` và `ffprobe` trên PATH; generate web cần thêm Chromium. Docker image đã chứa các công cụ. Go không tự đọc `.env`; export env từ môi trường an toàn khi chạy native.

Chạy tại thư mục `server`:

```bash
go vet ./...
```

```bash
go build -o bin/showcase ./cmd/showcase
```

Build/vet không thay thế kiểm chứng hành vi hoặc regression tests. Các báo cáo verification trong `docs/backend/` là kết quả lịch sử trước khi xóa test.

## Giới hạn vận hành

Chưa mở tunnel, deploy production, kiểm chứng demo LAN/CDN thực tế, load test hoặc hỗ trợ proxy tương tác POST/WebSocket/session. Các kiểm chứng trước đây chỉ dùng fixture biệt lập, không phải bằng chứng tương thích mọi ứng dụng nội bộ.

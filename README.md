# KaizenGo Showcase

**KaizenGo Showcase** là nền tảng web trưng bày và trải nghiệm trực tiếp các giải pháp phần mềm công nghiệp, quản trị doanh nghiệp và IoT/IIoT của **KaizenGo** (như **MESGO**, **ERPGO**, **Quản lý kho** và các video giới thiệu giải pháp) theo từng nghiệp vụ thực tế.

## Trạng thái triển khai

Hệ thống đã hoàn thiện cả Frontend (Next.js 15) và Backend (Go + PostgreSQL + MinIO) chạy qua Docker Compose:

- **Public**: Trang chủ động, Thư viện demo có tìm kiếm/lọc/phân trang, trải nghiệm static web demo toàn trang qua path-based reverse proxy `/demo/{slug}/` (không iframe) và phát video CDN tại `/video/{slug}`.
- **Admin (`/admin`)**: Xác thực JWT qua cookie HttpOnly (7 ngày, Argon2id, thu hồi phiên), CRUD danh mục 2 cấp, CRUD demo kèm kéo thả thứ tự, quét dịch vụ web LAN (`/24`) + chọn/nhập hybrid `Target URL`, Test Connection trước và sau khi lưu, tự động tạo thumbnail chạy nền (Chromium cho web, FFmpeg chọn khung sáng bằng `thumbnail=n=30` cho video, nén WebP `960x540` lưu MinIO private), tự xóa ảnh cũ trong MinIO khi xóa/đổi demo, và CRUD tài khoản Admin.
- **Triển khai**: Docker Compose gồm `frontend`, `api`, `postgres`, `minio`, `storage-init` (tự tạo bucket, user giới hạn và policy MinIO, không cần cài `mc`), `cloudflared` (profile `tunnel`) và [Makefile](Makefile) rút gọn lệnh vận hành.

Chi tiết cấu hình và API backend xem tại [server/README.md](server/README.md); hướng dẫn vận hành tại [HANDOVER.md](HANDOVER.md).

---

## 1. Mục tiêu hệ thống

- Giúp khách hàng và đối tác khám phá nhanh các giải pháp số của KaizenGo theo đúng nhu cầu nghiệp vụ (*Sản xuất*, *Kho*, *Chất lượng*, ...).
- Cung cấp trải nghiệm xem trước trực quan thông qua **demo web** (reverse proxy tới các ứng dụng demo nội bộ trong LAN) và **video giới thiệu** trên cùng một không gian thống nhất.
- Quản trị tập trung danh mục, cấu hình kết nối LAN, kiểm tra trạng thái hoạt động và ảnh đại diện cho từng demo.

---

## 2. Kiến trúc & Công nghệ

| Phân hệ | Thư mục | Công nghệ |
| :--- | :--- | :--- |
| **Frontend** | `frontend/` | Next.js 15 (App Router, standalone), React 19, TypeScript, Ant Design v6, Tailwind CSS v4, dnd-kit |
| **Backend API & Proxy** | `server/` | Go 1.27, Gin, pgxpool (PostgreSQL 17), MinIO S3 (`minio-go`, `madmin-go`), Chromium, FFmpeg, cwebp |
| **Hạ tầng triển khai** | `server/compose.yaml`, `Makefile` | Docker Compose v2, `cgr.dev/chainguard/minio:latest`, Cloudflare Tunnel (`cloudflared`) |

---

## 3. Cấu trúc thư mục

```text
kaizengo-showcase/
├── frontend/                      # Ứng dụng Next.js 15 (App Router)
│   ├── public/assets/             # Logo KaizenGo, video/ảnh nền hero, logo đối tác
│   ├── src/
│   │   ├── app/
│   │   │   ├── admin/             # Đăng nhập (/admin/login) và Dashboard quản trị (/admin/*)
│   │   │   ├── library/           # Trang Thư viện demo (/library)
│   │   │   ├── video/[slug]/      # Trang xem demo video (/video/:slug)
│   │   │   ├── api/auth/          # Proxy login/logout cookie cùng origin
│   │   │   └── page.tsx           # Trang chủ (/)
│   │   ├── middleware.ts          # Rewrite /demo/:path* sang Go reverse proxy (giữ trailing slash)
│   │   ├── components/
│   │   │   ├── admin/             # AdminShell, AdminDnd, CategoriesManager, DemosManager, UsersManager
│   │   │   ├── layout/            # BrandLogo, Navbar, Footer
│   │   │   ├── providers/         # AntdProvider (AntdRegistry + ConfigProvider vi_VN)
│   │   │   ├── showcase/          # HeroBackgroundVideo, HomeDemoExplorer, LibraryClient, VideoPlayer, ...
│   │   │   └── ui/                # Bộ UI dùng chung (Button, Card, Input, Modal, ...)
│   │   ├── services/              # apiClient, serverApi, showcaseApi, useApi
│   │   ├── theme/                 # Cấu hình Ant Design theme theo design token KaizenGo
│   │   └── types/                 # Định nghĩa TypeScript cho Public & Admin
│   ├── Dockerfile
│   ├── next.config.ts
│   └── package.json
├── server/                        # Backend Go (feature-first)
│   ├── cmd/showcase/              # CLI: serve, migrate, init-storage, create-admin, health
│   ├── internal/
│   │   ├── auth/                  # Đăng nhập/đăng xuất, JWT HttpOnly, middleware xác thực
│   │   ├── categories/            # CRUD danh mục 2 cấp và Public API
│   │   ├── demos/                 # CRUD demo, Public API, path proxy, health-check, LAN discover, media
│   │   ├── users/                 # CRUD tài khoản Admin và đổi mật khẩu
│   │   ├── networkpolicy/         # Allowlist URL, chống SSRF/DNS pinning, chặn cổng DB/PLC/nội bộ
│   │   ├── storage/               # MinIO client (Get/Put/Delete, init-storage tự cấp user & policy)
│   │   ├── database/              # pgxpool và SQL migration (4 bảng, 34 cột theo SRS)
│   │   ├── config/                # Đọc và validate biến môi trường
│   │   ├── httpx/                 # Response, query/pagination, cookie, Origin/Referer middleware
│   │   ├── security/              # Argon2id và JWT
│   │   └── bootstrap/             # Khởi tạo ứng dụng và router
│   ├── deploy/                    # Seccomp profile cho Chromium, MinIO policy mẫu
│   ├── compose.yaml               # Docker Compose (postgres, minio, api, frontend, storage-init, cloudflared)
│   ├── Dockerfile
│   ├── .env.example
│   └── README.md
├── Makefile                       # Lệnh rút gọn triển khai Docker + Cloudflare Tunnel
├── HANDOVER.md                    # Hướng dẫn bàn giao và vận hành chi tiết
└── README.md
```

---

## 4. Tính năng chính

### Khu vực Public
- **Trang chủ (`/`)**: Hero video nền, dải logo đối tác, khu vực giới thiệu và khám phá demo theo danh mục trực tiếp từ Public API.
- **Thư viện demo (`/library`)**: Tìm kiếm theo tên/mô tả, lọc theo nghiệp vụ (sidebar trên desktop, modal trên mobile) và phân trang.
- **Demo web (`/demo/:slug/`)**: Reverse proxy toàn trang trực tiếp từ backend Go (không iframe, tự redirect `/demo/:slug` sang `/demo/:slug/`, gắn CSP bảo vệ không cho gọi ngược `/api/v1/admin/*`).
- **Demo video (`/video/:slug`)**: Phát trực tiếp video từ nguồn HTTPS công khai kèm ảnh poster từ MinIO. Demo ẩn hoặc không tồn tại trả 404.

### Khu vực Quản trị (`/admin`)
- **Xác thực**: Đăng nhập bằng cookie HttpOnly, đổi mật khẩu/vô hiệu hóa tài khoản tự động thu hồi toàn bộ phiên cũ.
- **Danh mục & Demo**: CRUD đầy đủ, kéo thả sắp xếp thứ tự (`sort_order`), ẩn/hiện theo kế thừa danh mục cha - con.
- **Kết nối LAN thông minh**: Quét dịch vụ web trong dải LAN (tối đa `/24`, 8 cổng, tự chặn cổng hạ tầng/PLC và dịch vụ nội bộ), chọn nhanh hoặc nhập tay ở ô `Target URL` hybrid, hỗ trợ **Test Connection** ngay cả trước khi lưu demo.
- **Thumbnail tự động**: Khi lưu demo để trống ảnh đại diện, giao diện tự gọi tạo thumbnail chạy nền (Chromium chụp web, FFmpeg chọn khung sáng cho video) và tự dọn ảnh cũ trong MinIO khi xóa hoặc thay ảnh.

---

## 5. Mô hình dữ liệu (theo SRS)

Backend quản lý đúng 4 bảng nghiệp vụ, 34 cột theo SRS (mọi timestamp lưu UTC):

- **`categories`**: Danh mục nghiệp vụ phân cấp cha - con (`parent_id`), thứ tự hiển thị (`sort_order`), trạng thái (`is_active`).
- **`demos`**: Thông tin demo (`name`, `slug`, `description`, `thumbnail_url`, `type`: `web` | `video`, `source_url`, `category_id`).
- **`demo_configs`**: Cấu hình kết nối tới ứng dụng demo trong LAN (`target_url`, `health_check_path`, `proxy_timeout`, `connection_status`, `last_checked_at`).
- **`users`**: Tài khoản quản trị hệ thống (`username`, `password_hash`, `is_active`, `updated_at` dùng thu hồi phiên).

---

## 6. Triển khai nhanh bằng Docker & Cloudflare Tunnel

**Yêu cầu trên server:** Chỉ cần Docker + Docker Compose v2 (và `make`). Không cần cài Go, Node hay `mc`.

### Bước 1: Cấu hình môi trường
```bash
cp -n server/.env.example server/.env
```
Điền các secret riêng (`openssl rand -hex 32`) cho `DB_PASSWORD`, `JWT_SECRET`, `MINIO_ROOT_PASSWORD`, `MINIO_SECRET_KEY`, đặt `MINIO_ROOT_USER` khác `MINIO_ACCESS_KEY`.

- **Chạy local HTTP**: giữ `APP_ENV=development`, `ALLOWED_ORIGINS=http://localhost:3000`.
- **Chạy production qua Cloudflare Tunnel**:
  1. Tạo Tunnel trên Cloudflare Zero Trust, lấy Token dán vào `CLOUDFLARE_TUNNEL_TOKEN`.
  2. Thêm 1 Public Hostname (ví dụ `showcase.kaizengo.vn`) trỏ vào Service `HTTP` `frontend:3000`.
  3. Đặt `APP_ENV=production`, `ALLOWED_ORIGINS=https://showcase.kaizengo.vn` và khuyến nghị khai báo `DEMO_ALLOWED_CIDRS`/`DEMO_ALLOWED_PORTS` cho máy chủ demo LAN.

### Bước 2: Khởi tạo lần đầu (tại root dự án)
```bash
make init      # build, bật postgres/minio, migrate DB, tự tạo bucket + user + policy MinIO
make admin     # tạo tài khoản Admin đầu tiên (nhập mật khẩu ẩn)
make up-prod   # bật ứng dụng kèm Cloudflare Tunnel (hoặc dùng: make up cho local)
```

### Bước 3: Cập nhật code những lần sau
```bash
make deploy        # production (build api/frontend + up kèm Cloudflare Tunnel)
make deploy-local  # local (build api/frontend + up không tunnel)
```

Các lệnh vận hành khác: `make status`, `make logs`, `make stop`, `make storage-init`, `make help`.

---

## 7. Phát triển Frontend riêng (Dev mode)

**Yêu cầu:** Node.js 24 LTS. Backend/PostgreSQL/MinIO vẫn chạy qua Docker (dừng riêng container `frontend` trước để tránh trùng cổng `3000`).

```bash
cd frontend
cp -n .env.example .env.local
npm ci
npm run dev
```

Kiểm tra nhanh trước khi build:
```bash
npm --prefix frontend run typecheck
npm --prefix frontend run build
cd server && go vet ./... && go build -o bin/showcase ./cmd/showcase
```

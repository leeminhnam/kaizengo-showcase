# KaizenGo Showcase

**KaizenGo Showcase** là nền tảng web trưng bày và trải nghiệm trực tiếp các giải pháp phần mềm công nghiệp, quản trị doanh nghiệp và IoT/IIoT của **KaizenGo** (như **MESGO**, **ERPGO**, **Quản lý kho** và các video giới thiệu giải pháp) theo từng nghiệp vụ thực tế.

## Trạng thái triển khai

Frontend đã dùng API Go thật: login/logout, CRUD Admin, thư viện, xem video `/video/{slug}` và reverse proxy toàn trang `/demo/{slug}/` (không iframe) cho static web demo. Backend có Public API, Test Connection, MinIO/upload/tạo thumbnail và path-based proxy; Compose có cả frontend/backend/PostgreSQL/MinIO, tunnel tắt mặc định.

Hướng dẫn cấu hình, giới hạn bảo mật và kiểm tra build nằm tại [server/README.md](server/README.md). Quy ước làm việc, gồm việc không tự thêm file test, nằm tại [AGENTS.md](AGENTS.md). Proxy hiện chỉ GET/HEAD; chưa triển khai production hoặc kiểm chứng tương thích các demo LAN/CDN thực tế. Dữ liệu mock cũ không còn được dùng làm fallback khi API lỗi.

---

## 1. Mục tiêu hệ thống

- Giúp khách hàng và đối tác khám phá nhanh các giải pháp số của KaizenGo theo đúng nhu cầu nghiệp vụ (*Sản xuất*, *Kho*, *Chất lượng*, ...).
- Cung cấp trải nghiệm xem trước trực quan thông qua **demo web tương tác** (kết nối proxy tới các ứng dụng demo nội bộ) và **video giới thiệu** ngay trên cùng một không gian thống nhất.
- Dễ dàng mở rộng danh mục nghiệp vụ, quản lý cấu hình kết nối và kiểm tra trạng thái hoạt động của từng demo.

---

## 2. Kiến trúc & Công nghệ

Dự án được tổ chức thành 2 phân hệ độc lập:

| Phân hệ | Thư mục | Công nghệ |
| :--- | :--- | :--- |
| **Frontend** | `frontend/` | Next.js 15 (App Router), React 19, TypeScript, Ant Design v6, Tailwind CSS v4 |
| **Server** | `server/` | Go (Golang), PostgreSQL |

---

## 3. Cấu trúc thư mục

```text
kaizengo-showcase/
├── frontend/                      # Ứng dụng giao diện người dùng (Next.js App Router)
│   ├── public/
│   │   └── assets/                # Logo KaizenGo, ảnh nền, ảnh minh họa, logo 8 đối tác, icon SVG
│   ├── src/
│   │   ├── app/
│   │   │   ├── admin/
│   │   │   │   ├── login/         # Trang đăng nhập quản trị (/admin/login)
│   │   │   │   └── (dashboard)/   # Phân hệ quản trị có AdminShell (/admin, /categories, /demos, /users)
│   │   │   ├── video/[slug]/      # Trang xem demo video (/video/:slug)
│   │   │   ├── library/           # Trang Thư viện demo (/library)
│   │   │   ├── globals.css        # Design tokens Tailwind v4 & hiệu ứng marquee
│   │   │   ├── layout.tsx         # RootLayout (next/font Inter + AntdProvider + Metadata)
│   │   │   └── page.tsx           # Trang chủ (/)
│   │   ├── middleware.ts          # Rewrite /demo/:path* sang Go reverse proxy giữ trailing slash
│   │   ├── components/
│   │   │   ├── admin/             # AdminShell, DashboardOverview, CategoriesManager, DemosManager, UsersManager
│   │   │   ├── layout/            # BrandLogo, Navbar, Footer
│   │   │   ├── providers/         # AntdProvider (AntdRegistry + ConfigProvider vi_VN)
│   │   │   ├── showcase/          # PartnerMarquee, DemoPreviewVisual, LibraryClient
│   │   │   └── ui/                # Bộ UI dùng chung bọc Ant Design (Button, Card, Input, Modal, ...)
│   │   ├── data/                  # Tài nguyên thương hiệu tĩnh; mock cũ không còn dùng ở runtime
│   │   ├── services/              # Same-origin API, SSR auth, Public mapping và fetch lifecycle
│   │   ├── theme/                 # Cấu hình theme Ant Design theo design token KaizenGo (antdTheme.ts)
│   │   └── types/                 # Định nghĩa TypeScript cho Showcase & Admin (SRS)
│   ├── next.config.ts
│   ├── postcss.config.mjs
│   └── package.json
├── server/                        # Backend Go (Golang) - API & demo proxy
│   └── README.md
├── Makefile                       # Lệnh rút gọn triển khai Docker + Cloudflare Tunnel
├── HANDOVER.md                    # Hướng dẫn bàn giao và vận hành
└── README.md
```

---

## 4. Các màn hình & tính năng hiện có (Frontend)

- **Trang chủ (`/`)**:
  - Thanh điều hướng nổi cố định trên desktop và menu toàn màn hình trên mobile.
  - Khu vực Hero với thông điệp thương hiệu, CTA dẫn vào thư viện demo và dải logo 8 đối tác chạy marquee mượt mà (tự động dừng khi `prefers-reduced-motion: reduce`).
  - Mục **Demo tiêu biểu** gồm cột giới thiệu cố định bên trái và lưới 2×2 các giải pháp nổi bật (*MESGO*, *ERPGO*, *Quản lý kho*, *Giới thiệu giải pháp*).
  - Khu vực lời mời trải nghiệm và Footer đầy đủ thông tin liên hệ, giờ làm việc, trụ sở & LAB của KaizenGo.
- **Thư viện demo (`/library`)**:
  - Tìm kiếm trực tiếp theo tên hoặc mô tả demo.
  - Bộ lọc theo nghiệp vụ (sidebar trên desktop, modal **Chọn nghiệp vụ** toàn màn hình trên mobile).
  - Xử lý trạng thái rỗng khi danh mục hoặc từ khóa chưa có demo phù hợp, kèm nút xóa bộ lọc nhanh.
- **Trải nghiệm demo web (`/demo/:slug/`) và video (`/video/:slug`)**:
  - Demo web (`type=web`) được reverse proxy trực tiếp toàn trang từ backend Go qua `/demo/:slug/` (không dùng iframe; tự redirect `/demo/:slug` sang `/demo/:slug/`).
  - Demo video (`type=video`) mở tại `/video/:slug`, đọc động từ Public API và phát trực tiếp video từ CDN. Demo ẩn hoặc không tồn tại trả 404.

---

## 5. Mô hình dữ liệu (theo SRS)

Backend quản lý đúng 4 bảng nghiệp vụ, 34 cột theo bảng mô tả SRS:

- **`categories`**: Danh mục nghiệp vụ (hỗ trợ phân cấp cha – con qua `parent_id`, thứ tự hiển thị `sort_order`, trạng thái `is_active`).
- **`demos`**: Thông tin nội dung demo (`name`, `slug`, `description`, `thumbnail_url`, `type`: `web` | `video`, `source_url`, `category_id`).
- **`demo_configs`**: Cấu hình kết nối tới các ứng dụng demo nội bộ trong mạng LAN (`target_url`, `health_check_path`, `proxy_timeout`, `connection_status`).
- **`users`**: Tài khoản quản trị hệ thống phục vụ xác thực và quản trị nội dung.

---

## 6. Hướng dẫn chạy Frontend

**Yêu cầu:** Node.js 24 LTS. Backend cần được khởi tạo theo [server/README.md](server/README.md); cấu hình INTERNAL_API_BASE_URL theo frontend/.env.example. Không còn tài khoản đăng nhập mock.

```bash
cd frontend
npm install
npm run dev
```

Ứng dụng chạy mặc định tại `http://localhost:3000`.

Kiểm tra TypeScript và build production:

```bash
npm run typecheck
npm run build
npm run start
```

---

## 7. Liên hệ KaizenGo

- **Hotline:** 0919 150 276
- **Email:** info@kaizengo.vn
- **Giờ làm việc:** Thứ 2 – Thứ 6 (09:00 – 19:00) | Thứ 7, Chủ Nhật (10:00 – 14:00)
- **Trụ sở:** Đường Nguyễn Thế Rục, P. Bồ Đề, Hà Nội
- **LAB & Văn phòng CN:** Số 9, ngách 55, ngõ 214 đường Nguyễn Xiển, Hà Nội

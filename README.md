# KaizenGo Showcase

**KaizenGo Showcase** là nền tảng web trưng bày và trải nghiệm trực tiếp các giải pháp phần mềm công nghiệp, quản trị doanh nghiệp và IoT/IIoT của **KaizenGo** (như **MESGO**, **ERPGO**, **Quản lý kho** và các video giới thiệu giải pháp) theo từng nghiệp vụ thực tế.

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
showcase-kaizengo/
├── frontend/                      # Ứng dụng giao diện người dùng (Next.js App Router)
│   ├── public/
│   │   └── assets/                # Logo KaizenGo, ảnh nền, ảnh minh họa, logo 8 đối tác, icon SVG
│   ├── src/
│   │   ├── app/
│   │   │   ├── admin/
│   │   │   │   ├── login/         # Trang đăng nhập quản trị (/admin/login)
│   │   │   │   └── (dashboard)/   # Phân hệ quản trị có AdminShell (/admin, /categories, /demos, /users)
│   │   │   ├── demo/[slug]/       # Trang Viewer trải nghiệm demo (/demo/:slug)
│   │   │   ├── library/           # Trang Thư viện demo (/library)
│   │   │   ├── globals.css        # Design tokens Tailwind v4 & hiệu ứng marquee
│   │   │   ├── layout.tsx         # RootLayout (next/font Inter + AntdProvider + Metadata)
│   │   │   └── page.tsx           # Trang chủ (/)
│   │   ├── components/
│   │   │   ├── admin/             # AdminShell, DashboardOverview, CategoriesManager, DemosManager, UsersManager
│   │   │   ├── layout/            # BrandLogo, Navbar, Footer
│   │   │   ├── providers/         # AntdProvider (AntdRegistry + ConfigProvider vi_VN)
│   │   │   ├── showcase/          # PartnerMarquee, DemoPreviewVisual, LibraryClient
│   │   │   └── ui/                # Bộ UI dùng chung bọc Ant Design (Button, Card, Input, Modal, ...)
│   │   ├── data/                  # Dữ liệu mẫu Showcase & Admin tương thích SRS
│   │   ├── services/              # HTTP API client chuẩn bị kết nối backend Go (apiClient.ts)
│   │   ├── theme/                 # Cấu hình theme Ant Design theo design token KaizenGo (antdTheme.ts)
│   │   └── types/                 # Định nghĩa TypeScript cho Showcase & Admin (SRS)
│   ├── next.config.ts
│   ├── postcss.config.mjs
│   └── package.json
├── server/                        # Backend Go (Golang) — sẽ bổ sung API & demo proxy
│   └── README.md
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
- **Không gian trải nghiệm (`/demo/:slug`)**:
  - Thanh tiêu đề hiển thị tên demo, phân loại (`Tương tác` / `Video`) và điều hướng quay lại thư viện.
  - Khung hiển thị toàn màn hình sẵn sàng nhúng ứng dụng web thật hoặc trình phát video khi kết nối backend Go.

---

## 5. Mô hình dữ liệu dự kiến (theo SRS)

Khi tích hợp backend Go, hệ thống dự kiến quản lý 4 bảng dữ liệu chính:

- **`categories`**: Danh mục nghiệp vụ (hỗ trợ phân cấp cha – con qua `parent_id`, thứ tự hiển thị `sort_order`, trạng thái `is_active`).
- **`demos`**: Thông tin nội dung demo (`name`, `slug`, `description`, `thumbnail_url`, `type`: `web` | `video`, `source_url`, `category_id`).
- **`demo_configs`**: Cấu hình kết nối tới các ứng dụng demo nội bộ trong mạng LAN (`target_url`, `health_check_path`, `proxy_timeout`, `connection_status`).
- **`users`**: Tài khoản quản trị hệ thống phục vụ xác thực và quản trị nội dung.

---

## 6. Hướng dẫn chạy Frontend

**Yêu cầu:** Node.js >= 20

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

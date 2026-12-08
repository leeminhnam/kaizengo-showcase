# KaizenGo Showcase — Server

Thư mục dành cho backend Go (Golang) theo kiến trúc trong `documents/SRS/SRS.docx`:
- `categories` — Danh mục nghiệp vụ (hỗ trợ phân cấp cha - con)
- `demos` — Nội dung demo (`web` | `video`)
- `demo_configs` — Cấu hình proxy/health-check tới máy chủ demo nội bộ
- `users` — Tài khoản quản trị hệ thống

Hiện tại frontend đang sử dụng dữ liệu minh họa tương thích sẵn với schema trên (`frontend/src/data/showcase.ts`) để sẵn sàng tích hợp API khi backend Go được triển khai.

# Hướng dẫn làm việc trong dự án

## File test và kiểm chứng

- Theo yêu cầu chủ dự án ngày 2026-12-08, các file test tự động đã được xóa.
- Không tự tạo hoặc khôi phục unit test, integration test, E2E test, regression test hay fixture, script, cấu hình và dependency chỉ phục vụ test, trừ khi người dùng yêu cầu rõ ràng.
- Khi cần kiểm tra thay đổi, ưu tiên `go build`, `go vet`, frontend typecheck/build và kiểm tra thủ công phù hợp phạm vi. Không tự mở rộng thành nhiều vòng kiểm chứng Docker hoặc tác vụ kéo dài không cần thiết.
- Build/vet/typecheck không thay thế kiểm chứng hành vi. Báo cáo đúng những gì đã kiểm tra và những gì chưa kiểm tra; không tuyên bố test thành công khi không chạy test.
- Báo cáo verification và kế hoạch cũ trong `docs/` là tài liệu lịch sử, không phải yêu cầu tự thêm lại test.

## Bảo toàn thay đổi và dữ liệu

- Không tự commit hoặc push; người dùng tự quản lý các thao tác này.
- Không xóa source vận hành, migration, cấu hình bảo mật, credentials hay volumes khi dọn file test. Muốn xóa dữ liệu hoặc tài nguyên vận hành phải có yêu cầu riêng.

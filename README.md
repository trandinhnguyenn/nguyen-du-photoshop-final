# Nguyên Du · Nhật ký du lịch

Bài cuối kỳ môn Adobe Photoshop. Sinh viên thực hiện: Đình Nguyên · MSSV 2415053122225.

Website kể lại hành trình qua 5 nước (Nhật Bản, Pháp, Ý, Hàn Quốc, Mỹ). Ảnh của mình được tách nền bằng Select Subject rồi ghép vào phong cảnh từng nước trong Photoshop.

## Cấu trúc

- `WebDuLich/` · website ASP.NET Core (C#): bản đồ, thẻ điểm đến, so sánh trước/sau, thả tim, chấm sao, bình luận, quiz, sổ lưu bút, trang quản trị.
- `PSD/` · file Photoshop giữ đủ layer: logo, banner và 5 ảnh ghép. `PSD/scripts/` chứa script .jsx dựng các file này.
- `anh/` · ảnh gốc (phong cảnh và ảnh người) dùng để ghép.

## Chạy website

1. Mở `WebDuLich/WebDuLich.sln` bằng Visual Studio, bấm F5.
2. Hoặc dùng lệnh: `cd WebDuLich` rồi `dotnet run`, mở http://localhost:5000
3. Trang quản trị: `/admin.html`

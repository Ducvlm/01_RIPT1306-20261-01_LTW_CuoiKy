# QuizMaster — Hệ thống thi trắc nghiệm trực tuyến

Ứng dụng web tổ chức thi và kiểm tra trắc nghiệm trực tuyến xây dựng theo kiến trúc **MERN Stack** (MongoDB, ExpressJS, ReactJS, Node.js), hỗ trợ phân quyền 3 vai trò (**Quản trị viên**, **Giảng viên**, **Thí sinh**), phòng thi đếm ngược theo giờ máy chủ, chấm điểm tự động và thống kê kết quả thi bằng **MongoDB Aggregation Pipeline**.

## Cấu trúc dự án

- `client/`: Mã nguồn Frontend (ReactJS, Tailwind CSS)
- `server/`: Mã nguồn Backend (Node.js, ExpressJS, MongoDB/Mongoose)

## Tính năng chính

- **Xác thực & Phân quyền (JWT):** Đăng ký, đăng nhập, mã hóa mật khẩu bằng `bcryptjs`, bảo vệ tuyến đường và phân quyền theo vai trò (`admin`, `teacher`, `student`).
- **Phân hệ Quản trị viên (`/admin`):**
  - Theo dõi chỉ số tổng quan, biểu đồ tăng trưởng tài khoản và cơ cấu người dùng.
  - Thống kê kết quả thi theo môn học (lượt thi, điểm trung bình, điểm cao nhất, tỷ lệ đạt) và lượt nộp bài theo ngày bằng MongoDB Aggregation Pipeline.
  - Quản lý tài khoản (CRUD, đổi vai trò, khóa/mở khóa tài khoản) và quản lý danh mục môn học có kiểm tra ràng buộc dữ liệu.
- **Phân hệ Giảng viên (`/teacher`):** Biên soạn ngân hàng câu hỏi trắc nghiệm (1 hoặc nhiều đáp án đúng, phân loại độ khó) và tạo đề thi theo môn học.
- **Phân hệ Thí sinh (`/exams` & `/exam-room/:examCode`):**
  - Xem danh sách kỳ thi theo trạng thái (Chưa mở, Đang mở, Đã đóng) hoặc nhập mã đề để vào thi.
  - Đồng hồ đếm ngược đồng bộ theo thời gian server, xáo trộn câu hỏi/đáp án, đánh dấu câu hỏi, tự động lưu nháp vào `localStorage`, cảnh báo chuyển tab và chấm điểm tự động khi nộp bài.

## Công nghệ sử dụng

- **Frontend (`client`):** React 19, React Router DOM v6, Tailwind CSS, Lucide React, Axios
- **Backend (`server`):** Node.js, ExpressJS v5, JSON Web Token (JWT), bcryptjs, CORS, dotenv
- **Cơ sở dữ liệu:** MongoDB Atlas / MongoDB Community, Mongoose ODM v9
##  Link triển khai (Deployment)

| Thành phần | Nền tảng | Link |
|---|---|---|
| Frontend (client) | Vercel | https://01-ript-1306-20261-01-ltw-cuoi-ky.vercel.app |
| Backend (server) | Render | https://zero1-ript1306-20261-01-ltw-cuoiky.onrender.com |
>  Backend chạy trên gói miễn phí của Render nên sẽ sleep khi không có truy cập.
> Lần truy cập đầu tiên có thể mất 30–60 giây để khởi động. Vui lòng chờ rồi tải lại trang.

### 1. Chạy Backend (`server/`)
```bash
cd server
npm install
```
Tạo file `server/.env` từ file mẫu rồi điền giá trị thật:
```bash
# Windows (cmd)
copy .env.example .env
# macOS / Linux
cp .env.example .env
```
Nội dung `.env`:
```
PORT=5000
MONGO_URI=mongodb+srv://<user>:<mat_khau>@<cluster>.mongodb.net/
JWT_SECRET=chuoi_bi_mat_cua_ban
```
Nạp dữ liệu mẫu (**lưu ý: lệnh này xóa toàn bộ dữ liệu cũ của 5 collection**):
```bash
npm run seed
```
Khởi động server (chạy ở http://localhost:5000):
```bash
npm start
```

### 2. Chạy Frontend (`client/`)
Mở terminal mới:
```bash
cd client
npm install
npm start
```
Trình duyệt mở tại http://localhost:3000. Mặc định client gọi API ở `http://localhost:5000/api`.
Nếu muốn đổi địa chỉ API, tạo `client/.env` (xem `client/.env.example`):
```
REACT_APP_API_URL=http://localhost:5000/api
```

### 3. Build production
```bash
cd client
npm run build
```

## Tài khoản & Dữ liệu mẫu

| Vai trò | Email | Mật khẩu | Quyền hạn |
| :--- | :--- | :--- | :--- |
| **Quản trị viên (Admin)** | `admin@gmail.com` | `123` | Quản lý tài khoản, môn học, xem thống kê tổng quan & Aggregation Pipeline |
| **Giảng viên (Teacher)** | `teacher@gmail.com` | `123` | Quản lý ngân hàng câu hỏi và tổ chức đề thi |
| **Thí sinh (Student)** | `student@gmail.com` | `123` | Xem danh sách kỳ thi, vào phòng thi trực tuyến và xem điểm |

**Dữ liệu mẫu sau khi seed:** Môn học `INT1304` (Lập trình hướng đối tượng Java), `INT1305` (Cấu trúc dữ liệu và giải thuật) và mã đề thi `JAVA01` (Kiểm tra giữa kỳ môn Java, 45 phút, tối đa 2 lượt thi).

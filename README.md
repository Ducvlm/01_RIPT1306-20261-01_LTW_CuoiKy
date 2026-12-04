# QuizMaster — Hệ thống thi trắc nghiệm trực tuyến

Ứng dụng web tổ chức thi và kiểm tra trắc nghiệm trực tuyến xây dựng theo kiến trúc **MERN Stack** (MongoDB, ExpressJS, ReactJS, Node.js), hỗ trợ phân quyền 3 vai trò (**Quản trị viên**, **Giảng viên**, **Thí sinh**), phòng thi đếm ngược theo giờ máy chủ, chấm điểm tự động và thống kê kết quả thi bằng **MongoDB Aggregation Pipeline**[cite: 4].

## Tính năng chính

- **Xác thực & Phân quyền (JWT):** Đăng ký, đăng nhập, mã hóa mật khẩu bằng `bcryptjs`, bảo vệ tuyến đường và phân quyền theo vai trò (`admin`, `teacher`, `student`)[cite: 4].
- **Phân hệ Quản trị viên (`/admin`):**
  - Theo dõi chỉ số tổng quan, biểu đồ tăng trưởng tài khoản và cơ cấu người dùng[cite: 4].
  - Thống kê kết quả thi theo môn học (lượt thi, điểm trung bình, điểm cao nhất, tỷ lệ đạt) và lượt nộp bài theo ngày bằng **MongoDB Aggregation Pipeline**.
  - Quản lý tài khoản (CRUD, đổi vai trò, khóa/mở khóa tài khoản) và quản lý danh mục môn học có kiểm tra ràng buộc dữ liệu[cite: 4].
- **Phân hệ Giảng viên (`/teacher`):** Biên soạn ngân hàng câu hỏi trắc nghiệm (1 hoặc nhiều đáp án đúng, phân loại độ khó) và tạo đề thi theo môn học[cite: 4].
- **Phân hệ Thí sinh (`/exams` & `/exam-room/:examCode`):**
  - Xem danh sách kỳ thi theo trạng thái (`Chưa mở`, `Đang mở`, `Đã đóng`) hoặc nhập mã đề để vào thi[cite: 4].
  - Đồng hồ đếm ngược đồng bộ theo thời gian server, xáo trộn câu hỏi/đáp án, đánh dấu câu hỏi, tự động lưu nháp vào `localStorage`, cảnh báo chuyển tab và chấm điểm tự động khi nộp bài[cite: 4].

## Công nghệ sử dụng

- **Frontend:** React 19, React Router DOM v6, Tailwind CSS, Lucide React, Axios[cite: 4]
- **Backend:** Node.js, ExpressJS v5, JSON Web Token (JWT), `bcryptjs`, CORS, `dotenv`[cite: 4]
- **Cơ sở dữ liệu:** MongoDB Atlas / MongoDB Community, Mongoose ODM v9[cite: 4]

## Hướng dẫn cài đặt & Khởi chạy

Yêu cầu môi trường: **Node.js 20+**, **npm** và **MongoDB Atlas** (hoặc MongoDB cục bộ `mongodb://127.0.0.1:27017/test`).

### 1. Cấu hình & Chạy Backend (`server/`)

Mở terminal tại thư mục gốc:

```bash
# Cài đặt thư viện backend
npm --prefix server install

# Tạo file biến môi trường server/.env (xem cấu hình bên dưới)

# Nạp dữ liệu mẫu (Users, Subjects, Questions, Exams, ExamAttempts)
npm --prefix server run seed

# Khởi động backend (mặc định cổng 5000)
npm --prefix server start
```

Tạo file `server/.env` với nội dung:

```env
PORT=5000
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/
JWT_SECRET=thitracnghiem_secret_key_2026
```

> **Ghi chú CSDL:** Hệ thống kết nối MongoDB thông qua biến `MONGO_URI` trong `server/.env`. Khi chuỗi kết nối MongoDB Atlas kết thúc bằng `/`, Mongoose sẽ tự động lưu toàn bộ 5 collections vào database mặc định tên là `test`.

### 2. Chạy Frontend (`client/`)

Mở một terminal khác tại thư mục gốc:

```bash
# Cài đặt thư viện frontend
npm --prefix client install

# Khởi động giao diện React (mặc định cổng 3000)
npm --prefix client start
```

Mở trình duyệt truy cập: `http://localhost:3000`

*(Mặc định frontend kết nối tới `http://localhost:5000/api`. Nếu đổi cổng backend, tạo file `client/.env` và khai báo `REACT_APP_API_URL=http://localhost:<PORT>/api`)*

### 3. Build kiểm tra Production

```bash
# Đóng gói giao diện React tối ưu cho môi trường production
npm --prefix client run build
```

## Tài khoản & Dữ liệu mẫu

| Vai trò | Email | Mật khẩu | Quyền hạn |
| :--- | :--- | :--- | :--- |
| **Quản trị viên (Admin)** | `admin@gmail.com` | `123` | Quản lý tài khoản, môn học, xem thống kê tổng quan & Aggregation Pipeline[cite: 4] |
| **Giảng viên (Teacher)** | `teacher@gmail.com` | `123` | Quản lý ngân hàng câu hỏi và tổ chức đề thi[cite: 4] |
| **Thí sinh (Student)** | `duc@gmail.com` | `123` | Xem danh sách kỳ thi, vào phòng thi trực tuyến và xem điểm[cite: 4] |

**Dữ liệu mẫu sau khi seed:** Môn học `INT1304` (*Lập trình hướng đối tượng Java*), `INT1305` (*Cấu trúc dữ liệu và giải thuật*) và mã đề thi **`JAVA01`** (*Kiểm tra giữa kỳ môn Java*, 45 phút, tối đa 2 lượt thi)[cite: 4].


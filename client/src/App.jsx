import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import QuestionBankPage from './pages/QuestionBankPage';

function TeacherExamCreatePlaceholder() {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-8">
      <h1 className="text-2xl font-bold text-gray-800">Tạo Đề Thi Mới</h1>
      <p className="mt-2 text-gray-500">
        Phân hệ tạo đề thi đang được đồng bộ store/API. Bạn có thể quản lý câu hỏi tại Ngân Hàng Câu Hỏi.
      </p>
      <Link
        to="/teacher/question-bank"
        className="inline-block mt-4 bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium"
      >
        Đi tới Ngân Hàng Câu Hỏi
      </Link>
    </div>
  );
}

function App() {
  return (
    <Router>
      <div className="min-h-screen flex flex-col bg-slate-50">
        <header className="bg-white border-b border-gray-200 shadow-sm">
          <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
            <Link to="/" className="flex items-center gap-3">
              <div className="w-12 h-12 bg-indigo-600 rounded-xl flex items-center justify-center shadow-sm">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="27"
                  height="27"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="white"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="m2 10 10-5 10 5-10 5-10-5Z" />
                  <path d="M6 12v5c3.5 3 8.5 3 12 0v-5" />
                  <path d="M22 10v6" />
                </svg>
              </div>

              <span className="text-2xl font-bold tracking-tight">
                <span className="text-gray-900">Quiz</span>
                <span className="text-indigo-600">Master</span>
              </span>
            </Link>

            <nav className="flex items-center gap-8">
              <Link
                to="/"
                className="text-gray-600 hover:text-indigo-600 font-medium transition-colors"
              >
                Trang chủ
              </Link>

              <Link
                to="/teacher/exam-create"
                className="text-gray-600 hover:text-indigo-600 font-medium transition-colors"
              >
                Tạo Đề Thi
              </Link>

              <Link
                to="/teacher/question-bank"
                className="text-gray-600 hover:text-indigo-600 font-medium transition-colors"
              >
                Ngân Hàng Câu Hỏi
              </Link>
            </nav>
          </div>
        </header>

        <main className="flex-1 bg-slate-50">
          <div className="max-w-6xl mx-auto px-6 py-10">
            <Routes>
              <Route
                path="/"
                element={
                  <div className="bg-white rounded-xl border border-gray-200 p-8">
                    <h1 className="text-2xl font-bold text-gray-800">
                      Chào mừng đến với Hệ thống thi trắc nghiệm
                    </h1>
                    <p className="mt-3 text-gray-500">
                      Hệ thống hỗ trợ giảng viên tạo đề thi và quản lý ngân hàng câu hỏi.
                    </p>
                  </div>
                }
              />

              <Route path="/teacher" element={<QuestionBankPage />} />
              <Route path="/teacher/question-bank" element={<QuestionBankPage />} />
              <Route path="/teacher/exam-create" element={<TeacherExamCreatePlaceholder />} />

              <Route
                path="*"
                element={
                  <div className="bg-white rounded-xl border border-gray-200 p-8 text-center">
                    <h1 className="text-2xl font-bold text-red-500">
                      404 - Không tìm thấy trang
                    </h1>
                  </div>
                }
              />
            </Routes>
          </div>
        </main>

        <footer className="bg-white border-t border-gray-200 py-6">
          <div className="max-w-6xl mx-auto px-6 text-center">
            <p className="text-sm text-gray-500">
              © 2026 PTIT - Hệ thống thi trắc nghiệm trực tuyến
            </p>
          </div>
        </footer>
      </div>
    </Router>
  );
}

export default App;
import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import ExamRoom from './pages/ExamRoom';
import ExamList from './pages/ExamList';
import ExamHistory from './pages/ExamHistory';
import AttemptDetail from './pages/AttemptDetail';
import QuestionBankPage from './pages/QuestionBankPage';
import TeacherResults from './pages/TeacherResults';
import AdminDashboard from './pages/AdminDashboard';
import ProtectedRoute from './components/ProtectedRoute';
import TeacherExamCreate from './pages/TeacherExamCreate';
const PublicOnlyRoute = ({ children }) => {
  const token = localStorage.getItem('token');
  let user = null;
  try {
    user = JSON.parse(localStorage.getItem('user'));
  } catch {
    user = null;
  }

  if (token && user) {
    if (user.role === 'admin') return <Navigate to="/admin" replace />;
    if (user.role === 'teacher') return <Navigate to="/teacher" replace />;
    return <Navigate to="/" replace />;
  }
  return children;
};

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Home />} />
          <Route
            path="login"
            element={
              <PublicOnlyRoute>
                <Login />
              </PublicOnlyRoute>
            }
          />
          <Route
            path="register"
            element={
              <PublicOnlyRoute>
                <Register />
              </PublicOnlyRoute>
            }
          />
          <Route
            path="admin"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="teacher"
            element={
              <ProtectedRoute allowedRoles={['teacher', 'admin']}>
                <QuestionBankPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="teacher/results"
            element={
              <ProtectedRoute allowedRoles={['teacher', 'admin']}>
                <TeacherResults />
              </ProtectedRoute>
            }
          />
          <Route
            path="teacher/exam-create"
            element={
              <ProtectedRoute allowedRoles={['teacher', 'admin']}>
                <TeacherExamCreate />
              </ProtectedRoute>
            }
          />
          <Route
            path="exams"
            element={
              <ProtectedRoute allowedRoles={['student', 'admin']}>
                <ExamList />
              </ProtectedRoute>
            }
          />
          <Route
            path="exam-room/:examCode"
            element={
              <ProtectedRoute allowedRoles={['student', 'admin']}>
                <ExamRoom />
              </ProtectedRoute>
            }
          />
          <Route
            path="history"
            element={
              <ProtectedRoute allowedRoles={['student', 'admin']}>
                <ExamHistory />
              </ProtectedRoute>
            }
          />
          <Route
            path="results/:attemptId"
            element={
              <ProtectedRoute allowedRoles={['student', 'teacher', 'admin']}>
                <AttemptDetail />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
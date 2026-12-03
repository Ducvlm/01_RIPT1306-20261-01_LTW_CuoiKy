const express = require('express');
const router = express.Router();
const { verifyToken, verifyRole } = require('../middleware/authMiddleware');
const {
    getMyHistory,
    getAttemptDetail,
    getTeacherExams,
    getExamScoreboard
} = require('../controllers/resultController');

// Tất cả API kết quả & lịch sử thi đều yêu cầu đăng nhập
router.use(verifyToken);

// Hồ sơ thí sinh: Lịch sử thi cá nhân & Chi tiết bài làm (đáp án đúng/sai)
router.get('/my-history', getMyHistory);
router.get('/attempt/:attemptId', getAttemptDetail);

// Bảng điểm Giảng viên (yêu cầu quyền teacher hoặc admin)
router.get('/exams', verifyRole(['teacher', 'admin']), getTeacherExams);
router.get('/exam/:examId/scores', verifyRole(['teacher', 'admin']), getExamScoreboard);

module.exports = router;

const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/authMiddleware');
const { getMyHistory, getAttemptDetail } = require('../controllers/resultController');

// Tất cả API kết quả & lịch sử thi đều yêu cầu đăng nhập
router.use(verifyToken);

// Hồ sơ thí sinh: Lịch sử thi cá nhân & Chi tiết bài làm (đáp án đúng/sai)
router.get('/my-history', getMyHistory);
router.get('/attempt/:attemptId', getAttemptDetail);

module.exports = router;

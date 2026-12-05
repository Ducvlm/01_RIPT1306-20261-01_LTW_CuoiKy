const express = require('express');
const router = express.Router();
const { verifyToken, verifyRole } = require('../middleware/authMiddleware');
const { getAllSubjects } = require('../controllers/adminController');
const {
    getQuestions,
    createQuestion,
    updateQuestion,
    deleteQuestion,
    importQuestions,
} = require('../controllers/questionController');
const {
    createTeacherExam,
    getTeacherExams,
} = require('../controllers/examController');

router.use(verifyToken, verifyRole(['teacher', 'admin']));

// Danh sách môn học cho giảng viên
router.get('/subjects', getAllSubjects);

// Ngân hàng câu hỏi
router.get('/questions', getQuestions);
router.post('/questions', createQuestion);
router.post('/questions/import', importQuestions);
router.put('/questions/:id', updateQuestion);
router.delete('/questions/:id', deleteQuestion);

// Đề thi giảng viên
router.get('/exams', getTeacherExams);
router.post('/exams', createTeacherExam);

module.exports = router;
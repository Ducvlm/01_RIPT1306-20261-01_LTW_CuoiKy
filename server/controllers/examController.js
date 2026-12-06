const crypto = require('crypto');
const mongoose = require('mongoose');
const Exam = require('../models/Exam');
const Question = require('../models/Question');
const ExamAttempt = require('../models/ExamAttempts');

const getUserId = (user) => user?._id || user?.id || user?.userId;

// Helper bốc ngẫu nhiên N câu hỏi theo môn + độ khó trong MongoDB
const pickRandomQuestions = async ({ subjectId, teacherId, difficulty, count }) => {
    const safeCount = Number(count ?? 0);
    if (!Number.isInteger(safeCount) || safeCount < 0) {
        throw new Error('Số lượng câu hỏi không hợp lệ.');
    }
    if (safeCount === 0) return [];

    const subjectObjId = mongoose.Types.ObjectId.isValid(subjectId)
        ? new mongoose.Types.ObjectId(subjectId)
        : subjectId;
    const teacherObjId = mongoose.Types.ObjectId.isValid(teacherId)
        ? new mongoose.Types.ObjectId(teacherId)
        : teacherId;

    const matched = await Question.aggregate([
        {
            $match: {
                subjectId: subjectObjId,
                teacherId: teacherObjId,
                difficulty,
            },
        },
        { $sample: { size: safeCount } },
        { $project: { _id: 1 } },
    ]);

    if (matched.length < safeCount) {
        throw new Error(
            `Không đủ câu hỏi mức "${difficulty}" (cần ${safeCount}, hiện có ${matched.length}).`
        );
    }

    return matched.map((item) => item._id);
};

// POST /api/teacher/exams — Giảng viên tạo đề thi (thủ công hoặc ngẫu nhiên)
const createTeacherExam = async (req, res) => {
    try {
        const teacherId = getUserId(req.user);
        const {
            title,
            subjectId,
            examCode,
            duration,
            openTime,
            closeTime,
            maxAttempts,
            selectionMode,
            questionIds,
            randomConfig,
        } = req.body;

        if (!mongoose.Types.ObjectId.isValid(teacherId)) {
            return res.status(401).json({ message: 'Thông tin giảng viên không hợp lệ.' });
        }
        if (typeof title !== 'string' || !title.trim() ||
            !mongoose.Types.ObjectId.isValid(subjectId) || !openTime || !closeTime) {
            return res.status(400).json({ message: 'Thông tin đề thi không hợp lệ.' });
        }
        const durationValue = Number(duration);
        const attemptsValue = Number(maxAttempts ?? 1);
        if (!Number.isInteger(durationValue) || durationValue <= 0 ||
            !Number.isInteger(attemptsValue) || attemptsValue <= 0) {
            return res.status(400).json({ message: 'Thời lượng hoặc số lần thi không hợp lệ.' });
        }
        const openDate = new Date(openTime);
        const closeDate = new Date(closeTime);
        if (Number.isNaN(openDate.getTime()) || Number.isNaN(closeDate.getTime()) || closeDate <= openDate) {
            return res.status(400).json({ message: 'Giờ mở hoặc đóng đề không hợp lệ; giờ đóng phải lớn hơn giờ mở.' });
        }
        if (selectionMode != null && !['manual', 'random'].includes(selectionMode)) {
            return res.status(400).json({ message: 'Chế độ chọn câu hỏi không hợp lệ.' });
        }

        let selectedQuestionIds = [];

        if (selectionMode === 'random') {
            const easyIds = await pickRandomQuestions({
                subjectId,
                teacherId,
                difficulty: 'easy',
                count: randomConfig?.easy,
            });
            const mediumIds = await pickRandomQuestions({
                subjectId,
                teacherId,
                difficulty: 'medium',
                count: randomConfig?.medium,
            });
            const hardIds = await pickRandomQuestions({
                subjectId,
                teacherId,
                difficulty: 'hard',
                count: randomConfig?.hard,
            });

            selectedQuestionIds = [...easyIds, ...mediumIds, ...hardIds];
        } else {
            selectedQuestionIds = Array.isArray(questionIds) ? [...new Set(questionIds.map(String))] : [];
            if (selectedQuestionIds.some(id => !mongoose.Types.ObjectId.isValid(id))) {
                return res.status(400).json({ message: 'ID câu hỏi không hợp lệ.' });
            }
            const validCount = await Question.countDocuments({
                _id: { $in: selectedQuestionIds }, subjectId, teacherId
            });
            if (validCount !== selectedQuestionIds.length) {
                return res.status(400).json({ message: 'Có câu hỏi không thuộc môn học hoặc ngân hàng của bạn.' });
            }
        }

        if (selectedQuestionIds.length === 0) {
            return res.status(400).json({ message: 'Đề thi phải có ít nhất 1 câu hỏi.' });
        }

        const generatedCode =
            examCode && String(examCode).trim()
                ? String(examCode).trim().toUpperCase()
                : crypto.randomBytes(3).toString('hex').toUpperCase();

        if (await Exam.exists({ examCode: generatedCode })) {
            return res.status(400).json({ message: 'Mã đề thi đã tồn tại. Vui lòng sử dụng mã khác.' });
        }
        const exam = await Exam.create({
            examCode: generatedCode,
            title: title.trim(),
            subjectId,
            questions: selectedQuestionIds,
            duration: durationValue,
            openTime: openDate,
            closeTime: closeDate,
            maxAttempts: attemptsValue,
            teacherId,
        });

        res.status(201).json(exam);
    } catch (error) {
        if (error.code === 11000) {
            return res.status(400).json({ message: 'Mã đề thi đã tồn tại. Vui lòng sử dụng mã khác.' });
        }
        res.status(400).json({ message: error.message });
    }
};

// GET /api/teacher/exams — Giảng viên xem danh sách đề thi đã tạo
const getTeacherExams = async (req, res) => {
    try {
        const teacherId = getUserId(req.user);
        const exams = await Exam.find({ teacherId })
            .populate('subjectId', 'subjectCode name')
            .sort({ createdAt: -1 });

        res.status(200).json(exams);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

const getAllExams = async (req, res) => {
    try {
        const exams = await Exam.find()
            .populate('subjectId', 'subjectCode name')
            .select('examCode title subjectId duration openTime closeTime maxAttempts')
            .sort({ createdAt: -1 });

        const now = new Date();
        const result = exams.map((exam) => {
            let status = 'Đang mở';
            if (now < new Date(exam.openTime)) status = 'Chưa mở';
            else if (now > new Date(exam.closeTime)) status = 'Đã đóng';

            return {
                _id: exam._id,
                examCode: exam.examCode,
                title: exam.title,
                subject: exam.subjectId,
                duration: exam.duration,
                openTime: exam.openTime,
                closeTime: exam.closeTime,
                maxAttempts: exam.maxAttempts,
                status
            };
        });

        res.status(200).json(result);
    } catch (error) {
        console.error('Lỗi lấy danh sách bài thi:', error);
        res.status(500).json({ message: 'Lỗi server khi tải danh sách bài thi!' });
    }
};

const joinExam = async (req, res) => {
    try {
        const { examCode } = req.body;
        const userId = getUserId(req.user);

        if (!examCode || !examCode.trim()) {
            return res.status(400).json({ message: 'Vui lòng nhập mã đề thi!' });
        }

        const exam = await Exam.findOne({ examCode: examCode.trim().toUpperCase() })
            .populate('questions')
            .populate('subjectId', 'subjectCode name');

        if (!exam) {
            return res.status(404).json({ message: 'Mã đề thi không tồn tại!' });
        }

        const now = new Date();
        if (now < new Date(exam.openTime)) {
            return res.status(403).json({ message: 'Kỳ thi này chưa tới giờ mở!' });
        }
        if (now > new Date(exam.closeTime)) {
            return res.status(403).json({ message: 'Kỳ thi này đã đóng!' });
        }

        let attempt = await ExamAttempt.findOne({
            userId,
            examId: exam._id,
            status: 'in-progress'
        });

        if (!attempt) {
            const submittedCount = await ExamAttempt.countDocuments({
                userId,
                examId: exam._id,
                status: 'submitted'
            });

            if (submittedCount >= exam.maxAttempts) {
                return res.status(403).json({
                    message: `Bạn đã hết lượt làm bài cho đề thi này (Tối đa ${exam.maxAttempts} lượt)!`
                });
            }

            attempt = await ExamAttempt.create({
                userId,
                examId: exam._id,
                startTime: now,
                status: 'in-progress'
            });
        }

        const safeQuestions = exam.questions.map((q) => ({
            _id: q._id,
            content: q.content,
            options: q.options,
            isMultipleChoice: q.correctAnswers.length > 1
        }));

        res.status(200).json({
            attemptId: attempt._id,
            startTime: attempt.startTime,
            serverTime: now,
            exam: {
                _id: exam._id,
                examCode: exam.examCode,
                title: exam.title,
                duration: exam.duration,
                openTime: exam.openTime,
                closeTime: exam.closeTime,
                subject: exam.subjectId
            },
            questions: safeQuestions
        });
    } catch (error) {
        console.error('Lỗi vào phòng thi:', error);
        res.status(500).json({ message: 'Lỗi server khi vào phòng thi!' });
    }
};

const submitExam = async (req, res) => {
    try {
        const { attemptId, answers } = req.body;
        const userId = getUserId(req.user);

        const attempt = await ExamAttempt.findById(attemptId);
        if (!attempt) {
            return res.status(404).json({ message: 'Không tìm thấy phiên làm bài!' });
        }
        if (attempt.userId.toString() !== String(userId)) {
            return res.status(403).json({ message: 'Bạn không có quyền nộp bài làm này!' });
        }
        if (attempt.status === 'submitted') {
            return res.status(400).json({ message: 'Bài thi này đã được nộp trước đó!' });
        }

        const exam = await Exam.findById(attempt.examId).populate('questions');
        if (!exam) {
            return res.status(404).json({ message: 'Không tìm thấy đề thi!' });
        }

        const now = Date.now();
        const endByDuration = new Date(attempt.startTime).getTime() + exam.duration * 60 * 1000;
        const endByCloseTime = new Date(exam.closeTime).getTime();
        const deadline = Math.min(endByDuration, endByCloseTime) + 15000;

        if (now > deadline) {
            return res.status(400).json({ message: 'Đã quá thời gian nộp bài!' });
        }

        const submittedAnswers = Array.isArray(answers) ? answers : [];
        const answerMap = new Map();
        submittedAnswers.forEach((item) => {
            if (item.questionId) {
                answerMap.set(item.questionId.toString(), Array.isArray(item.selectedOptions) ? item.selectedOptions : []);
            }
        });

        let correctCount = 0;
        exam.questions.forEach((q) => {
            const selected = answerMap.get(q._id.toString()) || [];
            const correct = q.correctAnswers || [];

            const sortedSelected = [...selected].sort();
            const sortedCorrect = [...correct].sort();

            const isExactMatch =
                sortedSelected.length === sortedCorrect.length &&
                sortedSelected.every((val, idx) => val === sortedCorrect[idx]);

            if (isExactMatch) correctCount += 1;
        });

        const totalQuestions = exam.questions.length;
        const score = totalQuestions > 0 ? Number(((correctCount / totalQuestions) * 10).toFixed(2)) : 0;

        attempt.answers = submittedAnswers;
        attempt.correctCount = correctCount;
        attempt.score = score;
        attempt.status = 'submitted';
        attempt.submittedAt = new Date();
        await attempt.save();

        res.status(200).json({
            message: 'Nộp bài thành công!',
            attemptId: attempt._id,
            score,
            correctCount,
            totalQuestions
        });
    } catch (error) {
        console.error('Lỗi nộp bài:', error);
        res.status(500).json({ message: 'Lỗi server khi nộp bài!' });
    }
};

module.exports = {
    getAllExams,
    joinExam,
    submitExam,
    createTeacherExam,
    getTeacherExams,
};

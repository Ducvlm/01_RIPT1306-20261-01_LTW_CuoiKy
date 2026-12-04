const mongoose = require('mongoose');
const Exam = require('../models/Exam');
const ExamAttempt = require('../models/ExamAttempts');

const isExactMatchAnswers = (selected = [], correct = []) => {
    const sortedSelected = [...selected].sort();
    const sortedCorrect = [...correct].sort();
    return (
        sortedSelected.length === sortedCorrect.length &&
        sortedSelected.every((val, idx) => val === sortedCorrect[idx])
    );
};

// GET /api/results/my-history — Lấy lịch sử thi cá nhân của thí sinh đang đăng nhập
const getMyHistory = async (req, res) => {
    try {
        const userId = req.user.userId;

        const attempts = await ExamAttempt.find({
            userId,
            status: 'submitted'
        })
            .populate({
                path: 'examId',
                select: 'examCode title duration subjectId questions',
                populate: {
                    path: 'subjectId',
                    select: 'subjectCode name'
                }
            })
            .sort({ submittedAt: -1, createdAt: -1 });

        const history = attempts
            .filter((att) => att.examId)
            .map((att) => {
                const totalQuestions = Array.isArray(att.examId.questions)
                    ? att.examId.questions.length
                    : 0;
                const durationSeconds =
                    att.submittedAt && att.startTime
                        ? Math.max(
                              0,
                              Math.round(
                                  (new Date(att.submittedAt).getTime() -
                                      new Date(att.startTime).getTime()) /
                                      1000
                              )
                          )
                        : null;

                return {
                    attemptId: att._id,
                    examId: att.examId._id,
                    examCode: att.examId.examCode,
                    examTitle: att.examId.title,
                    subject: att.examId.subjectId || null,
                    examDuration: att.examId.duration,
                    score: att.score ?? 0,
                    correctCount: att.correctCount ?? 0,
                    totalQuestions,
                    startTime: att.startTime,
                    submittedAt: att.submittedAt,
                    durationSeconds
                };
            });

        const totalAttempts = history.length;
        const avgScore =
            totalAttempts > 0
                ? Number(
                      (
                          history.reduce((sum, item) => sum + item.score, 0) /
                          totalAttempts
                      ).toFixed(2)
                  )
                : 0;
        const highestScore =
            totalAttempts > 0
                ? Math.max(...history.map((item) => item.score))
                : 0;
        const passedCount = history.filter((item) => item.score >= 5).length;

        res.status(200).json({
            summary: {
                totalAttempts,
                avgScore,
                highestScore,
                passedCount
            },
            history
        });
    } catch (error) {
        console.error('Lỗi lấy lịch sử thi cá nhân:', error);
        res.status(500).json({ message: 'Lỗi server khi tải lịch sử thi!' });
    }
};

// GET /api/results/attempt/:attemptId — Xem chi tiết điểm và đáp án sau khi nộp bài
const getAttemptDetail = async (req, res) => {
    try {
        const { attemptId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(attemptId)) {
            return res.status(400).json({ message: 'Mã bài làm không hợp lệ!' });
        }

        const attempt = await ExamAttempt.findById(attemptId)
            .populate('userId', 'username email role')
            .populate({
                path: 'examId',
                populate: [
                    { path: 'subjectId', select: 'subjectCode name' },
                    { path: 'questions' }
                ]
            });

        if (!attempt) {
            return res.status(404).json({ message: 'Không tìm thấy bài làm!' });
        }

        // Bảo mật chống IDOR: Thí sinh chỉ được xem bài làm của chính mình
        if (
            req.user.role === 'student' &&
            attempt.userId._id.toString() !== req.user.userId
        ) {
            return res
                .status(403)
                .json({ message: 'Bạn không có quyền xem bài làm của thí sinh khác!' });
        }

        // Bảo mật chống lộ đáp án: Chỉ trả về đáp án đúng sau khi đã nộp bài
        if (attempt.status !== 'submitted') {
            return res
                .status(400)
                .json({ message: 'Bài thi chưa được nộp, chưa thể xem đáp án chi tiết!' });
        }

        if (!attempt.examId) {
            return res.status(404).json({ message: 'Đề thi liên kết không còn tồn tại!' });
        }

        const answerMap = new Map();
        (attempt.answers || []).forEach((item) => {
            if (item.questionId) {
                answerMap.set(
                    item.questionId.toString(),
                    Array.isArray(item.selectedOptions) ? item.selectedOptions : []
                );
            }
        });

        const detailedQuestions = (attempt.examId.questions || []).map((q, index) => {
            const selectedOptions = answerMap.get(q._id.toString()) || [];
            const correctAnswers = q.correctAnswers || [];
            const isCorrect = isExactMatchAnswers(selectedOptions, correctAnswers);

            return {
                order: index + 1,
                _id: q._id,
                content: q.content,
                options: q.options || [],
                difficulty: q.difficulty,
                isMultipleChoice: correctAnswers.length > 1,
                selectedOptions,
                correctAnswers,
                isCorrect,
                isUnanswered: selectedOptions.length === 0
            };
        });

        const totalQuestions = detailedQuestions.length;
        const durationSeconds =
            attempt.submittedAt && attempt.startTime
                ? Math.max(
                      0,
                      Math.round(
                          (new Date(attempt.submittedAt).getTime() -
                              new Date(attempt.startTime).getTime()) /
                              1000
                      )
                  )
                : null;

        res.status(200).json({
            attemptId: attempt._id,
            student: {
                _id: attempt.userId._id,
                username: attempt.userId.username,
                email: attempt.userId.email
            },
            exam: {
                _id: attempt.examId._id,
                examCode: attempt.examId.examCode,
                title: attempt.examId.title,
                duration: attempt.examId.duration,
                subject: attempt.examId.subjectId || null
            },
            score: attempt.score ?? 0,
            correctCount: attempt.correctCount ?? 0,
            totalQuestions,
            startTime: attempt.startTime,
            submittedAt: attempt.submittedAt,
            durationSeconds,
            questions: detailedQuestions
        });
    } catch (error) {
        console.error('Lỗi lấy chi tiết bài làm:', error);
        res.status(500).json({ message: 'Lỗi server khi tải chi tiết bài làm!' });
    }
};

// GET /api/results/exams — Danh sách kỳ thi dành cho Giảng viên / Admin chọn xem bảng điểm & thống kê
const getTeacherExams = async (req, res) => {
    try {
        const filter = req.user.role === 'admin' ? {} : { teacherId: req.user.userId };

        const exams = await Exam.find(filter)
            .populate('subjectId', 'subjectCode name')
            .select('examCode title subjectId duration openTime closeTime questions teacherId createdAt')
            .sort({ createdAt: -1 });

        const examIds = exams.map((e) => e._id);
        const attemptCounts = await ExamAttempt.aggregate([
            { $match: { examId: { $in: examIds }, status: 'submitted' } },
            { $group: { _id: '$examId', submittedCount: { $sum: 1 } } }
        ]);

        const countMap = new Map(
            attemptCounts.map((item) => [item._id.toString(), item.submittedCount])
        );

        const result = exams.map((exam) => ({
            _id: exam._id,
            examCode: exam.examCode,
            title: exam.title,
            subject: exam.subjectId || null,
            duration: exam.duration,
            openTime: exam.openTime,
            closeTime: exam.closeTime,
            totalQuestions: Array.isArray(exam.questions) ? exam.questions.length : 0,
            submittedCount: countMap.get(exam._id.toString()) || 0
        }));

        res.status(200).json(result);
    } catch (error) {
        console.error('Lỗi lấy danh sách kỳ thi giảng viên:', error);
        res.status(500).json({ message: 'Lỗi server khi tải danh sách kỳ thi!' });
    }
};

// GET /api/results/exam/:examId/scores — Bảng điểm kỳ thi có phân trang, sắp xếp & tìm kiếm trên server
const getExamScoreboard = async (req, res) => {
    try {
        const { examId } = req.params;
        if (!mongoose.Types.ObjectId.isValid(examId)) {
            return res.status(400).json({ message: 'Mã kỳ thi không hợp lệ!' });
        }

        const exam = await Exam.findById(examId)
            .populate('subjectId', 'subjectCode name')
            .select('examCode title subjectId duration questions teacherId');

        if (!exam) {
            return res.status(404).json({ message: 'Không tìm thấy kỳ thi!' });
        }

        // Giảng viên chỉ được xem bảng điểm các đề thi do mình phụ trách (Admin xem được tất cả)
        if (
            req.user.role === 'teacher' &&
            exam.teacherId &&
            exam.teacherId.toString() !== req.user.userId
        ) {
            return res
                .status(403)
                .json({ message: 'Bạn không có quyền xem bảng điểm của kỳ thi này!' });
        }

        // Parse & validate query params
        const page = Math.max(1, parseInt(req.query.page, 10) || 1);
        const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
        const skip = (page - 1) * limit;

        const sortOrder = req.query.order === 'asc' ? 1 : -1;
        const SORT_WHITELIST = {
            score: { score: sortOrder, submittedAt: -1 },
            submittedAt: { submittedAt: sortOrder, _id: -1 },
            correctCount: { correctCount: sortOrder, submittedAt: -1 },
            studentName: { 'student.username': sortOrder, submittedAt: -1 }
        };
        const sortBy = SORT_WHITELIST[req.query.sortBy] ? req.query.sortBy : 'score';
        const sortStage = SORT_WHITELIST[sortBy];

        const search = (req.query.search || '').trim();
        const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

        const pipeline = [
            {
                $match: {
                    examId: new mongoose.Types.ObjectId(examId),
                    status: 'submitted'
                }
            },
            {
                $lookup: {
                    from: 'users',
                    localField: 'userId',
                    foreignField: '_id',
                    as: 'student'
                }
            },
            { $unwind: '$student' }
        ];

        if (escapedSearch) {
            pipeline.push({
                $match: {
                    $or: [
                        { 'student.username': { $regex: escapedSearch, $options: 'i' } },
                        { 'student.email': { $regex: escapedSearch, $options: 'i' } }
                    ]
                }
            });
        }

        const totalQuestions = Array.isArray(exam.questions) ? exam.questions.length : 0;

        pipeline.push({
            $facet: {
                items: [
                    { $sort: sortStage },
                    { $skip: skip },
                    { $limit: limit },
                    {
                        $project: {
                            _id: 0,
                            attemptId: '$_id',
                            student: {
                                _id: '$student._id',
                                username: '$student.username',
                                email: '$student.email'
                            },
                            score: { $ifNull: ['$score', 0] },
                            correctCount: { $ifNull: ['$correctCount', 0] },
                            totalQuestions: { $literal: totalQuestions },
                            startTime: '$startTime',
                            submittedAt: '$submittedAt',
                            durationSeconds: {
                                $cond: [
                                    { $and: ['$submittedAt', '$startTime'] },
                                    {
                                        $max: [
                                            0,
                                            {
                                                $round: [
                                                    {
                                                        $divide: [
                                                            { $subtract: ['$submittedAt', '$startTime'] },
                                                            1000
                                                        ]
                                                    },
                                                    0
                                                ]
                                            }
                                        ]
                                    },
                                    null
                                ]
                            }
                        }
                    }
                ],
                totalCount: [{ $count: 'count' }]
            }
        });

        const [aggResult] = await ExamAttempt.aggregate(pipeline);
        const items = aggResult?.items || [];
        const totalItems = aggResult?.totalCount?.[0]?.count || 0;
        const totalPages = Math.max(1, Math.ceil(totalItems / limit));

        res.status(200).json({
            exam: {
                _id: exam._id,
                examCode: exam.examCode,
                title: exam.title,
                duration: exam.duration,
                totalQuestions,
                subject: exam.subjectId || null
            },
            pagination: {
                page,
                limit,
                totalItems,
                totalPages,
                hasPrevPage: page > 1,
                hasNextPage: page < totalPages
            },
            sort: {
                sortBy,
                order: sortOrder === 1 ? 'asc' : 'desc'
            },
            items
        });
    } catch (error) {
        console.error('Lỗi lấy bảng điểm kỳ thi:', error);
        res.status(500).json({ message: 'Lỗi server khi tải bảng điểm kỳ thi!' });
    }
};

// GET /api/results/exam/:examId/analytics — Thống kê & Phổ điểm kỳ thi bằng MongoDB Aggregation Pipeline
const getExamAnalytics = async (req, res) => {
    try {
        const { examId } = req.params;
        if (!mongoose.Types.ObjectId.isValid(examId)) {
            return res.status(400).json({ message: 'Mã kỳ thi không hợp lệ!' });
        }

        const exam = await Exam.findById(examId)
            .populate('subjectId', 'subjectCode name')
            .select('examCode title subjectId duration questions teacherId');

        if (!exam) {
            return res.status(404).json({ message: 'Không tìm thấy kỳ thi!' });
        }

        if (
            req.user.role === 'teacher' &&
            exam.teacherId &&
            exam.teacherId.toString() !== req.user.userId
        ) {
            return res
                .status(403)
                .json({ message: 'Bạn không có quyền xem thống kê của kỳ thi này!' });
        }

        const SCORE_BUCKETS = [
            { min: 0, label: '0 - 2', level: 'Kém' },
            { min: 2, label: '2 - 4', level: 'Yếu' },
            { min: 4, label: '4 - 5', level: 'Chưa đạt' },
            { min: 5, label: '5 - 6.5', level: 'Trung bình' },
            { min: 6.5, label: '6.5 - 8', level: 'Khá' },
            { min: 8, label: '8 - 10', level: 'Giỏi' }
        ];

        const [aggResult] = await ExamAttempt.aggregate([
            {
                $match: {
                    examId: new mongoose.Types.ObjectId(examId),
                    status: 'submitted'
                }
            },
            {
                $facet: {
                    summary: [
                        {
                            $group: {
                                _id: null,
                                totalAttempts: { $sum: 1 },
                                avgScore: { $avg: '$score' },
                                maxScore: { $max: '$score' },
                                minScore: { $min: '$score' },
                                passedCount: {
                                    $sum: { $cond: [{ $gte: ['$score', 5] }, 1, 0] }
                                },
                                excellentCount: {
                                    $sum: { $cond: [{ $gte: ['$score', 8] }, 1, 0] }
                                }
                            }
                        },
                        {
                            $project: {
                                _id: 0,
                                totalAttempts: 1,
                                avgScore: { $round: [{ $ifNull: ['$avgScore', 0] }, 2] },
                                maxScore: { $ifNull: ['$maxScore', 0] },
                                minScore: { $ifNull: ['$minScore', 0] },
                                passedCount: 1,
                                excellentCount: 1,
                                passRate: {
                                    $cond: [
                                        { $gt: ['$totalAttempts', 0] },
                                        {
                                            $round: [
                                                {
                                                    $multiply: [
                                                        { $divide: ['$passedCount', '$totalAttempts'] },
                                                        100
                                                    ]
                                                },
                                                1
                                            ]
                                        },
                                        0
                                    ]
                                }
                            }
                        }
                    ],
                    distribution: [
                        {
                            $bucket: {
                                groupBy: { $ifNull: ['$score', 0] },
                                boundaries: [0, 2, 4, 5, 6.5, 8, 10.01],
                                default: 'other',
                                output: {
                                    count: { $sum: 1 }
                                }
                            }
                        }
                    ]
                }
            }
        ]);

        const summary = aggResult?.summary?.[0] || {
            totalAttempts: 0,
            avgScore: 0,
            maxScore: 0,
            minScore: 0,
            passedCount: 0,
            excellentCount: 0,
            passRate: 0
        };

        const bucketMap = new Map(
            (aggResult?.distribution || []).map((b) => [b._id, b.count])
        );

        const distribution = SCORE_BUCKETS.map((bucket) => {
            const count = bucketMap.get(bucket.min) || 0;
            const percentage =
                summary.totalAttempts > 0
                    ? Number(((count / summary.totalAttempts) * 100).toFixed(1))
                    : 0;
            return {
                range: bucket.label,
                level: bucket.level,
                min: bucket.min,
                count,
                percentage
            };
        });

        res.status(200).json({
            exam: {
                _id: exam._id,
                examCode: exam.examCode,
                title: exam.title,
                subject: exam.subjectId || null
            },
            summary,
            distribution
        });
    } catch (error) {
        console.error('Lỗi thống kê phổ điểm kỳ thi:', error);
        res.status(500).json({ message: 'Lỗi server khi thống kê phổ điểm kỳ thi!' });
    }
};

module.exports = {
    getMyHistory,
    getAttemptDetail,
    getTeacherExams,
    getExamScoreboard,
    getExamAnalytics
};

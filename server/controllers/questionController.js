const Question = require('../models/Question');

// GET /api/teacher/questions
const getQuestions = async (req, res) => {
  try {
    const { subjectId, difficulty, search } = req.query;
    const filter = { teacherId: req.user._id };

    if (subjectId) filter.subjectId = subjectId;
    if (difficulty && ['easy', 'medium', 'hard'].includes(difficulty)) {
      filter.difficulty = difficulty;
    }
    if (search && search.trim()) {
      filter.content = { $regex: search.trim(), $options: 'i' };
    }

    const questions = await Question.find(filter)
      .populate('subjectId', 'name subjectCode')
      .sort({ createdAt: -1 });

    res.status(200).json(questions);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// POST /api/teacher/questions
const createQuestion = async (req, res) => {
  try {
    const { subjectId, content, options, correctAnswers, difficulty } = req.body;

    if (!subjectId || !content || !Array.isArray(options) || options.length < 2) {
      return res.status(400).json({ message: 'Thiếu thông tin câu hỏi hoặc ít hơn 2 đáp án.' });
    }
    if (!Array.isArray(correctAnswers) || correctAnswers.length === 0) {
      return res.status(400).json({ message: 'Cần chọn ít nhất 1 đáp án đúng.' });
    }

    const question = await Question.create({
      subjectId,
      content: content.trim(),
      options,
      correctAnswers,
      difficulty: ['easy', 'medium', 'hard'].includes(difficulty) ? difficulty : 'easy',
      teacherId: req.user._id,
    });

    res.status(201).json(question);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// PUT /api/teacher/questions/:id
const updateQuestion = async (req, res) => {
  try {
    const question = await Question.findById(req.params.id);
    if (!question) {
      return res.status(404).json({ message: 'Không tìm thấy câu hỏi.' });
    }

    if (
      question.teacherId.toString() !== req.user._id.toString() &&
      req.user.role !== 'admin'
    ) {
      return res.status(403).json({ message: 'Bạn không có quyền sửa câu hỏi này.' });
    }

    const { subjectId, content, options, correctAnswers, difficulty } = req.body;
    if (subjectId) question.subjectId = subjectId;
    if (content) question.content = content.trim();
    if (Array.isArray(options) && options.length >= 2) question.options = options;
    if (Array.isArray(correctAnswers) && correctAnswers.length > 0) {
      question.correctAnswers = correctAnswers;
    }
    if (difficulty && ['easy', 'medium', 'hard'].includes(difficulty)) {
      question.difficulty = difficulty;
    }

    const updated = await question.save();
    res.status(200).json(updated);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// DELETE /api/teacher/questions/:id
const deleteQuestion = async (req, res) => {
  try {
    const question = await Question.findById(req.params.id);
    if (!question) {
      return res.status(404).json({ message: 'Không tìm thấy câu hỏi.' });
    }

    if (
      question.teacherId.toString() !== req.user._id.toString() &&
      req.user.role !== 'admin'
    ) {
      return res.status(403).json({ message: 'Bạn không có quyền xóa câu hỏi này.' });
    }

    await question.deleteOne();
    res.status(200).json({ message: 'Đã xóa câu hỏi.' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// POST /api/teacher/questions/import
const importQuestions = async (req, res) => {
  try {
    const { questions } = req.body;
    if (!Array.isArray(questions) || questions.length === 0) {
      return res.status(400).json({ message: 'Danh sách câu hỏi nhập vào trống.' });
    }

    const validDocs = [];
    let errorCount = 0;

    for (const item of questions) {
      const opts = Array.isArray(item.options) ? item.options.filter(Boolean) : [];
      const corrects = Array.isArray(item.correctAnswers)
        ? item.correctAnswers.filter((c) => opts.includes(c))
        : [];
      const diff = ['easy', 'medium', 'hard'].includes(item.difficulty)
        ? item.difficulty
        : 'easy';

      if (!item.subjectId || !item.content || opts.length < 2 || corrects.length === 0) {
        errorCount += 1;
        continue;
      }

      validDocs.push({
        subjectId: item.subjectId,
        content: String(item.content).trim(),
        options: opts,
        correctAnswers: corrects,
        difficulty: diff,
        teacherId: req.user._id,
      });
    }

    const inserted = validDocs.length > 0 ? await Question.insertMany(validDocs) : [];
    res.status(201).json({
      insertedCount: inserted.length,
      errorCount,
      data: inserted,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getQuestions,
  createQuestion,
  updateQuestion,
  deleteQuestion,
  importQuestions,
};
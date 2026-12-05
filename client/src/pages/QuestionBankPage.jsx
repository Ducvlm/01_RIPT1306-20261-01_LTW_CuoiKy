import React, { useEffect, useState } from 'react';
import {
  fetchSubjects,
  fetchQuestions,
  createQuestion,
  updateQuestion,
  deleteQuestion,
  importQuestionsApi,
} from '../api/teacherApi';

const DIFFICULTY_MAP = {
  easy: { label: 'Dễ', style: 'bg-green-100 text-green-700' },
  medium: { label: 'Trung bình', style: 'bg-amber-100 text-amber-700' },
  hard: { label: 'Khó', style: 'bg-red-100 text-red-700' },
};

const FALLBACK_SUBJECTS = [
  { _id: 'sub-oop-java', code: '', name: 'Lập trình hướng đối tượng Java' },
  { _id: 'sub-js', code: '', name: 'Lập trình với JavaScript' },
  { _id: 'sub-db', code: '', name: 'Cơ sở dữ liệu' },
];

const INITIAL_FORM = {
  subjectId: '',
  content: '',
  difficulty: 'easy',
  questionType: 'single',
  options: ['', '', '', ''],
  correctAnswers: [],
};

const unwrapList = (res) => {
  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.data)) return res.data;
  if (Array.isArray(res?.data?.data)) return res.data.data;
  if (Array.isArray(res?.subjects)) return res.subjects;
  if (Array.isArray(res?.questions)) return res.questions;
  return [];
};

const unwrapObject = (res) => {
  if (res && typeof res === 'object' && !Array.isArray(res)) {
    return res.data && typeof res.data === 'object' ? res.data : res;
  }
  return {};
};

const formatSubjectLabel = (sub) => {
  const code = sub?.code || sub?.subjectCode || '';
  const name = sub?.name || sub?.subjectName || 'Môn học';
  return code ? `${code} - ${name}` : name;
};

const QuestionBankPage = () => {
  const [subjects, setSubjects] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(false);

  const [filterSubject, setFilterSubject] = useState('');
  const [filterDifficulty, setFilterDifficulty] = useState('all');
  const [searchKeyword, setSearchKeyword] = useState('');

  const [formData, setFormData] = useState(INITIAL_FORM);
  const [editingId, setEditingId] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    const loadSubjects = async () => {
      try {
        const res = await fetchSubjects();
        const list = unwrapList(res);
        const finalSubjects = list.length > 0 ? list : FALLBACK_SUBJECTS;
        setSubjects(finalSubjects);
        if (finalSubjects.length > 0) {
          setFormData((prev) => ({
            ...prev,
            subjectId: prev.subjectId || finalSubjects[0]._id,
          }));
        }
      } catch (_) {
        setSubjects(FALLBACK_SUBJECTS);
        setFormData((prev) => ({
          ...prev,
          subjectId: prev.subjectId || FALLBACK_SUBJECTS[0]._id,
        }));
      }
    };
    loadSubjects();
  }, []);

  const loadQuestions = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await fetchQuestions({
        subjectId: filterSubject || undefined,
        difficulty: filterDifficulty !== 'all' ? filterDifficulty : undefined,
        search: searchKeyword.trim() || undefined,
      });
      setQuestions(unwrapList(res));
    } catch (_) {
      setQuestions([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadQuestions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterSubject, filterDifficulty]);

  const handleOptionChange = (index, newValue) => {
    const oldValue = formData.options[index];
    const updatedOptions = formData.options.map((item, idx) =>
      idx === index ? newValue : item
    );
    const updatedCorrect = formData.correctAnswers.map((ans) =>
      ans === oldValue ? newValue : ans
    );

    setFormData((prev) => ({
      ...prev,
      options: updatedOptions,
      correctAnswers: updatedCorrect,
    }));
  };

  const handleSelectCorrect = (optionText) => {
    const trimmed = optionText.trim();
    if (!trimmed) return;

    if (formData.questionType === 'single') {
      setFormData((prev) => ({ ...prev, correctAnswers: [trimmed] }));
    } else {
      const alreadySelected = formData.correctAnswers.includes(trimmed);
      setFormData((prev) => ({
        ...prev,
        correctAnswers: alreadySelected
          ? prev.correctAnswers.filter((item) => item !== trimmed)
          : [...prev.correctAnswers, trimmed],
      }));
    }
  };

  const handleQuestionTypeChange = (nextType) => {
    setFormData((prev) => ({
      ...prev,
      questionType: nextType,
      correctAnswers:
        nextType === 'single' && prev.correctAnswers.length > 1
          ? [prev.correctAnswers[0]]
          : prev.correctAnswers,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const validOptions = formData.options.map((o) => o.trim()).filter(Boolean);
    const validCorrect = formData.correctAnswers
      .map((a) => a.trim())
      .filter((a) => validOptions.includes(a));

    if (!formData.subjectId) return setErrorMsg('Vui lòng chọn môn học.');
    if (!formData.content.trim()) return setErrorMsg('Vui lòng nhập nội dung câu hỏi.');
    if (validOptions.length < 2) return setErrorMsg('Cần nhập ít nhất 2 phương án trả lời.');
    if (validCorrect.length === 0) return setErrorMsg('Vui lòng chọn ít nhất 1 đáp án đúng.');

    const payload = {
      subjectId: formData.subjectId,
      content: formData.content.trim(),
      difficulty: formData.difficulty,
      questionType: formData.questionType,
      options: validOptions,
      correctAnswers: validCorrect,
    };

    try {
      if (editingId) {
        await updateQuestion(editingId, payload);
        setSuccessMsg('Đã cập nhật câu hỏi thành công!');
      } else {
        await createQuestion(payload);
        setSuccessMsg('Đã thêm câu hỏi vào ngân hàng!');
      }
      setEditingId(null);
      setFormData({ ...INITIAL_FORM, subjectId: formData.subjectId });
      loadQuestions();
    } catch (err) {
      setErrorMsg(err.message || 'Lưu câu hỏi thất bại.');
    }
  };

  const handleEditClick = (question) => {
    setErrorMsg('');
    setSuccessMsg('');
    setEditingId(question._id);

    const padded = [...(question.options || [])];
    while (padded.length < 4) padded.push('');

    const subRef = question.subjectId || question.subject;
    const detectedType =
      question.questionType ||
      ((question.correctAnswers || []).length > 1 ? 'multiple' : 'single');

    setFormData({
      subjectId: subRef?._id || subRef || '',
      content: question.content || '',
      difficulty: question.difficulty || 'easy',
      questionType: detectedType,
      options: padded,
      correctAnswers: question.correctAnswers || [],
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteClick = async (id) => {
    if (!window.confirm('Bạn có chắc muốn xóa câu hỏi này khỏi ngân hàng?')) return;
    setErrorMsg('');
    setSuccessMsg('');
    try {
      await deleteQuestion(id);
      setSuccessMsg('Đã xóa câu hỏi.');
      loadQuestions();
    } catch (err) {
      setErrorMsg(err.message || 'Không thể xóa câu hỏi.');
    }
  };

  const handleImportCsv = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    setSuccessMsg('');

    if (!formData.subjectId) {
      setErrorMsg('Hãy chọn môn học ở form trước khi nhập file CSV.');
      e.target.value = '';
      return;
    }

    try {
      const rawText = await file.text();
      const lines = rawText.split(/\r?\n/).filter((line) => line.trim());
      const rows = lines[0]?.toLowerCase().includes('content') ? lines.slice(1) : lines;

      const parsedQuestions = rows.map((line) => {
        const [content, difficulty, questionType, opt1, opt2, opt3, opt4, correctStr] = line
          .split(',')
          .map((cell) => cell.trim());

        return {
          subjectId: formData.subjectId,
          content,
          difficulty: ['easy', 'medium', 'hard'].includes(difficulty) ? difficulty : 'easy',
          questionType: questionType === 'multiple' ? 'multiple' : 'single',
          options: [opt1, opt2, opt3, opt4].filter(Boolean),
          correctAnswers: correctStr ? correctStr.split('|').map((s) => s.trim()) : [],
        };
      });

      const res = await importQuestionsApi(parsedQuestions);
      const resultData = unwrapObject(res);
      setSuccessMsg(
        `Nhập hoàn tất: ${resultData.insertedCount ?? 0} câu thành công, ${resultData.errorCount ?? 0} dòng lỗi.`
      );
      loadQuestions();
    } catch (err) {
      setErrorMsg(err.message || 'Lỗi khi nhập file CSV.');
    } finally {
      e.target.value = '';
    }
  }
  return (
    <div className="max-w-5xl mx-auto p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-gray-800">Ngân hàng câu hỏi</h1>
        <label className="cursor-pointer bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg text-sm font-medium">
          + Nhập câu hỏi từ CSV
          <input type="file" accept=".csv" onChange={handleImportCsv} className="hidden" />
        </label>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-lg bg-red-50 text-red-700 text-sm border border-red-200">
          {errorMsg}
        </div>
      )}
      {successMsg && (
        <div className="p-3 rounded-lg bg-green-50 text-green-700 text-sm border border-green-200">
          {successMsg}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 space-y-4"
      >
        <h2 className="text-lg font-semibold text-gray-800">
          {editingId ? 'Chỉnh sửa câu hỏi' : 'Soạn câu hỏi mới'}
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Môn học</label>
            <select
              value={formData.subjectId}
              onChange={(e) => setFormData((prev) => ({ ...prev, subjectId: e.target.value }))}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
            >
              <option value="">-- Chọn môn học --</option>
              {subjects.map((sub) => (
                <option key={sub._id} value={sub._id}>
                  {formatSubjectLabel(sub)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Độ khó</label>
            <select
              value={formData.difficulty}
              onChange={(e) => setFormData((prev) => ({ ...prev, difficulty: e.target.value }))}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
            >
              <option value="easy">Dễ</option>
              <option value="medium">Trung bình</option>
              <option value="hard">Khó</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Loại câu hỏi</label>
            <select
              value={formData.questionType}
              onChange={(e) => handleQuestionTypeChange(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
            >
              <option value="single">1 đáp án đúng</option>
              <option value="multiple">Nhiều đáp án đúng</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Nội dung câu hỏi</label>
          <textarea
            rows={3}
            placeholder="Nhập nội dung câu hỏi..."
            value={formData.content}
            onChange={(e) => setFormData((prev) => ({ ...prev, content: e.target.value }))}
            className="w-full border border-gray-300 rounded-lg p-3 text-sm"
          />
        </div>

        <div className="space-y-2">
          <p className="text-sm font-medium text-gray-700">
            Các phương án (đánh dấu vào đáp án đúng):
          </p>
          {formData.options.map((opt, idx) => {
            const checked = opt.trim() !== '' && formData.correctAnswers.includes(opt.trim());
            return (
              <div key={idx} className="flex items-center gap-3">
                <input
                  type={formData.questionType === 'single' ? 'radio' : 'checkbox'}
                  name="correctOption"
                  checked={checked}
                  onChange={() => handleSelectCorrect(opt)}
                  className="w-4 h-4 accent-indigo-600"
                />
                <input
                  type="text"
                  placeholder={`Đáp án ${idx + 1}`}
                  value={opt}
                  onChange={(e) => handleOptionChange(idx, e.target.value)}
                  className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>
            );
          })}
        </div>

        <div className="flex gap-3 pt-2">
          <button
            type="submit"
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2 rounded-lg text-sm font-medium"
          >
            {editingId ? 'Cập nhật câu hỏi' : 'Lưu câu hỏi'}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setFormData({ ...INITIAL_FORM, subjectId: formData.subjectId });
              }}
              className="bg-gray-200 hover:bg-gray-300 text-gray-700 px-4 py-2 rounded-lg text-sm"
            >
              Hủy sửa
            </button>
          )}
        </div>
      </form>

      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-gray-800">
            Danh sách câu hỏi ({questions.length})
          </h2>

          <div className="flex flex-wrap gap-2">
            <select
              value={filterSubject}
              onChange={(e) => setFilterSubject(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm"
            >
              <option value="">Tất cả môn học</option>
              {subjects.map((sub) => (
                <option key={sub._id} value={sub._id}>
                  {formatSubjectLabel(sub)}
                </option>
              ))}
            </select>

            <select
              value={filterDifficulty}
              onChange={(e) => setFilterDifficulty(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm"
            >
              <option value="all">Tất cả độ khó</option>
              <option value="easy">Dễ</option>
              <option value="medium">Trung bình</option>
              <option value="hard">Khó</option>
            </select>

            <input
              type="text"
              placeholder="Tìm nội dung..."
              value={searchKeyword}
              onChange={(e) => setSearchKeyword(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && loadQuestions()}
              className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm"
            />
            <button
              type="button"
              onClick={loadQuestions}
              className="bg-gray-800 text-white px-3 py-1.5 rounded-lg text-sm"
            >
              Tìm
            </button>
          </div>
        </div>

        {loading ? (
          <p className="text-sm text-gray-500">Đang tải câu hỏi...</p>
        ) : questions.length === 0 ? (
          <p className="text-sm text-gray-500">Chưa có câu hỏi nào phù hợp.</p>
        ) : (
          <div className="divide-y">
            {questions.map((q, index) => {
              const diffInfo = DIFFICULTY_MAP[q.difficulty] || DIFFICULTY_MAP.easy;
              const subObj = q.subjectId || q.subject;
              const isMulti =
                q.questionType === 'multiple' || (q.correctAnswers || []).length > 1;

              return (
                <div key={q._id} className="py-4 flex justify-between items-start gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-semibold text-indigo-600">
                        {subObj?.code || subObj?.subjectCode || subObj?.name || 'Môn học'}
                      </span>
                      <span className={`px-2 py-0.5 rounded-full font-medium ${diffInfo.style}`}>
                        {diffInfo.label}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">
                        {isMulti ? 'Nhiều đáp án' : '1 đáp án'}
                      </span>
                    </div>
                    <p className="font-medium text-gray-800">
                      Câu {index + 1}: {q.content}
                    </p>
                    <ul className="text-sm text-gray-600 list-disc pl-5">
                      {(q.options || []).map((opt, idx) => {
                        const isRight = q.correctAnswers?.includes(opt);
                        return (
                          <li
                            key={idx}
                            className={isRight ? 'text-green-700 font-semibold' : ''}
                          >
                            {opt} {isRight && '✓'}
                          </li>
                        );
                      })}
                    </ul>
                  </div>

                  <div className="flex gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleEditClick(q)}
                      className="px-3 py-1 text-xs rounded bg-amber-100 text-amber-800 hover:bg-amber-200"
                    >
                      Sửa
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteClick(q._id)}
                      className="px-3 py-1 text-xs rounded bg-red-100 text-red-700 hover:bg-red-200"
                    >
                      Xóa
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default QuestionBankPage;
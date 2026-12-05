import React, { useEffect, useMemo, useState } from 'react';
import { fetchSubjects, fetchQuestions, createExamApi } from '../api/teacherApi';

const INITIAL = {
  title: '', examCode: '', subjectId: '',
  duration: 45, openTime: '', closeTime: '', maxAttempts: 1,
};
const inputCls = 'w-full border border-gray-300 rounded-lg px-3 py-2 text-sm';

const TeacherExamCreate = () => {
  const [form, setForm] = useState(INITIAL);
  const [subjects, setSubjects] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [mode, setMode] = useState('manual');
  const [selectedIds, setSelectedIds] = useState([]);
  const [random, setRandom] = useState({ easy: 0, medium: 0, hard: 0 });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    fetchSubjects()
      .then((list) => {
        const arr = Array.isArray(list) ? list : [];
        setSubjects(arr);
        if (arr.length > 0) setForm((p) => ({ ...p, subjectId: p.subjectId || arr[0]._id }));
      })
      .catch((err) => setError(err.message));
  }, []);

  useEffect(() => {
    if (!form.subjectId) return;
    setSelectedIds([]);
    fetchQuestions({ subjectId: form.subjectId })
      .then((list) => setQuestions(Array.isArray(list) ? list : []))
      .catch((err) => setError(err.message));
  }, [form.subjectId]);

  const available = useMemo(() => ({
    easy: questions.filter((q) => q.difficulty === 'easy').length,
    medium: questions.filter((q) => q.difficulty === 'medium').length,
    hard: questions.filter((q) => q.difficulty === 'hard').length,
  }), [questions]);

  const setField = (e) => setForm((p) => ({ ...p, [e.target.name]: e.target.value }));
  const toggleQuestion = (id) =>
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (!form.title.trim()) return setError('Vui lòng nhập tên đề thi.');
    if (!form.subjectId) return setError('Vui lòng chọn môn học.');
    if (!form.openTime || !form.closeTime) return setError('Vui lòng chọn giờ mở và giờ đóng.');
    if (mode === 'manual' && selectedIds.length === 0) return setError('Hãy chọn ít nhất 1 câu hỏi.');

    setSubmitting(true);
    try {
      const exam = await createExamApi({
        title: form.title,
        examCode: form.examCode,
        subjectId: form.subjectId,
        duration: Number(form.duration),
        maxAttempts: Number(form.maxAttempts),
        openTime: new Date(form.openTime).toISOString(),
        closeTime: new Date(form.closeTime).toISOString(),
        selectionMode: mode,
        questionIds: mode === 'manual' ? selectedIds : [],
        randomConfig: mode === 'random' ? random : undefined,
      });
      setSuccess(`Đã tạo đề thi! Mã đề để thí sinh vào thi: ${exam.examCode}`);
      setForm((p) => ({ ...INITIAL, subjectId: p.subjectId }));
      setSelectedIds([]);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="max-w-4xl mx-auto p-6 space-y-5">
      <h1 className="text-2xl font-bold text-gray-800">Tạo & mở kỳ thi</h1>
      {error && <div className="p-3 rounded-lg bg-red-50 text-red-700 text-sm border border-red-200">{error}</div>}
      {success && <div className="p-3 rounded-lg bg-green-50 text-green-700 text-sm border border-green-200">{success}</div>}

      <div className="bg-white p-6 rounded-xl border border-gray-200 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div><label className="block text-sm font-medium mb-1">Tên đề thi</label>
          <input name="title" value={form.title} onChange={setField} className={inputCls} /></div>
        <div><label className="block text-sm font-medium mb-1">Mã đề (bỏ trống để tự sinh)</label>
          <input name="examCode" value={form.examCode} onChange={setField} className={inputCls} /></div>
        <div><label className="block text-sm font-medium mb-1">Môn học</label>
          <select name="subjectId" value={form.subjectId} onChange={setField} className={inputCls}>
            {subjects.map((s) => <option key={s._id} value={s._id}>{s.subjectCode} - {s.name}</option>)}
          </select></div>
        <div><label className="block text-sm font-medium mb-1">Thời gian làm bài (phút)</label>
          <input type="number" min="1" name="duration" value={form.duration} onChange={setField} className={inputCls} /></div>
        <div><label className="block text-sm font-medium mb-1">Giờ mở đề</label>
          <input type="datetime-local" name="openTime" value={form.openTime} onChange={setField} className={inputCls} /></div>
        <div><label className="block text-sm font-medium mb-1">Giờ đóng đề</label>
          <input type="datetime-local" name="closeTime" value={form.closeTime} onChange={setField} className={inputCls} /></div>
        <div><label className="block text-sm font-medium mb-1">Số lần thi tối đa</label>
          <input type="number" min="1" name="maxAttempts" value={form.maxAttempts} onChange={setField} className={inputCls} /></div>
      </div>

      <div className="flex gap-3">
        {['manual', 'random'].map((m) => (
          <button type="button" key={m} onClick={() => setMode(m)}
            className={`px-4 py-2 rounded-lg text-sm font-medium ${mode === m ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-700'}`}>
            {m === 'manual' ? 'Chọn thủ công' : 'Bốc ngẫu nhiên theo độ khó'}
          </button>
        ))}
      </div>

      {mode === 'manual' ? (
        <div className="bg-white p-4 rounded-xl border border-gray-200">
          <p className="text-sm font-medium mb-2">Câu hỏi trong ngân hàng ({selectedIds.length} đã chọn)</p>
          <div className="max-h-80 overflow-y-auto divide-y">
            {questions.length === 0 && <p className="text-sm text-gray-500 p-2">Môn này chưa có câu hỏi.</p>}
            {questions.map((q) => (
              <label key={q._id} className="flex items-start gap-2 p-2 text-sm cursor-pointer hover:bg-gray-50">
                <input type="checkbox" checked={selectedIds.includes(q._id)} onChange={() => toggleQuestion(q._id)} className="mt-1" />
                <span>{q.content} <em className="text-gray-400">({q.difficulty})</em></span>
              </label>
            ))}
          </div>
        </div>
      ) : (
        <div className="bg-white p-4 rounded-xl border border-gray-200 grid grid-cols-3 gap-4">
          {[['easy', 'Dễ'], ['medium', 'Trung bình'], ['hard', 'Khó']].map(([key, label]) => (
            <div key={key}>
              <label className="block text-sm font-medium mb-1">Số câu {label} (có {available[key]})</label>
              <input type="number" min="0" max={available[key]} value={random[key]}
                onChange={(e) => setRandom((p) => ({ ...p, [key]: Number(e.target.value) }))} className={inputCls} />
            </div>
          ))}
        </div>
      )}

      <button disabled={submitting} className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white px-6 py-2.5 rounded-lg text-sm font-medium">
        {submitting ? 'Đang tạo...' : 'Xác nhận tạo đề'}
      </button>
    </form>
  );
};

export default TeacherExamCreate;
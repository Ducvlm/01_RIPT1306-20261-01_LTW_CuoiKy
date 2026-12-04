import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Clock,
  Calendar,
  User,
  Award,
  AlertCircle,
} from 'lucide-react';
import axiosClient from '../api/axiosClient';

const DIFFICULTY_LABEL = {
  easy: { text: 'Dễ', cls: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20' },
  medium: { text: 'Trung bình', cls: 'bg-amber-50 text-amber-700 ring-amber-600/20' },
  hard: { text: 'Khó', cls: 'bg-rose-50 text-rose-700 ring-rose-600/20' },
};

const formatDateTime = (iso) => {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
};

const formatDuration = (seconds) => {
  if (seconds === null || seconds === undefined) return '—';
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  if (m === 0) return `${s} giây`;
  return `${m} phút ${s < 10 ? '0' : ''}${s} giây`;
};

const AttemptDetail = () => {
  const { attemptId } = useParams();
  const navigate = useNavigate();

  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    let cancelled = false;
    const fetchDetail = async () => {
      try {
        setLoading(true);
        setError('');
        const res = await axiosClient.get(`/results/attempt/${attemptId}`);
        if (!cancelled) {
          setDetail(res);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Không thể tải chi tiết bài làm!');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchDetail();
    return () => {
      cancelled = true;
    };
  }, [attemptId]);

  const counts = useMemo(() => {
    const list = detail?.questions || [];
    const correct = list.filter((q) => q.isCorrect).length;
    const unanswered = list.filter((q) => q.isUnanswered).length;
    const wrong = list.length - correct - unanswered;
    return { total: list.length, correct, wrong, unanswered };
  }, [detail]);

  const filteredQuestions = useMemo(() => {
    const list = detail?.questions || [];
    if (filter === 'correct') return list.filter((q) => q.isCorrect);
    if (filter === 'wrong') return list.filter((q) => !q.isCorrect && !q.isUnanswered);
    if (filter === 'unanswered') return list.filter((q) => q.isUnanswered);
    return list;
  }, [detail, filter]);

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-4">
        <div className="h-32 rounded-xl bg-slate-200/70 animate-pulse" />
        <div className="h-48 rounded-xl bg-slate-200/70 animate-pulse" />
        <div className="h-48 rounded-xl bg-slate-200/70 animate-pulse" />
      </div>
    );
  }

  if (error || !detail) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <div className="bg-white rounded-2xl border border-slate-200 p-8 shadow-sm">
          <AlertCircle size={40} className="mx-auto text-rose-500 mb-3" />
          <h2 className="text-lg font-bold text-slate-900">Không thể hiển thị bài làm</h2>
          <p className="text-sm text-slate-500 mt-2">{error || 'Dữ liệu không tồn tại.'}</p>
          <button
            onClick={() => navigate(-1)}
            className="mt-6 inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium transition cursor-pointer"
          >
            <ArrowLeft size={16} />
            Quay lại
          </button>
        </div>
      </div>
    );
  }

  const isPassed = detail.score >= 5;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Nút quay lại */}
      <div className="flex items-center justify-between gap-3 mb-6">
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-indigo-600 transition cursor-pointer"
        >
          <ArrowLeft size={16} />
          Quay lại
        </button>
        <button
          onClick={() => navigate('/history')}
          className="text-xs font-medium text-indigo-600 hover:text-indigo-700 cursor-pointer"
        >
          Xem tất cả lịch sử thi →
        </button>
      </div>

      {/* Thẻ tổng quan kết quả */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 mb-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="px-2.5 py-0.5 rounded-md bg-indigo-50 text-indigo-700 font-mono text-xs font-semibold">
                {detail.exam?.examCode}
              </span>
              {detail.exam?.subject && (
                <span className="text-xs font-medium text-slate-500">
                  {detail.exam.subject.name} ({detail.exam.subject.subjectCode})
                </span>
              )}
            </div>
            <h1 className="text-2xl font-bold text-slate-900">{detail.exam?.title}</h1>

            <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <User size={14} className="text-slate-400" />
                Thí sinh: <strong className="text-slate-800">{detail.student?.username}</strong>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Calendar size={14} className="text-slate-400" />
                Nộp lúc: <strong className="text-slate-800">{formatDateTime(detail.submittedAt)}</strong>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock size={14} className="text-slate-400" />
                Thời gian làm: <strong className="text-slate-800">{formatDuration(detail.durationSeconds)}</strong>
              </span>
            </div>
          </div>

          <div
            className={`shrink-0 rounded-2xl px-6 py-4 text-center border ${
              isPassed
                ? 'bg-emerald-50/70 border-emerald-200'
                : 'bg-rose-50/70 border-rose-200'
            }`}
          >
            <div className="flex items-center justify-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-600">
              <Award size={15} className={isPassed ? 'text-emerald-600' : 'text-rose-600'} />
              Điểm số
            </div>
            <div
              className={`mt-1 text-3xl font-extrabold ${
                isPassed ? 'text-emerald-700' : 'text-rose-700'
              }`}
            >
              {detail.score} <span className="text-base font-semibold text-slate-500">/ 10</span>
            </div>
            <div className="mt-1 text-xs font-medium text-slate-600">
              Đúng {detail.correctCount} / {detail.totalQuestions} câu •{' '}
              <span className={isPassed ? 'text-emerald-700 font-semibold' : 'text-rose-700 font-semibold'}>
                {isPassed ? 'Đạt' : 'Chưa đạt'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Bộ lọc câu hỏi */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <h2 className="text-base font-bold text-slate-900">
          Chi tiết bài làm & Đáp án ({filteredQuestions.length} câu)
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          {[
            { key: 'all', label: `Tất cả (${counts.total})` },
            { key: 'correct', label: `Đúng (${counts.correct})` },
            { key: 'wrong', label: `Sai (${counts.wrong})` },
            { key: 'unanswered', label: `Chưa trả lời (${counts.unanswered})` },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setFilter(tab.key)}
              className={`h-8 px-3 rounded-lg text-xs font-medium transition cursor-pointer ${
                filter === tab.key
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Danh sách câu hỏi chi tiết */}
      <div className="space-y-4">
        {filteredQuestions.map((q) => {
          const diff = DIFFICULTY_LABEL[q.difficulty] || {
            text: q.difficulty || '—',
            cls: 'bg-slate-100 text-slate-600 ring-slate-500/20',
          };

          return (
            <div
              key={q._id}
              className={`bg-white rounded-xl border shadow-sm p-5 ${
                q.isCorrect
                  ? 'border-emerald-200/80'
                  : q.isUnanswered
                  ? 'border-slate-200'
                  : 'border-rose-200/80'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
                <div className="flex items-start gap-2.5">
                  <span className="shrink-0 w-7 h-7 rounded-lg bg-slate-100 text-slate-800 text-xs font-bold flex items-center justify-center mt-0.5">
                    {q.order}
                  </span>
                  <div>
                    <h3 className="text-sm sm:text-base font-semibold text-slate-900 leading-snug">
                      {q.content}
                    </h3>
                    <div className="flex flex-wrap items-center gap-2 mt-1.5">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[11px] font-medium ring-1 ring-inset ${diff.cls}`}
                      >
                        {diff.text}
                      </span>
                      {q.isMultipleChoice && (
                        <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-indigo-50 text-indigo-700">
                          Nhiều đáp án đúng
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {q.isCorrect ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold">
                    <CheckCircle2 size={14} /> Chính xác
                  </span>
                ) : q.isUnanswered ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 text-xs font-semibold">
                    <HelpCircle size={14} /> Chưa trả lời
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 text-xs font-semibold">
                    <XCircle size={14} /> Chưa chính xác
                  </span>
                )}
              </div>

              <div className="space-y-2">
                {q.options.map((opt, idx) => {
                  const isSelected = q.selectedOptions.includes(opt);
                  const isCorrectOpt = q.correctAnswers.includes(opt);

                  let optionStyle = 'border-slate-200 bg-white text-slate-700';
                  let badge = null;

                  if (isSelected && isCorrectOpt) {
                    optionStyle = 'border-emerald-400 bg-emerald-50/70 text-emerald-950';
                    badge = (
                      <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded">
                        Bạn chọn • Đúng
                      </span>
                    );
                  } else if (isSelected && !isCorrectOpt) {
                    optionStyle = 'border-rose-400 bg-rose-50/70 text-rose-950';
                    badge = (
                      <span className="text-[11px] font-semibold text-rose-700 bg-rose-100 px-2 py-0.5 rounded">
                        Bạn chọn • Sai
                      </span>
                    );
                  } else if (!isSelected && isCorrectOpt) {
                    optionStyle = 'border-emerald-300 bg-emerald-50/40 text-emerald-900 border-dashed';
                    badge = (
                      <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-100/80 px-2 py-0.5 rounded">
                        Đáp án đúng
                      </span>
                    );
                  }

                  return (
                    <div
                      key={idx}
                      className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg border text-sm ${optionStyle}`}
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="font-semibold text-xs text-slate-500">
                          {String.fromCharCode(65 + idx)}.
                        </span>
                        <span>{opt}</span>
                      </div>
                      {badge}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default AttemptDetail;

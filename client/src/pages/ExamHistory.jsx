import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  History,
  Award,
  TrendingUp,
  CheckCircle2,
  Search,
  Eye,
  Clock,
  BookOpen,
  AlertCircle,
  ClipboardList,
} from 'lucide-react';
import axiosClient from '../api/axiosClient';

const formatDateTime = (iso) => {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const formatDuration = (seconds) => {
  if (seconds === null || seconds === undefined) return '—';
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  if (m === 0) return `${s} giây`;
  return `${m} phút ${s < 10 ? '0' : ''}${s} giây`;
};

const getScoreBadge = (score) => {
  if (score >= 8) return 'bg-emerald-50 text-emerald-700 ring-emerald-600/20';
  if (score >= 5) return 'bg-indigo-50 text-indigo-700 ring-indigo-600/20';
  return 'bg-rose-50 text-rose-700 ring-rose-600/20';
};

const ExamHistory = () => {
  const navigate = useNavigate();
  const [data, setData] = useState({ summary: null, history: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');

  useEffect(() => {
    let cancelled = false;
    const fetchHistory = async () => {
      try {
        setLoading(true);
        setError('');
        const res = await axiosClient.get('/results/my-history');
        if (!cancelled) {
          setData({
            summary: res.summary || {
              totalAttempts: 0,
              avgScore: 0,
              highestScore: 0,
              passedCount: 0,
            },
            history: Array.isArray(res.history) ? res.history : [],
          });
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Không thể tải lịch sử thi!');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchHistory();
    return () => {
      cancelled = true;
    };
  }, []);

  const filteredHistory = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return data.history.filter((item) => {
      const matchKeyword =
        !keyword ||
        (item.examTitle || '').toLowerCase().includes(keyword) ||
        (item.examCode || '').toLowerCase().includes(keyword) ||
        (item.subject?.name || '').toLowerCase().includes(keyword) ||
        (item.subject?.subjectCode || '').toLowerCase().includes(keyword);

      const matchStatus =
        filterStatus === 'all' ||
        (filterStatus === 'passed' && item.score >= 5) ||
        (filterStatus === 'failed' && item.score < 5);

      return matchKeyword && matchStatus;
    });
  }, [data.history, search, filterStatus]);

  const summary = data.summary || {
    totalAttempts: 0,
    avgScore: 0,
    highestScore: 0,
    passedCount: 0,
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-medium text-indigo-600 mb-1">
            <History size={15} />
            Hồ sơ thí sinh
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Lịch sử thi cá nhân
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Theo dõi toàn bộ kết quả các kỳ thi bạn đã hoàn thành và xem lại đáp án chi tiết.
          </p>
        </div>
        <button
          onClick={() => navigate('/exams')}
          className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium shadow-sm transition cursor-pointer"
        >
          <ClipboardList size={16} />
          Vào phòng thi
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Tổng lượt đã thi</span>
            <div className="w-9 h-9 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <History size={18} />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold text-slate-900">
            {loading ? '—' : summary.totalAttempts}
          </div>
          <p className="text-xs text-slate-500 mt-1">Bài thi đã hoàn thành</p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Điểm trung bình</span>
            <div className="w-9 h-9 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center">
              <TrendingUp size={18} />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold text-indigo-600">
            {loading ? '—' : `${summary.avgScore} / 10`}
          </div>
          <p className="text-xs text-slate-500 mt-1">Tính trên thang điểm 10</p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Điểm cao nhất</span>
            <div className="w-9 h-9 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <Award size={18} />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold text-slate-900">
            {loading ? '—' : `${summary.highestScore} / 10`}
          </div>
          <p className="text-xs text-slate-500 mt-1">Thành tích tốt nhất của bạn</p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Số bài đạt (≥ 5.0)</span>
            <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 size={18} />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold text-emerald-600">
            {loading ? '—' : `${summary.passedCount} / ${summary.totalAttempts}`}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {!loading && summary.totalAttempts > 0
              ? `Tỷ lệ đạt ${Math.round((summary.passedCount / summary.totalAttempts) * 100)}%`
              : 'Chưa có dữ liệu'}
          </p>
        </div>
      </div>

      {/* Bộ lọc & Tìm kiếm */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm theo tên kỳ thi, mã đề hoặc môn học..."
              className="w-full h-10 pl-9 pr-3 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />
          </div>

          <div className="flex items-center gap-2">
            {[
              { key: 'all', label: 'Tất cả' },
              { key: 'passed', label: 'Đạt (≥ 5.0)' },
              { key: 'failed', label: 'Chưa đạt (< 5.0)' },
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() => setFilterStatus(tab.key)}
                className={`h-9 px-3 rounded-lg text-xs font-medium transition cursor-pointer ${
                  filterStatus === tab.key
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Nội dung bảng */}
        {loading ? (
          <div className="p-8 space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-14 rounded-lg bg-slate-100 animate-pulse" />
            ))}
          </div>
        ) : error ? (
          <div className="p-10 text-center">
            <AlertCircle size={36} className="mx-auto text-rose-500 mb-3" />
            <p className="text-sm font-medium text-slate-800">{error}</p>
          </div>
        ) : filteredHistory.length === 0 ? (
          <div className="p-12 text-center">
            <BookOpen size={40} className="mx-auto text-slate-300 mb-3" />
            <h3 className="text-base font-semibold text-slate-800">
              {data.history.length === 0
                ? 'Bạn chưa hoàn thành kỳ thi nào'
                : 'Không tìm thấy kết quả phù hợp'}
            </h3>
            <p className="text-sm text-slate-500 mt-1">
              {data.history.length === 0
                ? 'Hãy vào phòng thi và hoàn thành bài kiểm tra đầu tiên của bạn.'
                : 'Thử thay đổi từ khóa tìm kiếm hoặc bộ lọc trạng thái.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 px-5">Kỳ thi / Môn học</th>
                  <th className="py-3.5 px-4">Mã đề</th>
                  <th className="py-3.5 px-4 text-center">Số câu đúng</th>
                  <th className="py-3.5 px-4 text-center">Điểm số</th>
                  <th className="py-3.5 px-4">Thời gian nộp</th>
                  <th className="py-3.5 px-4">Thời lượng làm</th>
                  <th className="py-3.5 px-5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredHistory.map((item) => (
                  <tr
                    key={item.attemptId}
                    className="hover:bg-slate-50/70 transition-colors"
                  >
                    <td className="py-4 px-5">
                      <div className="font-semibold text-slate-900">
                        {item.examTitle}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {item.subject
                          ? `${item.subject.name} (${item.subject.subjectCode})`
                          : 'Chưa gắn môn học'}
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <span className="inline-flex px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 font-mono text-xs font-semibold">
                        {item.examCode}
                      </span>
                    </td>
                    <td className="py-4 px-4 text-center font-medium text-slate-700">
                      {item.correctCount} / {item.totalQuestions}
                    </td>
                    <td className="py-4 px-4 text-center">
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold ring-1 ring-inset ${getScoreBadge(
                          item.score
                        )}`}
                      >
                        {item.score} / 10
                      </span>
                    </td>
                    <td className="py-4 px-4 text-slate-600 text-xs">
                      {formatDateTime(item.submittedAt)}
                    </td>
                    <td className="py-4 px-4 text-slate-600 text-xs">
                      <span className="inline-flex items-center gap-1">
                        <Clock size={13} className="text-slate-400" />
                        {formatDuration(item.durationSeconds)}
                      </span>
                    </td>
                    <td className="py-4 px-5 text-right">
                      <button
                        onClick={() => navigate(`/results/${item.attemptId}`)}
                        className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold transition cursor-pointer"
                      >
                        <Eye size={14} />
                        Xem đáp án
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default ExamHistory;

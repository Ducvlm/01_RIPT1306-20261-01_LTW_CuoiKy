import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Search,
  Eye,
  Clock,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  FileSpreadsheet,
  AlertCircle,
  BookOpen,
} from 'lucide-react';
import axiosClient from '../api/axiosClient';

const SORT_OPTIONS = [
  { value: 'score:desc', label: 'Điểm cao → thấp', sortBy: 'score', order: 'desc' },
  { value: 'score:asc', label: 'Điểm thấp → cao', sortBy: 'score', order: 'asc' },
  { value: 'submittedAt:desc', label: 'Nộp mới nhất', sortBy: 'submittedAt', order: 'desc' },
  { value: 'submittedAt:asc', label: 'Nộp sớm nhất', sortBy: 'submittedAt', order: 'asc' },
  { value: 'studentName:asc', label: 'Tên thí sinh A → Z', sortBy: 'studentName', order: 'asc' },
];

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

const TeacherResults = () => {
  const navigate = useNavigate();

  // Danh sách kỳ thi của giảng viên
  const [exams, setExams] = useState([]);
  const [selectedExamId, setSelectedExamId] = useState('');
  const [examsLoading, setExamsLoading] = useState(true);
  const [examsError, setExamsError] = useState('');

  // Tham số phân trang, sắp xếp, tìm kiếm trên server
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [sortKey, setSortKey] = useState('score:desc');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  // Dữ liệu bảng điểm
  const [scoreboard, setScoreboard] = useState({
    exam: null,
    pagination: {
      page: 1,
      limit: 10,
      totalItems: 0,
      totalPages: 1,
      hasPrevPage: false,
      hasNextPage: false,
    },
    items: [],
  });
  const [scoresLoading, setScoresLoading] = useState(false);
  const [scoresError, setScoresError] = useState('');

  // 1. Tải danh sách kỳ thi khi vào trang
  useEffect(() => {
    let cancelled = false;
    const fetchExams = async () => {
      try {
        setExamsLoading(true);
        setExamsError('');
        const res = await axiosClient.get('/results/exams');
        const list = Array.isArray(res) ? res : [];
        if (!cancelled) {
          setExams(list);
          if (list.length > 0) {
            setSelectedExamId(list[0]._id);
          }
        }
      } catch (err) {
        if (!cancelled) {
          setExamsError(err.message || 'Không thể tải danh sách kỳ thi!');
        }
      } finally {
        if (!cancelled) setExamsLoading(false);
      }
    };

    fetchExams();
    return () => {
      cancelled = true;
    };
  }, []);

  // 2. Debounce ô tìm kiếm 350ms để tránh gọi API liên tục khi đang gõ
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // 3. Gọi API bảng điểm mỗi khi đổi kỳ thi, trang, số dòng, sắp xếp hoặc từ khóa
  useEffect(() => {
    if (!selectedExamId) return;
    let cancelled = false;

    const currentSort =
      SORT_OPTIONS.find((opt) => opt.value === sortKey) || SORT_OPTIONS[0];

    const fetchScoreboard = async () => {
      try {
        setScoresLoading(true);
        setScoresError('');
        const res = await axiosClient.get(`/results/exam/${selectedExamId}/scores`, {
          params: {
            page,
            limit,
            sortBy: currentSort.sortBy,
            order: currentSort.order,
            search: debouncedSearch || undefined,
          },
        });
        if (!cancelled) {
          setScoreboard({
            exam: res.exam || null,
            pagination: res.pagination || {
              page: 1,
              limit,
              totalItems: 0,
              totalPages: 1,
              hasPrevPage: false,
              hasNextPage: false,
            },
            items: Array.isArray(res.items) ? res.items : [],
          });
        }
      } catch (err) {
        if (!cancelled) {
          setScoresError(err.message || 'Không thể tải bảng điểm kỳ thi!');
        }
      } finally {
        if (!cancelled) setScoresLoading(false);
      }
    };

    fetchScoreboard();
    return () => {
      cancelled = true;
    };
  }, [selectedExamId, page, limit, sortKey, debouncedSearch]);

  const handleSelectExam = (newExamId) => {
    setSelectedExamId(newExamId);
    setPage(1);
    setSearchInput('');
    setDebouncedSearch('');
  };

  const { pagination, items } = scoreboard;
  const startIndex = pagination.totalItems === 0 ? 0 : (pagination.page - 1) * pagination.limit + 1;
  const endIndex = Math.min(pagination.page * pagination.limit, pagination.totalItems);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header & Chọn kỳ thi */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-8">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-medium text-indigo-600 mb-1">
            <BarChart3 size={15} />
            Phân hệ Giảng viên
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Bảng điểm & Thống kê kỳ thi
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Tra cứu điểm số thí sinh theo từng kỳ thi với phân trang và sắp xếp xử lý trực tiếp trên máy chủ.
          </p>
        </div>

        {/* Dropdown chọn kỳ thi */}
        <div className="w-full lg:w-96">
          <label className="block text-xs font-semibold text-slate-600 mb-1.5">
            Chọn kỳ thi cần xem
          </label>
          <select
            value={selectedExamId}
            onChange={(e) => handleSelectExam(e.target.value)}
            disabled={examsLoading || exams.length === 0}
            className="w-full h-10 px-3 text-sm font-medium rounded-lg border border-slate-200 bg-white text-slate-800 shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
          >
            {examsLoading ? (
              <option>Đang tải danh sách kỳ thi...</option>
            ) : exams.length === 0 ? (
              <option>Chưa có kỳ thi nào</option>
            ) : (
              exams.map((exam) => (
                <option key={exam._id} value={exam._id}>
                  [{exam.examCode}] {exam.title} ({exam.submittedCount} lượt nộp)
                </option>
              ))
            )}
          </select>
        </div>
      </div>

      {examsError ? (
        <div className="bg-white rounded-xl border border-rose-200 p-8 text-center">
          <AlertCircle size={36} className="mx-auto text-rose-500 mb-3" />
          <p className="text-sm font-medium text-slate-800">{examsError}</p>
        </div>
      ) : !examsLoading && exams.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200/80 p-12 text-center shadow-sm">
          <BookOpen size={40} className="mx-auto text-slate-300 mb-3" />
          <h3 className="text-base font-semibold text-slate-800">
            Chưa có kỳ thi nào được tạo
          </h3>
          <p className="text-sm text-slate-500 mt-1">
            Khi kỳ thi được tạo và có thí sinh nộp bài, bảng điểm sẽ hiển thị tại đây.
          </p>
        </div>
      ) : (
        /* Khu vực Bảng điểm chi tiết */
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden">
          {/* Thanh công cụ tìm kiếm, sắp xếp, số dòng/trang */}
          <div className="p-4 border-b border-slate-200/80 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <FileSpreadsheet size={18} className="text-indigo-600" />
              <h2 className="text-sm font-bold text-slate-900">
                Danh sách bảng điểm
                {scoreboard.exam ? ` — ${scoreboard.exam.examCode}` : ''}
              </h2>
              <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-xs font-semibold">
                {pagination.totalItems} lượt nộp
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {/* Tìm kiếm */}
              <div className="relative flex-1 sm:flex-initial sm:w-64">
                <Search
                  size={15}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Tìm tên hoặc email thí sinh..."
                  className="w-full h-9 pl-9 pr-3 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />
              </div>

              {/* Sắp xếp */}
              <div className="inline-flex items-center gap-1.5">
                <ArrowUpDown size={14} className="text-slate-400" />
                <select
                  value={sortKey}
                  onChange={(e) => {
                    setSortKey(e.target.value);
                    setPage(1);
                  }}
                  className="h-9 px-2.5 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                >
                  {SORT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Số dòng / trang */}
              <select
                value={limit}
                onChange={(e) => {
                  setLimit(Number(e.target.value));
                  setPage(1);
                }}
                className="h-9 px-2.5 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                title="Số bản ghi mỗi trang"
              >
                <option value={5}>5 / trang</option>
                <option value={10}>10 / trang</option>
                <option value={20}>20 / trang</option>
              </select>
            </div>
          </div>

          {/* Bảng dữ liệu */}
          {scoresLoading ? (
            <div className="p-6 space-y-3">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-12 rounded-lg bg-slate-100 animate-pulse" />
              ))}
            </div>
          ) : scoresError ? (
            <div className="p-10 text-center">
              <AlertCircle size={32} className="mx-auto text-rose-500 mb-2" />
              <p className="text-sm font-medium text-slate-800">{scoresError}</p>
            </div>
          ) : items.length === 0 ? (
            <div className="p-12 text-center">
              <FileSpreadsheet size={38} className="mx-auto text-slate-300 mb-3" />
              <h3 className="text-sm font-semibold text-slate-800">
                {debouncedSearch
                  ? 'Không tìm thấy thí sinh phù hợp'
                  : 'Kỳ thi này chưa có thí sinh nào nộp bài'}
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                {debouncedSearch
                  ? 'Thử xóa từ khóa tìm kiếm để xem toàn bộ bảng điểm.'
                  : 'Dữ liệu bảng điểm sẽ tự động cập nhật ngay khi có bài nộp.'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="py-3.5 px-4 w-14 text-center">#</th>
                    <th className="py-3.5 px-4">Thí sinh</th>
                    <th className="py-3.5 px-4 text-center">Số câu đúng</th>
                    <th className="py-3.5 px-4 text-center">Điểm số</th>
                    <th className="py-3.5 px-4">Thời gian nộp</th>
                    <th className="py-3.5 px-4">Thời lượng làm</th>
                    <th className="py-3.5 px-5 text-right">Chi tiết</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {items.map((item, idx) => (
                    <tr
                      key={item.attemptId}
                      className="hover:bg-slate-50/70 transition-colors"
                    >
                      <td className="py-3.5 px-4 text-center text-xs font-semibold text-slate-400">
                        {(pagination.page - 1) * pagination.limit + idx + 1}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <span className="w-8 h-8 rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold flex items-center justify-center shrink-0">
                            {(item.student?.username || '?').charAt(0).toUpperCase()}
                          </span>
                          <div className="min-w-0">
                            <div className="font-semibold text-slate-900 truncate">
                              {item.student?.username || 'Ẩn danh'}
                            </div>
                            <div className="text-xs text-slate-500 truncate">
                              {item.student?.email || '—'}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-center font-medium text-slate-700">
                        {item.correctCount} / {item.totalQuestions}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold ring-1 ring-inset ${getScoreBadge(
                            item.score
                          )}`}
                        >
                          {item.score} / 10
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600">
                        {formatDateTime(item.submittedAt)}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600">
                        <span className="inline-flex items-center gap-1">
                          <Clock size={13} className="text-slate-400" />
                          {formatDuration(item.durationSeconds)}
                        </span>
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <button
                          onClick={() => navigate(`/results/${item.attemptId}`)}
                          className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold transition cursor-pointer"
                        >
                          <Eye size={14} />
                          Xem bài làm
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Thanh phân trang phía dưới */}
          {!scoresLoading && pagination.totalItems > 0 && (
            <div className="px-5 py-3.5 border-t border-slate-200/80 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs text-slate-500">
                Hiển thị <strong className="text-slate-800">{startIndex}–{endIndex}</strong> trong tổng số{' '}
                <strong className="text-slate-800">{pagination.totalItems}</strong> lượt nộp bài
              </p>

              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={!pagination.hasPrevPage}
                  className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  <ChevronLeft size={14} />
                  Trước
                </button>

                <span className="px-3 text-xs font-semibold text-slate-700">
                  Trang {pagination.page} / {pagination.totalPages}
                </span>

                <button
                  onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                  disabled={!pagination.hasNextPage}
                  className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  Sau
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default TeacherResults;

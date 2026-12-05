const API_BASE =
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_URL) ||
  process.env.REACT_APP_API_URL ||
  'http://localhost:5000';

const MOCK_SUBJECTS = [
  { _id: 'sub-js', code: 'INT1306', name: 'Lập trình với JavaScript' },
  { _id: 'sub-db', code: 'INT1309', name: 'Cơ sở dữ liệu' },
];

const MOCK_QUESTIONS = [
  {
    _id: 'q-1',
    subjectId: { _id: 'sub-js', code: 'INT1306', name: 'Lập trình với JavaScript' },
    content: 'Từ khóa nào dùng để khai báo hằng số trong JavaScript?',
    difficulty: 'easy',
    questionType: 'single',
    options: ['var', 'let', 'const', 'static'],
    correctAnswers: ['const'],
  },
];

const readMockStore = () => {
  try {
    const raw = localStorage.getItem('quizmaster_mock_questions');
    if (raw) return JSON.parse(raw);
  } catch (_) {}
  return [...MOCK_QUESTIONS];
};

const writeMockStore = (items) => {
  try {
    localStorage.setItem('quizmaster_mock_questions', JSON.stringify(items));
  } catch (_) {}
};

const getAuthHeaders = () => {
  const token =
    localStorage.getItem('token') ||
    localStorage.getItem('accessToken') ||
    localStorage.getItem('authToken') ||
    '';
  return token ? { Authorization: `Bearer ${token}` } : {};
};

const requestJson = async (path, options = {}) => {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
      ...(options.headers || {}),
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.message || `HTTP ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return data;
};

export const fetchSubjects = async () => {
  try {
    return await requestJson('/api/teacher/subjects');
  } catch (_) {
    try {
      return await requestJson('/api/subjects');
    } catch (__) {
      return { data: MOCK_SUBJECTS };
    }
  }
};

export const fetchQuestions = async (params = {}) => {
  const query = new URLSearchParams();
  if (params.subjectId) query.set('subjectId', params.subjectId);
  if (params.difficulty) query.set('difficulty', params.difficulty);
  if (params.search) query.set('search', params.search);
  const qs = query.toString() ? `?${query.toString()}` : '';

  try {
    return await requestJson(`/api/teacher/questions${qs}`);
  } catch (_) {
    try {
      return await requestJson(`/api/questions${qs}`);
    } catch (__) {
      let list = readMockStore();
      if (params.subjectId) {
        list = list.filter((q) => (q.subjectId?._id || q.subjectId) === params.subjectId);
      }
      if (params.difficulty) {
        list = list.filter((q) => q.difficulty === params.difficulty);
      }
      if (params.search) {
        const kw = params.search.toLowerCase();
        list = list.filter((q) => (q.content || '').toLowerCase().includes(kw));
      }
      return { data: list };
    }
  }
};

export const createQuestion = async (payload) => {
  try {
    return await requestJson('/api/teacher/questions', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  } catch (_) {
    const sub = MOCK_SUBJECTS.find((s) => s._id === payload.subjectId) || payload.subjectId;
    const list = readMockStore();
    const created = { ...payload, _id: `q-${Date.now()}`, subjectId: sub };
    writeMockStore([created, ...list]);
    return { data: created };
  }
};

export const updateQuestion = async (id, payload) => {
  try {
    return await requestJson(`/api/teacher/questions/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  } catch (_) {
    const sub = MOCK_SUBJECTS.find((s) => s._id === payload.subjectId) || payload.subjectId;
    const list = readMockStore().map((q) =>
      q._id === id ? { ...q, ...payload, subjectId: sub } : q
    );
    writeMockStore(list);
    return { data: { _id: id, ...payload } };
  }
};

export const deleteQuestion = async (id) => {
  try {
    return await requestJson(`/api/teacher/questions/${id}`, {
      method: 'DELETE',
    });
  } catch (_) {
    const list = readMockStore().filter((q) => q._id !== id);
    writeMockStore(list);
    return { success: true };
  }
};

export const importQuestionsApi = async (questions) => {
  try {
    return await requestJson('/api/teacher/questions/import', {
      method: 'POST',
      body: JSON.stringify({ questions }),
    });
  } catch (_) {
    const list = readMockStore();
    const valid = questions.filter((q) => q.content && q.options?.length >= 2);
    const added = valid.map((q, i) => ({ ...q, _id: `q-csv-${Date.now()}-${i}` }));
    writeMockStore([...added, ...list]);
    return {
      data: {
        insertedCount: added.length,
        errorCount: questions.length - added.length,
      },
    };
  }
};
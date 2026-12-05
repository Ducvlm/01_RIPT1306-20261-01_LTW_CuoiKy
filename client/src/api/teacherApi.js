import axiosClient from './axiosClient';

export const fetchSubjects = () => axiosClient.get('/teacher/subjects');

export const fetchQuestions = (params = {}) =>
  axiosClient.get('/teacher/questions', { params });

export const createQuestion = (payload) =>
  axiosClient.post('/teacher/questions', payload);

export const updateQuestion = (id, payload) =>
  axiosClient.put(`/teacher/questions/${id}`, payload);

export const deleteQuestion = (id) =>
  axiosClient.delete(`/teacher/questions/${id}`);

export const importQuestionsApi = async (questions) => {
  const res = await axiosClient.post('/teacher/questions/import', { questions });
  // Chỉ trả 2 số, vì QuestionBankPage.unwrapObject sẽ lấy nhầm mảng "data"
  return { insertedCount: res.insertedCount, errorCount: res.errorCount };
};

export const createExamApi = (payload) => axiosClient.post('/teacher/exams', payload);
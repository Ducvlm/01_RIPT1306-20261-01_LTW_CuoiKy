import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';

export const createExam = createAsyncThunk(
  'exam/createExam',
  async (examData, { rejectWithValue }) => {
    try {
      const response = await axios.post('/api/exams', examData);
      return response.data;
    } catch (err) {
      return rejectWithValue(err.response.data);
    }
  }
);

const examSlice = createSlice({
  name: 'exam',
  initialState: {
    exams: [],
    currentExamConfig: {
      title: '',
      subjectId: 1, // Tạm fix cứng ID môn học để test
      duration: 60,
      startTime: null,
      endTime: null,
      maxAttempts: 1,
      randomConfig: { easyCount: 0, mediumCount: 0, hardCount: 0 },
      manualQuestions: []
    },
    loading: false,
    error: null,
  },
  reducers: {
    updateConfig: (state, action) => {
      state.currentExamConfig = { ...state.currentExamConfig, ...action.payload };
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(createExam.pending, (state) => { state.loading = true; })
      .addCase(createExam.fulfilled, (state, action) => {
        state.loading = false;
        state.exams.push(action.payload);
        alert("Tạo đề thi thành công!");
      })
      .addCase(createExam.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
        alert("Lỗi: " + action.payload?.message);
      });
  },
});

export const { updateConfig } = examSlice.actions;
export default examSlice.reducer;
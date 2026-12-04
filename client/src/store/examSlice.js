
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axiosClient from '../api/axiosClient';

export const createExam = createAsyncThunk(
  'exam/createExam',
  async (examData, { rejectWithValue }) => {
    try {
      const response = await axiosClient.post('/exams', examData);
      return response;
    } catch (err) {
      return rejectWithValue({
        message: err.message,
      });
    }
  }
);

const examSlice = createSlice({
  name: 'exam',

  initialState: {
    exams: [],
    currentExamConfig: {
      title: '',
      subjectId: 1,
      duration: 60,
      startTime: null,
      endTime: null,
      maxAttempts: 1,
      randomConfig: {
        easyCount: 0,
        mediumCount: 0,
        hardCount: 0,
      },
      manualQuestions: [],
    },
    loading: false,
    error: null,
  },

  reducers: {
    updateConfig: (state, action) => {
      state.currentExamConfig = {
        ...state.currentExamConfig,
        ...action.payload,
      };
    },
  },

  extraReducers: (builder) => {
    builder
      .addCase(createExam.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createExam.fulfilled, (state, action) => {
        state.loading = false;
        state.exams.push(action.payload);
      })
      .addCase(createExam.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const { updateConfig } = examSlice.actions;

export default examSlice.reducer;

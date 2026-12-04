import React, { useState } from 'react';
import axios from 'axios';

const QuestionForm = () => {
  const [content, setContent] = useState('');
  const [difficulty, setDifficulty] = useState('Easy');
  const [answers, setAnswers] = useState([
    { text: '', isCorrect: false },
    { text: '', isCorrect: false },
    { text: '', isCorrect: false },
    { text: '', isCorrect: false },
  ]);

  const handleAnswerChange = (index, field, value) => {
    const newAnswers = [...answers];
    newAnswers[index][field] = value;
    setAnswers(newAnswers);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      // Gửi API (Nhớ đảm bảo Backend đã bỏ middleware protect để test)
      await axios.post('/api/questions', {
        content, difficulty, answers,
        subjectId: 1 // Tạm fix cứng ID môn học
      });
      alert('Thêm câu hỏi thành công!');
      setContent(''); // Reset form
    } catch (error) {
      alert('Lỗi: ' + (error.response?.data?.message || error.message));
    }
  };

  return (
    <form onSubmit={handleSubmit} className="p-4 border rounded bg-white shadow-sm max-w-2xl">
      <textarea 
        placeholder="Nội dung câu hỏi..." 
        value={content} onChange={(e) => setContent(e.target.value)}
        className="w-full border p-2 mb-2 rounded" rows="3" required
      />
      <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)} className="border p-2 mb-4 rounded block">
        <option value="Easy">Dễ</option>
        <option value="Medium">Trung bình</option>
        <option value="Hard">Khó</option>
      </select>

      <div className="space-y-2 mb-4">
        {answers.map((ans, idx) => (
          <div key={idx} className="flex items-center gap-2">
            <input 
              type="checkbox" 
              checked={ans.isCorrect}
              onChange={(e) => handleAnswerChange(idx, 'isCorrect', e.target.checked)}
              title="Đánh dấu là đáp án đúng"
              className="w-5 h-5"
            />
            <input 
              type="text" 
              placeholder={`Đáp án ${idx + 1}`}
              value={ans.text}
              onChange={(e) => handleAnswerChange(idx, 'text', e.target.value)}
              className="border p-2 flex-1 rounded"
              required
            />
          </div>
        ))}
      </div>
      <button type="submit" className="bg-blue-600 text-white px-6 py-2 rounded hover:bg-blue-700">Lưu câu hỏi</button>
    </form>
  );
};

export default QuestionForm;
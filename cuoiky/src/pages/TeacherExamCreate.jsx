import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { createExam, updateConfig } from '../store/examSlice';
import ExamConfigForm from '../components/ExamConfigForm';
import useFetch from '../hooks/useFetch';

const TeacherExamCreate = () => {
  const dispatch = useDispatch();
  const { currentExamConfig, loading, error } = useSelector((state) => state.exam);
  const [mode, setMode] = useState('manual'); 
  
  const { data: questions } = useFetch('/api/questions');
  const [selectedIds, setSelectedIds] = useState([]);

  const handleRandomChange = (e) => {
    const { name, value } = e.target;
    dispatch(updateConfig({
      randomConfig: { ...currentExamConfig.randomConfig, [name]: parseInt(value) }
    }));
  };

  const handleToggleQuestion = (id) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter(qId => qId !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  const handleSubmit = () => {
    const payload = {
      ...currentExamConfig,
      manualQuestions: mode === 'manual' ? selectedIds : [],
      randomConfig: mode === 'random' ? currentExamConfig.randomConfig : null
    };
    dispatch(createExam(payload));
  };

  return (
    <div className="max-w-6xl mx-auto">
      <h1 className="text-3xl font-bold mb-6">Tạo Đề Thi Mới</h1>
      <ExamConfigForm />

      <div className="flex gap-4 mb-6">
        <button className={`px-4 py-2 rounded font-bold ${mode === 'manual' ? 'bg-blue-600 text-white' : 'bg-gray-200'}`} onClick={() => setMode('manual')}>
          Chọn thủ công
        </button>
        <button className={`px-4 py-2 rounded font-bold ${mode === 'random' ? 'bg-blue-600 text-white' : 'bg-gray-200'}`} onClick={() => setMode('random')}>
          Bốc ngẫu nhiên theo độ khó
        </button>
      </div>

      {mode === 'manual' ? (
        <div className="bg-white p-4 rounded shadow">
          <h3 className="font-bold mb-2">Chọn câu hỏi từ ngân hàng:</h3>
          <div className="max-h-96 overflow-y-auto border rounded p-2">
            {questions?.map(q => (
              <div key={q.id} className="flex items-center gap-2 p-2 border-b hover:bg-gray-50">
                <input type="checkbox" checked={selectedIds.includes(q.id)} onChange={() => handleToggleQuestion(q.id)} className="w-5 h-5" />
                <span>{q.content} <span className="text-sm text-gray-500">({q.difficulty})</span></span>
              </div>
            ))}
          </div>
          <p className="mt-2 font-semibold text-blue-600">Đã chọn: {selectedIds.length} câu</p>
        </div>
      ) : (
        <div className="bg-white p-4 rounded shadow grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block mb-1 font-medium">Số câu Dễ</label>
            <input type="number" name="easyCount" value={currentExamConfig.randomConfig.easyCount} onChange={handleRandomChange} className="border p-2 w-full rounded"/>
          </div>
          <div>
            <label className="block mb-1 font-medium">Số câu Trung bình</label>
            <input type="number" name="mediumCount" value={currentExamConfig.randomConfig.mediumCount} onChange={handleRandomChange} className="border p-2 w-full rounded"/>
          </div>
          <div>
            <label className="block mb-1 font-medium">Số câu Khó</label>
            <input type="number" name="hardCount" value={currentExamConfig.randomConfig.hardCount} onChange={handleRandomChange} className="border p-2 w-full rounded"/>
          </div>
        </div>
      )}

      <div className="mt-8 border-t pt-4">
        <button onClick={handleSubmit} disabled={loading} className="bg-green-600 text-white px-8 py-3 rounded font-bold hover:bg-green-700 disabled:bg-gray-400">
          {loading ? 'Đang tạo...' : 'Xác nhận tạo đề'}
        </button>
        {error && <p className="text-red-500 mt-2 font-bold">{error.message}</p>}
      </div>
    </div>
  );
};

export default TeacherExamCreate;
import React from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { updateConfig } from '../store/examSlice';

const ExamConfigForm = () => {
  const dispatch = useDispatch();
  const { currentExamConfig } = useSelector((state) => state.exam);

  const handleChange = (e) => {
    const { name, value } = e.target;
    dispatch(updateConfig({ [name]: value }));
  };

  return (
    <div className="bg-white p-6 rounded shadow-md mb-4">
      <h3 className="text-xl font-bold mb-4">Cấu hình đề thi</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block mb-1 font-medium">Tên đề thi</label>
          <input type="text" name="title" value={currentExamConfig.title} onChange={handleChange} className="w-full border p-2 rounded" required />
        </div>
        <div>
          <label className="block mb-1 font-medium">Thời gian làm bài (phút)</label>
          <input type="number" name="duration" value={currentExamConfig.duration} onChange={handleChange} className="w-full border p-2 rounded" />
        </div>
        <div>
          <label className="block mb-1 font-medium">Giờ mở đề</label>
          <input type="datetime-local" name="startTime" onChange={handleChange} className="w-full border p-2 rounded" />
        </div>
        <div>
          <label className="block mb-1 font-medium">Giờ đóng đề</label>
          <input type="datetime-local" name="endTime" onChange={handleChange} className="w-full border p-2 rounded" />
        </div>
        <div>
          <label className="block mb-1 font-medium">Số lần thi tối đa</label>
          <input type="number" name="maxAttempts" value={currentExamConfig.maxAttempts} onChange={handleChange} className="w-full border p-2 rounded" />
        </div>
      </div>
    </div>
  );
};

export default ExamConfigForm;
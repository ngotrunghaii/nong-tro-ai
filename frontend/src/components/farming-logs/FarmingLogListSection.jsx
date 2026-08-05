import React, { useState, useEffect, useMemo } from 'react';
import { Plus, BookOpen, AlertCircle } from 'lucide-react';
import apiClient from '../../services/apiClient';
import FarmingLogTable from './FarmingLogTable';
import FarmingLogForm from './FarmingLogForm';

export default function FarmingLogListSection({ area }) {
  const [logs, setLogs] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [apiError, setApiError] = useState(null);
  
  const [showForm, setShowForm] = useState(false);
  const [editingLog, setEditingLog] = useState(null);

  const fetchLogs = async () => {
    setIsLoading(true);
    setApiError(null);
    try {
      const response = await apiClient.get(`/cultivation-areas/${area.id || area._id}/farming-logs`);
      setLogs(response.data.data.items || []);
    } catch (error) {
      setApiError('Không thể tải nhật ký canh tác. Vui lòng thử lại.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (area?.id || area?._id) {
      fetchLogs();
    }
  }, [area]);

  const handleAddNew = () => {
    setEditingLog(null);
    setShowForm(true);
  };

  const handleEdit = (logRaw) => {
    setEditingLog(logRaw._raw || logRaw);
    setShowForm(true);
  };

  const handleDelete = async (logRaw) => {
    const rawData = logRaw._raw || logRaw;
    if (window.confirm('Bạn có chắc muốn xóa nhật ký này?')) {
      try {
        await apiClient.patch(`/cultivation-areas/${area.id || area._id}/farming-logs/${rawData._id || rawData.id}/archive`);
        fetchLogs();
      } catch (error) {
        alert('Xóa nhật ký thất bại.');
      }
    }
  };

  const handleSaveForm = (newLog) => {
    setShowForm(false);
    setEditingLog(null);
    fetchLogs();
  };

  const handleCancelForm = () => {
    setShowForm(false);
    setEditingLog(null);
  };

  // Map to format that FarmingLogTable expects
  const formattedLogs = useMemo(() => {
    return logs.map(log => {
      const d = new Date(log.activityDate);
      return {
        id: log.id || log._id,
        date: d.toLocaleDateString('vi-VN'),
        time: d.toLocaleTimeString('vi-VN', {hour: '2-digit', minute:'2-digit'}),
        area: area.name,
        activityType: (log.activityType === 'fertilizer' ? 'Bón phân' :
                       log.activityType === 'watering' ? 'Tưới nước' :
                       log.activityType === 'pesticide' ? 'Phun thuốc' :
                       log.activityType === 'pest_check' ? 'Kiểm tra sâu bệnh' :
                       log.activityType === 'weeding' ? 'Làm cỏ' :
                       log.activityType === 'harvest' ? 'Thu hoạch' :
                       log.activityType === 'note' ? 'Ghi chú' : 'Khác'),
        content: log.content,
        performer: log.performer || '---',
        imageCount: log.images?.length || 0,
        _raw: log,
      };
    });
  }, [logs, area.name]);

  return (
    <div className="mt-12 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900 flex items-center gap-2">
            <BookOpen className="text-emerald-500" /> Nhật ký canh tác
          </h2>
          <p className="text-slate-500 text-sm mt-1">Theo dõi các hoạt động chăm sóc cây trồng hằng ngày.</p>
        </div>
        {!showForm && (
          <button
            onClick={handleAddNew}
            className="flex items-center justify-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-bold transition-colors shadow-sm"
          >
            <Plus size={16} /> Thêm nhật ký
          </button>
        )}
      </div>

      {showForm && (
        <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200 shadow-inner mb-6 relative">
          <FarmingLogForm 
            areas={[{id: area.id || area._id, name: area.name}]} 
            defaultAreaId={area.id || area._id}
            editingLog={editingLog}
            onSave={handleSaveForm}
            onCancel={handleCancelForm}
          />
        </div>
      )}

      {!showForm && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          {isLoading ? (
            <div className="flex justify-center items-center py-12 text-slate-400">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600"></div>
              <span className="ml-3">Đang tải nhật ký...</span>
            </div>
          ) : apiError ? (
            <div className="bg-red-50 text-red-600 p-4 rounded-xl border border-red-100 flex items-center justify-center text-sm font-medium">
              <AlertCircle className="mr-2" size={16} /> {apiError}
            </div>
          ) : (
            <FarmingLogTable 
              logs={formattedLogs} 
              onEdit={handleEdit} 
              onDelete={handleDelete} 
            />
          )}
        </div>
      )}
    </div>
  );
}

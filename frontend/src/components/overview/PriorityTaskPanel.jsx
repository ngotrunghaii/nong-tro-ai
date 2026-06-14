import React from 'react';
import { AlertTriangle, Calendar, BookOpen } from 'lucide-react';

const TASKS = [
  {
    id: 1,
    priority: 'Cao',
    priorityStyle: 'bg-red-100 text-red-700',
    accent: 'border-l-red-500 bg-red-50 border-red-100',
    Icon: AlertTriangle,
    iconStyle: 'bg-red-100 text-red-600',
    title: 'Cảnh báo mưa lớn',
    description: 'Dự báo chiều nay có mưa lớn (&gt;50mm). Hạn chế phun thuốc và kiểm tra hệ thống thoát nước vườn sầu riêng.',
  },
  {
    id: 2,
    priority: 'Trung bình',
    priorityStyle: 'bg-amber-100 text-amber-700',
    accent: 'border-l-amber-500 bg-amber-50/60 border-amber-100',
    Icon: Calendar,
    iconStyle: 'bg-amber-100 text-amber-600',
    title: 'Lịch bón phân định kỳ',
    description: 'Rẫy mì sau nhà đã đến đợt bón lót. Cập nhật nhật ký sau khi hoàn thành.',
  },
  {
    id: 3,
    priority: 'Nhắc nhở',
    priorityStyle: 'bg-blue-100 text-blue-700',
    accent: 'border-l-blue-400 bg-blue-50/40 border-blue-100',
    Icon: BookOpen,
    iconStyle: 'bg-blue-100 text-blue-600',
    title: 'Nhắc cập nhật nhật ký',
    description: 'Vườn sầu riêng chính chưa có nhật ký trong 3 ngày. Ghi lại tình hình để theo dõi tốt hơn.',
  },
];

export default function PriorityTaskPanel() {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden h-full">
      <div className="px-6 py-5 border-b border-slate-100">
        <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-0.5">CẢNH BÁO</p>
        <h2 className="text-base font-extrabold text-slate-800">Việc cần xử lý</h2>
      </div>
      <div className="p-4 space-y-3">
        {TASKS.map((task) => (
          <div
            key={task.id}
            className={`border border-l-4 rounded-xl p-4 ${task.accent} transition-shadow hover:shadow-sm`}
          >
            <div className="flex items-start gap-3">
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${task.iconStyle}`}>
                <task.Icon size={16} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1 flex-wrap">
                  <span className={`text-[10px] font-black px-2 py-0.5 rounded-md uppercase tracking-wide ${task.priorityStyle}`}>
                    {task.priority}
                  </span>
                  <p className="text-xs font-bold text-slate-800">{task.title}</p>
                </div>
                <p
                  className="text-[11px] text-slate-600 leading-relaxed"
                  dangerouslySetInnerHTML={{ __html: task.description }}
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

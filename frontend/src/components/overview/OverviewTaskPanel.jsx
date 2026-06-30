import React from 'react';

const MOCK_TASKS = [
  {
    id: 1,
    priority: 'Ưu tiên cao',
    priorityColor: 'bg-red-100 text-red-700',
    cardBg: 'bg-red-50/60 border-red-100',
    iconBg: 'bg-red-100 text-red-600',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
    ),
    title: 'Cảnh báo mưa lớn',
    description: 'Dự báo mưa lớn (>50mm) trong 24h tới. Hạn chế phun thuốc, kiểm tra hệ thống thoát nước.',
  },
  {
    id: 2,
    priority: 'Ưu tiên trung bình',
    priorityColor: 'bg-amber-100 text-amber-700',
    cardBg: 'bg-amber-50/60 border-amber-100',
    iconBg: 'bg-amber-100 text-amber-600',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
    ),
    title: 'Lịch bón phân định kỳ',
    description: 'Rẫy mì sau nhà đến đợt bón lót. Cập nhật nhật ký sau khi thực hiện.',
  },
  {
    id: 3,
    priority: 'Nhắc nhở',
    priorityColor: 'bg-blue-100 text-blue-700',
    cardBg: 'bg-blue-50/40 border-blue-100',
    iconBg: 'bg-blue-100 text-blue-600',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>
    ),
    title: 'Nhắc cập nhật nhật ký',
    description: 'Vườn sầu riêng chính chưa có nhật ký trong 3 ngày qua.',
  },
];

export default function OverviewTaskPanel({ tasks }) {
  let displayTasks = MOCK_TASKS;

  if (tasks && tasks.length > 0) {
    displayTasks = tasks.map((t, idx) => ({
      id: `task-${idx}`,
      priority: 'Việc cần làm',
      priorityColor: 'bg-amber-100 text-amber-700',
      cardBg: 'bg-amber-50/60 border-amber-100',
      iconBg: 'bg-amber-100 text-amber-600',
      icon: (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
      ),
      title: 'Chú ý',
      description: t,
    }));
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden h-full">
      <div className="px-6 py-5 border-b border-slate-100">
        <p className="text-[11px] font-black uppercase tracking-widest text-slate-700">Việc cần xử lý</p>
      </div>
      <div className="p-4 space-y-3">
        {displayTasks.length > 0 ? (
          displayTasks.map((task) => (
            <div key={task.id} className={`border rounded-xl p-4 ${task.cardBg} transition-shadow hover:shadow-sm`}>
              <div className="flex items-start gap-3">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${task.iconBg}`}>
                  {task.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2 mb-1 flex-wrap">
                    <p className="text-xs font-extrabold text-slate-800">{task.title}</p>
                    <span className={`text-[10px] font-black px-2 py-0.5 rounded-md whitespace-nowrap ${task.priorityColor}`}>
                      {task.priority}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 leading-relaxed">{task.description}</p>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="py-8 text-center text-sm text-slate-500">
            Mọi việc đều ổn định. Không có cảnh báo nào.
          </div>
        )}
      </div>
    </div>
  );
}

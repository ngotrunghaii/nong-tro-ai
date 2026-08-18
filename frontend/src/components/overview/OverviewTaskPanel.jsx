import React from 'react';
import { AlertCircle } from 'lucide-react';

export default function OverviewTaskPanel({ tasks }) {
  let displayTasks = [];

  if (tasks && tasks.length > 0) {
    displayTasks = tasks.map((t, idx) => ({
      id: `task-${idx}`,
      priority: 'Việc cần làm',
      priorityColor: 'bg-amber-100 text-amber-800',
      cardBg: 'bg-amber-50/70 border-amber-200/80',
      iconBg: 'bg-amber-100 text-amber-700',
      title: 'Chú ý canh tác',
      description: t,
    }));
  }

  return (
    <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200 shadow-xs overflow-hidden h-full">
      <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-100 flex items-center justify-between">
        <p className="text-[11px] sm:text-xs font-black uppercase tracking-widest text-slate-700">Việc cần xử lý</p>
        {displayTasks.length > 0 && (
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
            {displayTasks.length} việc
          </span>
        )}
      </div>
      <div className="p-3 sm:p-4 space-y-2.5">
        {displayTasks.length > 0 ? (
          displayTasks.map((task) => (
            <div key={task.id} className={`border rounded-xl p-3 sm:p-3.5 ${task.cardBg} transition-shadow hover:shadow-xs`}>
              <div className="flex items-start gap-2.5">
                <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${task.iconBg}`}>
                  <AlertCircle size={15} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1.5 mb-1 flex-wrap">
                    <p className="text-xs font-bold text-slate-800">{task.title}</p>
                    <span className={`text-[9px] sm:text-[10px] font-extrabold px-1.5 py-0.5 rounded-md whitespace-nowrap ${task.priorityColor}`}>
                      {task.priority}
                    </span>
                  </div>
                  <p className="text-[11px] sm:text-xs text-slate-700 leading-relaxed">{task.description}</p>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="py-8 text-center text-xs sm:text-sm text-slate-400">
            Không có công việc cần chú ý
          </div>
        )}
      </div>
    </div>
  );
}

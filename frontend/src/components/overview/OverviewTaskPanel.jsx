

export default function OverviewTaskPanel({ tasks }) {
  let displayTasks = [];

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
            Không có công việc cần chú ý
          </div>
        )}
      </div>
    </div>
  );
}

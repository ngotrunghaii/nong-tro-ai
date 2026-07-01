import React from 'react';

export default function PageHeader({ 
  title, 
  description, 
  icon: Icon, 
  badgeText, 
  actionButton 
}) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden mb-6 relative">
      {/* Subtle gradient background */}
      <div className="absolute inset-0 bg-gradient-to-r from-emerald-50/50 to-transparent pointer-events-none" />
      
      <div className="px-6 py-5 sm:px-8 sm:py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
        <div className="flex items-start gap-4">
          {Icon && (
            <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0 border border-emerald-200 shadow-inner">
              <Icon size={24} />
            </div>
          )}
          
          <div className="flex flex-col">
            {badgeText && (
              <div className="mb-1.5 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest">{badgeText}</span>
              </div>
            )}
            
            <h1 className="text-2xl font-black text-slate-800 tracking-tight">
              {title}
            </h1>
            
            {description && (
              <p className="text-sm text-slate-500 mt-1 max-w-xl leading-relaxed">
                {description}
              </p>
            )}
          </div>
        </div>
        
        {actionButton && (
          <div className="shrink-0 flex items-center">
            {actionButton}
          </div>
        )}
      </div>
    </div>
  );
}

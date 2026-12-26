import { useState } from 'react';
import { CheckCircle, Download } from 'lucide-react';
import { useInstallPrompt } from '../../hooks/useInstallPrompt';
import InstallGuideDialog from './InstallGuideDialog';

/** Opens the browser's install dialog, or manual instructions when the browser does not offer one. */
export default function InstallAppButton({ className = '' }) {
  const { installed, standalone, prompting, promptInstall } = useInstallPrompt();
  const [guideOpen, setGuideOpen] = useState(false);

  if (standalone) return null;
  if (installed) {
    return (
      <p role="status" className={`flex items-center justify-center gap-2 p-3 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-100 text-sm font-medium ${className}`}>
        <CheckCircle size={18} className="shrink-0" />
        Đã cài đặt. Hãy mở Nông Trợ AI từ biểu tượng trên thiết bị.
      </p>
    );
  }

  const handleClick = async () => {
    if (prompting) return;
    if (await promptInstall() === 'unavailable') setGuideOpen(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={`w-full flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-lg border border-emerald-200 bg-white text-sm font-medium text-emerald-700 hover:bg-emerald-50 transition-colors ${className}`}
      >
        <Download size={18} className="shrink-0" />
        Cài đặt Nông Trợ AI
      </button>
      {guideOpen && <InstallGuideDialog onClose={() => setGuideOpen(false)} />}
    </>
  );
}

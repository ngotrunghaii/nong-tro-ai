import { ChevronRight } from 'lucide-react';
import botAvatar from '../../assets/chatbot/nongtro-ai-assistant.webp';

export default function AssistantLauncher({ onOpen }) {
  return (
    <button type="button" onClick={onOpen} aria-label="Mở trợ lý AI" aria-haspopup="dialog" aria-controls="assistant-dialog"
      className="flex w-full min-h-[68px] items-center gap-3 rounded-2xl border border-emerald-300 bg-emerald-50/60 px-3 py-2.5 text-left text-slate-900 hover:bg-emerald-100 transition-colors">
      <img src={botAvatar} alt="" className="h-12 w-12 shrink-0 rounded-full bg-white object-cover" />
      <span className="min-w-0 flex-1">
        <span className="block text-base font-bold">Trợ lý AI</span>
        <span className="block text-xs text-slate-500">Hỏi về canh tác</span>
      </span>
      <ChevronRight size={21} className="shrink-0 text-slate-500" aria-hidden="true" />
    </button>
  );
}

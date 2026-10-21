import { Link, useOutletContext } from 'react-router-dom';
import { CloudSun, Sprout, ChartNoAxesColumnIncreasing, FileText, BookOpen, MessageSquare, ChevronRight, Download } from 'lucide-react';
import { useInstallPrompt } from '../hooks/useInstallPrompt';
import AssistantLauncher from '../components/layout/AssistantLauncher';

const GROUPS = [
  { name: 'Theo dõi', items: [
    { name: 'Thời tiết', description: 'Dự báo và cảnh báo nông vụ', path: '/weather', icon: CloudSun, color: 'bg-sky-50 text-sky-600' },
    { name: 'Chẩn đoán AI', description: 'Hỗ trợ nhận biết sâu bệnh', path: '/diagnosis', icon: Sprout, color: 'bg-emerald-50 text-emerald-600' },
  ] },
  { name: 'Quản lý', items: [
    { name: 'Báo cáo', description: 'Chi phí, thu hoạch và lời/lỗ', path: '/reports', icon: ChartNoAxesColumnIncreasing, color: 'bg-violet-50 text-violet-500' },
    { name: 'Bản nháp', description: 'Tiếp tục nội dung đang ghi', path: '/drafts', icon: FileText, color: 'bg-amber-50 text-amber-600' },
  ] },
  { name: 'Hỗ trợ', items: [
    { name: 'Hướng dẫn', description: 'Cách sử dụng Nông Trợ AI', path: '/help', icon: BookOpen, color: 'bg-emerald-50 text-emerald-600' },
    { name: 'Phản hồi', description: 'Gửi góp ý hoặc yêu cầu hỗ trợ', path: '/help#feedback', icon: MessageSquare, color: 'bg-rose-50 text-rose-500' },
  ] },
];

export default function FunctionsPage() {
  const { openAssistant } = useOutletContext();
  const { isInstallable, promptInstall } = useInstallPrompt();
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Chức năng</h1>
        <p className="mt-1 text-base text-slate-500">Các công cụ hỗ trợ canh tác</p>
      </div>
      {GROUPS.map(group => (
        <section key={group.name} aria-label={group.name}>
          <h2 className="mb-2 text-base font-bold text-emerald-950">{group.name}</h2>
          <div className="space-y-1.5">
            {group.items.map(({ name, description, path, icon: Icon, color }) => (
              <Link key={path} to={path} className="flex min-h-[68px] items-center gap-4 rounded-2xl border border-slate-200 bg-white p-3 hover:bg-slate-50 transition-colors">
                <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${color}`}><Icon size={24} /></span>
                <span className="min-w-0 flex-1"><span className="block text-base font-semibold text-slate-900">{name}</span><span className="hidden md:block text-xs text-slate-500">{description}</span></span>
                <ChevronRight size={18} className="shrink-0 text-slate-400" aria-hidden="true" />
              </Link>
            ))}
          </div>
        </section>
      ))}
      <AssistantLauncher onOpen={openAssistant} />
      {isInstallable && <button type="button" onClick={promptInstall} className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-white p-3 text-sm font-semibold text-emerald-700"><Download size={18} />Cài đặt ứng dụng</button>}
    </div>
  );
}

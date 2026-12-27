import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Copy, X } from 'lucide-react';
import useDialogFocus from '../../hooks/useDialogFocus';
import { detectInstallPlatform } from '../../utils/installPrompt';

const IOS_STEPS = [
  'Chạm nút Chia sẻ (hình vuông có mũi tên hướng lên). Nếu không thấy, chạm nút ••• trước.',
  'Kéo xuống và chọn “Thêm vào Màn hình chính” (có máy ghi “Thêm vào MH chính”).',
  'Nếu có mục mở dưới dạng ứng dụng web, hãy để bật, rồi chạm “Thêm”.',
];
const IOS_NOTE = 'Ứng dụng trên màn hình chính lưu dữ liệu riêng với Safari: bạn cần đăng nhập lại, và bản nháp chưa gửi trong Safari không được chuyển sang.';

// `link` shows the address to open in another browser.
const GUIDES = {
  'ios-safari': { intro: 'iPhone và iPad không có hộp thoại cài đặt. Hãy thêm từ Safari:', steps: IOS_STEPS, note: IOS_NOTE },
  'ios-other': {
    intro: 'Trên iPhone và iPad, hãy cài đặt bằng Safari:',
    steps: ['Sao chép liên kết bên dưới và mở bằng Safari.', ...IOS_STEPS],
    note: IOS_NOTE,
    link: true,
  },
  'ios-in-app': {
    intro: 'Bạn đang mở website bên trong một ứng dụng khác (như Zalo, Facebook, Messenger) nên không cài đặt được tại đây.',
    steps: ['Mở trình đơn của ứng dụng (thường là nút •••) và chọn mở bằng trình duyệt hoặc Safari. Nếu không có, sao chép liên kết bên dưới và dán vào Safari.', ...IOS_STEPS],
    note: IOS_NOTE,
    link: true,
  },
  'in-app': {
    intro: 'Bạn đang mở website bên trong một ứng dụng khác (như Zalo, Facebook, Messenger) nên không cài đặt được tại đây.',
    steps: [
      'Mở trình đơn của ứng dụng (thường là nút ••• hoặc ⋮ ở góc trên) và chọn mở bằng trình duyệt.',
      'Nếu không có mục này, sao chép liên kết bên dưới và dán vào Chrome.',
      'Trong Chrome, bấm lại nút “Cài đặt Nông Trợ AI”.',
    ],
    link: true,
  },
  samsung: {
    intro: 'Trình duyệt chưa đưa ra hộp thoại cài đặt. Bạn có thể cài thủ công trong Samsung Internet:',
    steps: [
      'Nếu thanh địa chỉ có biểu tượng cài đặt (mũi tên hướng xuống), hãy chạm vào đó.',
      'Nếu không, mở trình đơn ☰, chọn thêm trang vào Màn hình chính.',
      'Xác nhận theo hướng dẫn trên màn hình.',
    ],
  },
  android: {
    intro: 'Trình duyệt chưa đưa ra hộp thoại cài đặt. Bạn có thể cài thủ công:',
    steps: [
      'Mở trình đơn ⋮ của trình duyệt.',
      'Chọn “Cài đặt ứng dụng” hoặc “Thêm vào Màn hình chính”.',
      'Chạm “Cài đặt” để xác nhận.',
    ],
    note: 'Nếu không thấy các mục này, hãy mở website bằng Chrome, không dùng chế độ ẩn danh.',
  },
  'desktop-chrome': {
    intro: 'Trình duyệt chưa đưa ra hộp thoại cài đặt. Bạn có thể cài thủ công:',
    steps: [
      'Bấm biểu tượng cài đặt ở bên phải thanh địa chỉ, nếu có.',
      'Nếu không, mở trình đơn ⋮, tìm mục cài đặt trang dưới dạng ứng dụng.',
      'Bấm “Cài đặt” để xác nhận.',
    ],
    note: 'Không cài đặt được trong cửa sổ ẩn danh.',
  },
  'desktop-edge': {
    intro: 'Trình duyệt chưa đưa ra hộp thoại cài đặt. Bạn có thể cài thủ công trong Edge:',
    steps: [
      'Bấm biểu tượng cài đặt ở bên phải thanh địa chỉ, nếu có.',
      'Nếu không, mở trình đơn •••, chọn Công cụ khác → Ứng dụng → Cài đặt trang web này dưới dạng ứng dụng.',
      'Bấm “Cài đặt” để xác nhận.',
    ],
    note: 'Không cài đặt được trong cửa sổ InPrivate.',
  },
  'mac-safari': {
    intro: 'Safari trên máy Mac không có hộp thoại cài đặt. Bạn có thể thêm thủ công:',
    steps: ['Mở trình đơn Tệp trên thanh trình đơn.', 'Chọn “Thêm vào Dock”, rồi bấm “Thêm”.'],
    note: 'Cần macOS Sonoma trở lên. Với máy cũ hơn, hãy dùng Chrome hoặc Edge.',
  },
  'desktop-unsupported': {
    intro: 'Trình duyệt này có thể không hỗ trợ cài đặt website thành ứng dụng.',
    steps: ['Sao chép liên kết bên dưới và mở bằng Chrome hoặc Edge.', 'Bấm lại nút “Cài đặt Nông Trợ AI”.'],
    link: true,
  },
};

function SiteLink() {
  const [copyState, setCopyState] = useState('idle'); // 'idle' | 'copied' | 'failed'
  const url = window.location.origin;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopyState('copied');
    } catch {
      setCopyState('failed');
    }
  };
  return (
    <div className="mt-4">
      <p className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-sm font-medium text-slate-800 select-all [overflow-wrap:anywhere]">{url}</p>
      <button
        type="button"
        onClick={copy}
        className="mt-2 w-full flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
      >
        <Copy size={16} />Sao chép liên kết
      </button>
      <p role="status" className="mt-1 text-sm text-slate-600 empty:hidden">
        {copyState === 'copied' && 'Đã sao chép liên kết.'}
        {copyState === 'failed' && 'Không sao chép được. Hãy chạm giữ địa chỉ ở trên để sao chép.'}
      </p>
    </div>
  );
}

export default function InstallGuideDialog({ onClose }) {
  const dialogRef = useDialogFocus(true, onClose);
  const { intro, steps, note, link } = GUIDES[detectInstallPlatform(navigator)];

  return createPortal(
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-slate-900/50" onClick={onClose}>
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="install-guide-title"
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-md max-h-[90dvh] overflow-y-auto overscroll-contain bg-white rounded-xl shadow-xl p-5 sm:p-6 text-slate-800 focus:outline-none"
      >
        <div className="flex items-start justify-between gap-3">
          <h2 id="install-guide-title" className="text-lg font-bold text-slate-900 mt-2">Cài đặt Nông Trợ AI</h2>
          <button type="button" aria-label="Đóng" onClick={onClose} className="shrink-0 w-11 h-11 -mr-2 flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 transition-colors">
            <X size={20} />
          </button>
        </div>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">{intro}</p>
        <ol className="mt-3 list-decimal pl-5 space-y-2 text-base leading-relaxed marker:font-semibold marker:text-emerald-700">
          {steps.map((step) => <li key={step}>{step}</li>)}
        </ol>
        {link && <SiteLink />}
        {note && <p className="mt-4 text-sm leading-relaxed text-slate-600">{note}</p>}
        <p className="mt-3 text-sm leading-relaxed text-slate-600">
          Tên mục có thể khác tùy phiên bản. Nếu bạn đã cài đặt trước đó, hãy mở Nông Trợ AI từ biểu tượng trên thiết bị.
        </p>
        <button type="button" onClick={onClose} className="mt-5 w-full min-h-[44px] rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-medium transition-colors">
          Đã hiểu
        </button>
      </div>
    </div>,
    document.body,
  );
}

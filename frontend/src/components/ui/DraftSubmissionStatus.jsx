import { useState } from 'react';
import apiClient from '../../services/apiClient';
import { useLedgerRequestScope } from '../../hooks/useLedgerRequestScope';

// Read-only reconciliation. It cannot delete a draft, unlock a claim or finish a form.
export default function DraftSubmissionStatus({ areaId, flow, submissionKey }) {
  const scope = useLedgerRequestScope([areaId, flow, submissionKey].join('|'));
  const [checking, setChecking] = useState(false);
  const [message, setMessage] = useState('Kết quả gửi chưa xác định. Giữ bản nháp và mã gửi; không tạo nháp mới để gửi lại.');
  const check = async () => {
    const attempt = scope.claim('status');
    if (!attempt) return;
    setChecking(true);
    try {
      const result = await apiClient.get(`/cultivation-areas/${areaId}/${flow}/submissions/${submissionKey}`);
      if (scope.current(attempt)) setMessage(result.data.message);
    } catch {
      if (scope.current(attempt)) setMessage('Chưa đối soát được. Giữ bản nháp và mã gửi, thử kiểm tra lại khi có kết nối.');
    } finally {
      if (scope.current(attempt)) { scope.release(attempt); setChecking(false); }
    }
  };
  return (
    <div data-testid="draft-submission-status" role="status" className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
      <p>{message}</p>
      <button type="button" disabled={checking} onClick={check} className="mt-2 font-semibold underline disabled:opacity-50">
        {checking ? 'Đang đối soát…' : 'Kiểm tra kết quả đã gửi'}
      </button>
    </div>
  );
}

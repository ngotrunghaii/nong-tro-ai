import { useAuth } from '../../contexts/AuthContext';

export default function SessionStatus() {
  const { verificationError, retryVerification, logout } = useAuth();
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 text-slate-500 gap-4">
      {verificationError ? (
        <>
          <p role="alert">{verificationError}</p>
          <button type="button" onClick={retryVerification} className="rounded-lg bg-emerald-600 px-4 py-2 text-white">Thử lại</button>
          <button type="button" onClick={() => logout()} className="text-sm">Đăng xuất</button>
        </>
      ) : (
        <>
          <div className="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-medium">Đang xác minh phiên đăng nhập...</p>
        </>
      )}
    </div>
  );
}

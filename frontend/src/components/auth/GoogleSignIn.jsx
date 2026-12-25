import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, Loader2 } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { authService } from '../../services/authService';
import { connectGoogle, drawGoogleButton, googleClientId } from '../../services/googleIdentity';
import { AUTH_ERROR_CODES } from '../../utils/authErrorCodes';
import { authStorage } from '../../utils/authStorage';

/** "Continue with Google", shared by the login and register pages. */
export default function GoogleSignIn({ disabled = false, onLinkingChange }) {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [buttonState, setButtonState] = useState('loading'); // 'loading' | 'ready' | 'failed'
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [link, setLink] = useState(null); // { credential, message } while confirming an existing account
  const [password, setPassword] = useState('');
  const buttonRef = useRef(null);
  const busyRef = useRef(false);
  const mountedRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  const changeLink = useCallback((next) => {
    setLink(next);
    setPassword('');
    onLinkingChange?.(!!next);
  }, [onLinkingChange]);

  const submit = useCallback(async (credential, currentPassword) => {
    if (busyRef.current) return;
    const revision = authStorage.getRevision();
    busyRef.current = true;
    setBusy(true);
    setError('');
    try {
      const { data } = currentPassword === undefined
        ? await authService.loginWithGoogle(credential)
        : await authService.linkGoogle(credential, currentPassword);
      // Another sign-in may have finished while this one was pending.
      if (!mountedRef.current || revision !== authStorage.getRevision()) return;
      login(data.user, data.token);
      navigate(data.user.role === 'admin' ? '/admin' : '/overview', { replace: true });
    } catch (err) {
      if (!mountedRef.current) return;
      const code = err.cause?.response?.data?.code;
      if (code === AUTH_ERROR_CODES.GOOGLE_LINK_REQUIRED) {
        changeLink({ credential, message: err.message });
        return;
      }
      if (code === AUTH_ERROR_CODES.GOOGLE_TOKEN_INVALID) changeLink(null); // choose the account again
      setError(err.message);
    } finally {
      busyRef.current = false;
      if (mountedRef.current) setBusy(false);
    }
  }, [login, navigate, changeLink]);

  const linking = !!link;
  useEffect(() => {
    if (!googleClientId || linking) return undefined;
    let active = true;
    let disconnect;
    let observer;
    connectGoogle((credential) => submit(credential)).then((cleanup) => {
      if (!active) { cleanup(); return; }
      disconnect = cleanup;
      const container = buttonRef.current;
      let width = 0;
      const draw = () => {
        if (container.clientWidth === width) return;
        width = container.clientWidth;
        drawGoogleButton(container);
      };
      draw();
      observer = new ResizeObserver(draw);
      observer.observe(container);
      setButtonState('ready');
    }).catch(() => { if (active) setButtonState('failed'); });
    return () => {
      active = false;
      observer?.disconnect();
      disconnect?.();
    };
  }, [submit, attempt, linking]);

  if (!googleClientId) return null;

  const errorBox = error && (
    <div role="alert" className="flex p-3 rounded-md bg-red-50 text-red-600 border border-red-100 items-start">
      <AlertCircle size={20} className="mr-3 shrink-0 mt-0.5" />
      <p className="text-sm font-medium">{error}</p>
    </div>
  );

  if (link) {
    return (
      <form
        aria-label="Liên kết tài khoản Google"
        className="flex flex-col gap-4"
        onSubmit={(event) => { event.preventDefault(); submit(link.credential, password); }}
      >
        <p role="status" className="p-3 rounded-md bg-amber-50 text-amber-800 border border-amber-100 text-sm font-medium break-words">{link.message}</p>
        {errorBox}
        <div>
          <div className="flex justify-between items-center mb-1">
            <label htmlFor="google-link-password" className="block text-sm font-medium text-slate-700">
              Mật khẩu hiện tại <span className="text-red-500">*</span>
            </label>
            <Link to="/forgot-password" className="text-sm font-medium text-emerald-600 hover:text-emerald-500 transition-colors">
              Quên mật khẩu?
            </Link>
          </div>
          <input
            id="google-link-password"
            type="password"
            autoComplete="current-password"
            autoFocus
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            disabled={busy}
            className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors text-base"
          />
        </div>
        <button
          type="submit"
          disabled={busy}
          className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-medium py-3 px-4 rounded-lg transition-colors flex items-center justify-center disabled:opacity-70 disabled:cursor-not-allowed min-h-[48px]"
        >
          {busy && <Loader2 size={18} className="animate-spin mr-2" />}
          {busy ? 'Đang xử lý...' : 'Liên kết và đăng nhập'}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => { setError(''); setButtonState('loading'); changeLink(null); }}
          className="w-full border border-slate-300 text-slate-700 hover:bg-slate-50 font-medium py-3 px-4 rounded-lg transition-colors disabled:opacity-70 min-h-[48px]"
        >
          Hủy
        </button>
      </form>
    );
  }

  return (
    <div className="mb-6">
      {errorBox && <div className="mb-4">{errorBox}</div>}
      {buttonState !== 'failed' && <div className="relative min-h-[44px] flex items-center justify-center">
        <div
          ref={buttonRef}
          inert={busy || disabled}
          className={`w-full flex justify-center transition-opacity ${busy ? 'opacity-0' : disabled ? 'opacity-50' : ''}`}
        />
        {(busy || buttonState === 'loading') && (
          <p role="status" className="absolute inset-0 flex items-center justify-center text-sm font-medium text-slate-600">
            <Loader2 size={18} className="animate-spin mr-2" />
            {busy ? 'Đang đăng nhập bằng Google...' : 'Đang tải đăng nhập Google...'}
          </p>
        )}
      </div>}
      {buttonState === 'failed' && (
        <div role="alert" className="flex flex-wrap items-center justify-center gap-x-2 text-sm text-slate-600">
          <span>Không tải được đăng nhập Google. Hãy kiểm tra kết nối mạng.</span>
          <button
            type="button"
            onClick={() => { setButtonState('loading'); setAttempt((value) => value + 1); }}
            className="min-h-[44px] px-2 font-medium text-emerald-600 hover:text-emerald-500"
          >
            Thử lại
          </button>
        </div>
      )}
      <div className="mt-6 flex items-center gap-3 text-sm text-slate-500" aria-hidden="true">
        <span className="h-px flex-1 bg-slate-200" />
        hoặc dùng email
        <span className="h-px flex-1 bg-slate-200" />
      </div>
    </div>
  );
}

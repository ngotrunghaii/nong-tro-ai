// Google Identity Services: https://developers.google.com/identity/gsi/web
const SCRIPT_URL = 'https://accounts.google.com/gsi/client?hl=vi';

// Public identifier, not a secret. The button stays hidden until it is configured.
export const googleClientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim();

let scriptPromise = null;
let initialized = false;
let onCredential = null;

const loadScript = () => {
  if (window.google?.accounts?.id) return Promise.resolve();
  scriptPromise ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    const fail = () => {
      script.remove();
      scriptPromise = null; // allow a retry
      reject(new Error('Google Identity Services unavailable'));
    };
    script.src = SCRIPT_URL;
    script.async = true;
    script.onload = () => (window.google?.accounts?.id ? resolve() : fail());
    script.onerror = fail;
    document.head.append(script);
  });
  return scriptPromise;
};

/** Load Google's script and make `handler` receive the ID token. Returns a cleanup function. */
export const connectGoogle = async (handler) => {
  await loadScript();
  if (!initialized) {
    // initialize() must run once per page load, so route its callback to the mounted page.
    window.google.accounts.id.initialize({
      client_id: googleClientId,
      callback: (response) => onCredential?.(response?.credential),
      auto_select: false,
    });
    initialized = true;
  }
  onCredential = handler;
  return () => { if (onCredential === handler) onCredential = null; };
};

export const drawGoogleButton = (container) => {
  container.replaceChildren();
  window.google.accounts.id.renderButton(container, {
    type: 'standard',
    theme: 'outline',
    size: 'large',
    text: 'continue_with',
    shape: 'rectangular',
    logo_alignment: 'center',
    locale: 'vi',
    width: Math.round(Math.min(400, Math.max(200, container.clientWidth))), // Google allows 200-400 px
  });
};

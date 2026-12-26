const STANDALONE_QUERY = '(display-mode: standalone), (display-mode: minimal-ui)';

/** True when the page runs as an installed app. Full screen is left out: F11 in a normal tab matches it too. */
export function isStandalone(win) {
  return win.navigator?.standalone === true || !!win.matchMedia?.(STANDALONE_QUERY).matches;
}

/**
 * Keeps the browser's install event for the whole visit. The browser fires it when it chooses, on whatever page
 * is open, so a component that starts listening later would never see it.
 */
export function createInstallStore(win) {
  let deferred = null;
  let state = { canPrompt: false, prompting: false, installed: false, standalone: isStandalone(win) };
  const listeners = new Set();
  const update = (patch) => {
    state = { ...state, ...patch };
    listeners.forEach((listener) => listener());
  };

  win.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault(); // The dialog opens only when the visitor presses an install button.
    deferred = event;
    update({ canPrompt: true, installed: false });
  });
  win.addEventListener('appinstalled', () => {
    deferred = null;
    update({ canPrompt: false, installed: true });
  });
  win.matchMedia?.(STANDALONE_QUERY).addEventListener?.('change', () => update({ standalone: isStandalone(win) }));

  return {
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getSnapshot: () => state,
    /**
     * Opens the browser's own dialog. Must be called from a click.
     * 'accepted' only means the visitor agreed; `installed` is set once the browser confirms it.
     * @returns {Promise<'accepted' | 'dismissed' | 'unavailable'>}
     */
    promptInstall: async () => {
      const event = deferred;
      if (!event) return 'unavailable';
      deferred = null; // Each event can be used once.
      update({ canPrompt: false, prompting: true });
      try {
        await event.prompt();
        return (await event.userChoice).outcome;
      } catch {
        return 'unavailable';
      } finally {
        update({ prompting: false });
      }
    },
  };
}

const IN_APP = /Zalo|FBAN|FBAV|FB_IAB|FB4A|Messenger|Instagram|\bLine\/|TikTok|musical_ly|Bytedance|; wv\)/i;
const IOS_OTHER = /CriOS|FxiOS|EdgiOS|OPiOS|OPT\/|GSA\/|DuckDuckGo|coc_coc/i;

/** Chooses which manual instructions to show. It never decides whether the app is installed. */
export function detectInstallPlatform({ userAgent = '', maxTouchPoints = 0 } = {}) {
  // iPadOS identifies itself as a Mac; no Mac has a touch screen.
  const ios = /iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1);
  if (ios) {
    if (IN_APP.test(userAgent) || !/Safari\//.test(userAgent)) return 'ios-in-app';
    return IOS_OTHER.test(userAgent) ? 'ios-other' : 'ios-safari';
  }
  if (IN_APP.test(userAgent)) return 'in-app';
  if (/SamsungBrowser/.test(userAgent)) return 'samsung';
  if (/Android/.test(userAgent)) return 'android';
  if (/Edg\//.test(userAgent)) return 'desktop-edge';
  if (/Firefox\//.test(userAgent)) return 'desktop-unsupported';
  if (/Chrome\//.test(userAgent)) return 'desktop-chrome';
  return /Macintosh/.test(userAgent) && /Safari\//.test(userAgent) ? 'mac-safari' : 'desktop-unsupported';
}

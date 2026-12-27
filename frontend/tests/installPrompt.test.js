import test from 'node:test';
import assert from 'node:assert/strict';
import { createInstallStore, detectInstallPlatform, isStandalone } from '../src/utils/installPrompt.js';

function fakeWindow({ standalone = false, navigatorStandalone } = {}) {
  const win = new EventTarget();
  const media = new EventTarget();
  media.matches = standalone;
  win.matchMedia = () => media;
  win.navigator = { standalone: navigatorStandalone };
  win.setStandalone = (value) => { media.matches = value; media.dispatchEvent(new Event('change')); };
  return win;
}

function installEvent(outcome = 'accepted', prompt = async () => {}) {
  const event = new Event('beforeinstallprompt', { cancelable: true });
  event.calls = 0;
  event.prompt = () => { event.calls++; return prompt(); };
  event.userChoice = Promise.resolve({ outcome });
  return event;
}

test('An event fired before any component subscribes is kept, and nothing opens by itself', () => {
  const win = fakeWindow();
  const store = createInstallStore(win);
  const event = installEvent();
  win.dispatchEvent(event);
  assert.equal(event.defaultPrevented, true);
  assert.equal(event.calls, 0);
  assert.equal(store.getSnapshot().canPrompt, true);
});

test('No event means unavailable, never installed', async () => {
  const store = createInstallStore(fakeWindow());
  assert.equal(await store.promptInstall(), 'unavailable');
  assert.deepEqual(store.getSnapshot(), { canPrompt: false, prompting: false, installed: false, standalone: false });
});

test('Accepting is not reported as installed until the browser confirms it', async () => {
  const win = fakeWindow();
  const store = createInstallStore(win);
  win.dispatchEvent(installEvent('accepted'));
  assert.equal(await store.promptInstall(), 'accepted');
  assert.equal(store.getSnapshot().installed, false);
  win.dispatchEvent(new Event('appinstalled'));
  assert.equal(store.getSnapshot().installed, true);
});

test('A dismissed event is used once; a later event can be used again', async () => {
  const win = fakeWindow();
  const store = createInstallStore(win);
  const first = installEvent('dismissed');
  win.dispatchEvent(first);
  assert.equal(await store.promptInstall(), 'dismissed');
  assert.equal(await store.promptInstall(), 'unavailable');
  assert.equal(first.calls, 1);
  assert.equal(store.getSnapshot().installed, false);
  win.dispatchEvent(installEvent('accepted'));
  assert.equal(await store.promptInstall(), 'accepted');
});

test('Two quick clicks open one dialog', async () => {
  const win = fakeWindow();
  const store = createInstallStore(win);
  const event = installEvent();
  win.dispatchEvent(event);
  const both = [store.promptInstall(), store.promptInstall()];
  assert.equal(store.getSnapshot().prompting, true);
  assert.deepEqual(await Promise.all(both), ['accepted', 'unavailable']);
  assert.equal(event.calls, 1);
  assert.equal(store.getSnapshot().prompting, false);
});

test('A dialog the browser refuses to open falls back to unavailable', async () => {
  const win = fakeWindow();
  const store = createInstallStore(win);
  win.dispatchEvent(installEvent('accepted', () => Promise.reject(new DOMException('no', 'NotAllowedError'))));
  assert.equal(await store.promptInstall(), 'unavailable');
  assert.equal(store.getSnapshot().prompting, false);
});

test('An event after uninstalling clears the installed state', () => {
  const win = fakeWindow();
  const store = createInstallStore(win);
  win.dispatchEvent(new Event('appinstalled'));
  win.dispatchEvent(installEvent());
  assert.deepEqual(store.getSnapshot(), { canPrompt: true, prompting: false, installed: false, standalone: false });
});

test('Standalone mode is read from the display mode or iOS, and followed when it changes', () => {
  assert.equal(isStandalone(fakeWindow({ standalone: true })), true);
  assert.equal(isStandalone(fakeWindow({ navigatorStandalone: true })), true);
  assert.equal(isStandalone(fakeWindow({ navigatorStandalone: false })), false);
  assert.equal(isStandalone({}), false);
  const win = fakeWindow();
  const store = createInstallStore(win);
  let calls = 0;
  const unsubscribe = store.subscribe(() => { calls++; });
  win.setStandalone(true);
  assert.equal(store.getSnapshot().standalone, true);
  unsubscribe();
  win.setStandalone(false);
  assert.equal(calls, 1);
});

const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)';
const ANDROID = 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko)';
const WINDOWS = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36';
const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Safari/605.1.15';
for (const [name, expected, userAgent, maxTouchPoints] of [
  ['iPhone Safari', 'ios-safari', `${IOS} Version/18.5 Mobile/15E148 Safari/604.1`],
  ['iPad Safari with a Mac user agent', 'ios-safari', MAC, 5],
  ['iPhone Chrome', 'ios-other', `${IOS} CriOS/140.0.0.0 Mobile/15E148 Safari/604.1`],
  ['iPhone Zalo', 'ios-in-app', `${IOS} Mobile/15E148 Zalo iOS/650 ZaloTheme/light ZaloLanguage/vn`],
  ['iPhone Facebook', 'ios-in-app', `${IOS} Mobile/15E148 [FBAN/FBIOS;FBAV/500.0.0;FBDV/iPhone15,2]`],
  ['iPhone Messenger', 'ios-in-app', `${IOS} Mobile/15E148 [FBAN/MessengerForiOS;FBAV/500.0.0]`],
  ['iPhone unknown web view', 'ios-in-app', `${IOS} Mobile/15E148`],
  ['Android Chrome', 'android', `${ANDROID} Chrome/140.0.0.0 Mobile Safari/537.36`],
  ['Android Zalo', 'in-app', `${ANDROID} Version/4.0 Chrome/140.0.0.0 Mobile Safari/537.36 Zalo android/1250 ZaloTheme/light`],
  ['Android Facebook', 'in-app', `${ANDROID.replace('Pixel 9)', 'Pixel 9; wv)')} Version/4.0 Chrome/140.0.0.0 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/500.0.0;]`],
  ['Android Messenger', 'in-app', `${ANDROID} Version/4.0 Chrome/140.0.0.0 Mobile Safari/537.36 [FB_IAB/Orca-Android;FBAV/500.0.0;]`],
  ['Android unknown web view', 'in-app', `${ANDROID.replace('Pixel 9)', 'Pixel 9; wv)')} Version/4.0 Chrome/140.0.0.0 Mobile Safari/537.36`],
  ['Samsung Internet', 'samsung', `${ANDROID} SamsungBrowser/28.0 Chrome/130.0.0.0 Mobile Safari/537.36`],
  ['Android Firefox', 'android', 'Mozilla/5.0 (Android 15; Mobile; rv:140.0) Gecko/140.0 Firefox/140.0'],
  ['Windows Chrome', 'desktop-chrome', WINDOWS],
  ['Windows Chrome with a touch screen', 'desktop-chrome', WINDOWS, 10],
  ['Windows Edge', 'desktop-edge', `${WINDOWS} Edg/140.0.0.0`],
  ['Windows Firefox', 'desktop-unsupported', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:140.0) Gecko/20100101 Firefox/140.0'],
  ['Mac Safari', 'mac-safari', MAC, 0],
  ['Missing user agent', 'desktop-unsupported', undefined],
]) {
  test(`Instructions for ${name}: ${expected}`, () => {
    assert.equal(detectInstallPlatform({ userAgent, maxTouchPoints }), expected);
  });
}

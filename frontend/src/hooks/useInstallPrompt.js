import { useSyncExternalStore } from 'react';
import { createInstallStore } from '../utils/installPrompt';

// Created when this module loads, not when a component mounts; main.jsx imports it before rendering.
const store = createInstallStore(window);

export function useInstallPrompt() {
  const state = useSyncExternalStore(store.subscribe, store.getSnapshot);
  return { ...state, promptInstall: store.promptInstall };
}

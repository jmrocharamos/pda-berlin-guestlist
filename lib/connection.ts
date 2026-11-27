import { useSyncExternalStore } from 'react';

// Shared online/offline state for the staff and door screens.
// The phone's own online flag is not always reliable (it can say "online" with
// no real signal), so a failed or timed-out request also marks the app offline
// until the next request succeeds.

export const OFFLINE_SAVE_MESSAGE = 'You are offline. Nothing was saved — try again when the connection is back.';
export const LOST_SAVE_MESSAGE = 'Connection lost while saving. Check this guest when you are back online before trying again.';

let requestFailed = false;
const listeners = new Set<() => void>();

function notify() { listeners.forEach((listener) => listener()); }

export function reportConnection(ok: boolean) {
  if (requestFailed === !ok) return;
  requestFailed = !ok;
  notify();
}

export function isOffline() {
  return requestFailed || (typeof navigator !== 'undefined' && navigator.onLine === false);
}

export function isNetworkError(error: unknown) {
  return error instanceof TypeError || (error instanceof DOMException && (error.name === 'TimeoutError' || error.name === 'AbortError'));
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener('online', listener);
  window.addEventListener('offline', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('online', listener);
    window.removeEventListener('offline', listener);
  };
}

export function useOffline() {
  return useSyncExternalStore(subscribe, isOffline, () => false);
}

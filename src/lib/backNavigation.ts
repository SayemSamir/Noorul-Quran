import { App as CapacitorApp } from '@capacitor/app';
import { isNativeApp } from './apiBase';

export type BackHandler = () => boolean | void;

interface HandlerEntry {
  id: string;
  handler: BackHandler;
  priority: number;
  createdAt: number;
}

let handlers: HandlerEntry[] = [];
let nextId = 1;
let lastRootBackPress = 0;
let defaultFallback: (() => boolean | void) | null = null;
let toastTimeout: number | null = null;
let ignoreNextPopState = 0;

function showToast(msg: string) {
  if (typeof document === 'undefined') return;
  const existing = document.getElementById('noorul-exit-toast');
  if (existing) existing.remove();
  if (toastTimeout) window.clearTimeout(toastTimeout);

  const toast = document.createElement('div');
  toast.id = 'noorul-exit-toast';
  toast.innerText = msg;
  toast.style.position = 'fixed';
  toast.style.bottom = '80px';
  toast.style.left = '50%';
  toast.style.transform = 'translateX(-50%)';
  toast.style.backgroundColor = 'rgba(5, 46, 36, 0.95)';
  toast.style.color = '#f0d99a';
  toast.style.padding = '8px 16px';
  toast.style.borderRadius = '9999px';
  toast.style.fontSize = '12px';
  toast.style.fontWeight = '600';
  toast.style.boxShadow = '0 4px 14px rgba(0,0,0,0.4)';
  toast.style.border = '1px solid rgba(214, 179, 106, 0.4)';
  toast.style.zIndex = '99999';
  toast.style.pointerEvents = 'none';
  toast.style.transition = 'opacity 0.25s ease';
  document.body.appendChild(toast);

  toastTimeout = window.setTimeout(() => {
    toast.style.opacity = '0';
    setTimeout(() => toast.remove(), 250);
  }, 1800);
}

/**
 * Triggers the topmost registered back handler.
 * Returns true if the action was handled and consumed.
 */
export function triggerBack(): boolean {
  if (handlers.length > 0) {
    // Sort descending by priority, then by recency (latest first)
    const sorted = [...handlers].sort((a, b) => {
      if (b.priority !== a.priority) return b.priority - a.priority;
      return b.createdAt - a.createdAt;
    });

    const top = sorted[0];
    // Remove from active list
    handlers = handlers.filter((h) => h.id !== top.id);

    try {
      const result = top.handler();
      // If handler explicitly returned false, it did not consume it
      if (result !== false) {
        return true;
      }
    } catch {
      // ignore handler error, consider consumed
      return true;
    }
  }

  // If no stack handler consumed it, try default fallback (e.g. subviews/tabs)
  if (defaultFallback) {
    try {
      const fbResult = defaultFallback();
      if (fbResult !== false) {
        return true;
      }
    } catch {
      return true;
    }
  }

  return false;
}

/**
 * Register a back handler. Runs when Android hardware back button,
 * edge swipe-back gesture, or browser popstate occurs.
 */
export function registerBackHandler(handler: BackHandler, priority = 10): () => void {
  const id = `back_${nextId++}_${Date.now()}`;
  const entry: HandlerEntry = {
    id,
    handler,
    priority,
    createdAt: Date.now(),
  };
  handlers.push(entry);

  let statePushed = false;
  // In web browsers, push a state so that phone browser edge-swipe gesture also fires popstate
  if (typeof window !== 'undefined' && !isNativeApp()) {
    try {
      window.history.pushState({ noorulBackId: id }, '');
      statePushed = true;
    } catch {
      // ignore state errors
    }
  }

  const unregister = () => {
    const idx = handlers.findIndex((h) => h.id === id);
    if (idx !== -1) {
      handlers.splice(idx, 1);
    }
    if (statePushed && typeof window !== 'undefined') {
      try {
        if (window.history.state?.noorulBackId === id) {
          ignoreNextPopState += 1;
          window.history.back();
        }
      } catch {
        // ignore
      }
      statePushed = false;
    }
  };

  return unregister;
}

/**
 * Set global fallback handler for when no modal or sub-reader is open
 * (e.g., returning from Quran reader to Surah directory, or switching tabs to Home).
 */
export function setDefaultBackFallback(fallback: (() => boolean | void) | null) {
  defaultFallback = fallback;
}

let listenerInitialized = false;

/**
 * Initialize Capacitor native backButton and Web popstate listeners.
 * Safe to call multiple times (idempotent).
 */
export function initBackNavigation() {
  if (listenerInitialized || typeof window === 'undefined') return;
  listenerInitialized = true;

  // 1) Native Capacitor Android Hardware Back Button + Side Gesture listener
  try {
    CapacitorApp.addListener('backButton', async () => {
      const handled = triggerBack();
      if (handled) return;

      // If at root and no handler consumed it
      const isBn = document.documentElement.lang === 'bn';
      const now = Date.now();
      if (now - lastRootBackPress < 2000) {
        await CapacitorApp.exitApp();
      } else {
        lastRootBackPress = now;
        showToast(
          isBn
            ? 'অ্যাপ থেকে বের হতে আবার ব্যাক চাপুন'
            : 'Press back again to exit Noorul Quran'
        );
      }
    });
  } catch {
    // Not running inside native Capacitor container
  }

  // 2) Web Browser popstate (for mobile web edge-swipe gestures)
  window.addEventListener('popstate', () => {
    if (ignoreNextPopState > 0) {
      ignoreNextPopState -= 1;
      return;
    }
    if (handlers.length > 0) {
      const top = [...handlers].sort((a, b) => {
        if (b.priority !== a.priority) return b.priority - a.priority;
        return b.createdAt - a.createdAt;
      })[0];

      if (top) {
        handlers = handlers.filter((h) => h.id !== top.id);
        try {
          top.handler();
        } catch {
          // ignore
        }
      }
    } else if (defaultFallback) {
      try {
        defaultFallback();
      } catch {
        // ignore
      }
    }
  });
}

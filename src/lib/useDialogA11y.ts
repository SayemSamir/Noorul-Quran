import { useEffect, type RefObject } from 'react';

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

// Global LIFO stack so nested dialogs never collide on Escape or focus trapping
const openDialogStack: symbol[] = [];

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter((el) => {
    if (el.hasAttribute('disabled') || el.getAttribute('aria-hidden') === 'true') return false;
    const style = window.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden') return false;
    return true;
  });
}

export function useDialogA11y(
  isOpen: boolean,
  containerRef: RefObject<HTMLElement | null>,
  onClose: () => void,
  options?: { autoFocus?: boolean }
): void {
  const autoFocus = options?.autoFocus ?? true;

  useEffect(() => {
    if (!isOpen) return;

    const dialogId = Symbol('nq-dialog');
    openDialogStack.push(dialogId);
    const previousFocused =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    let rafId = 0;
    if (autoFocus) {
      rafId = window.requestAnimationFrame(() => {
        const container = containerRef.current;
        if (!container) return;
        // Respect existing focus inside container (e.g., autoFocus input)
        if (document.activeElement && container.contains(document.activeElement)) return;
        const explicitAuto = container.querySelector<HTMLElement>('[autofocus]');
        if (explicitAuto) {
          explicitAuto.focus({ preventScroll: true });
          return;
        }
        const focusables = getFocusableElements(container);
        if (focusables.length > 0) {
          focusables[0].focus({ preventScroll: true });
        } else {
          if (!container.hasAttribute('tabindex')) container.setAttribute('tabindex', '-1');
          container.focus({ preventScroll: true });
        }
      });
    }

    const onKeyDown = (e: KeyboardEvent) => {
      // Only the topmost dialog on the LIFO stack intercepts Escape & Tab trapping
      if (openDialogStack[openDialogStack.length - 1] !== dialogId) return;

      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
        return;
      }

      if (e.key === 'Tab') {
        const container = containerRef.current;
        if (!container) return;
        const focusables = getFocusableElements(container);
        if (focusables.length === 0) {
          e.preventDefault();
          return;
        }
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement as HTMLElement | null;

        if (!active || !container.contains(active)) {
          e.preventDefault();
          (e.shiftKey ? last : first).focus();
          return;
        }

        if (e.shiftKey && active === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && active === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown, true);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown, true);
      const idx = openDialogStack.lastIndexOf(dialogId);
      if (idx !== -1) openDialogStack.splice(idx, 1);

      if (previousFocused && previousFocused.isConnected) {
        try {
          previousFocused.focus({ preventScroll: true });
        } catch {
          // ignore unfocusable element
        }
      }
    };
  }, [isOpen, containerRef, onClose, autoFocus]);
}

import { useEffect, type RefObject } from 'react';

const FOCUSABLE_SELECTOR = [
  'button:not([disabled])',
  'a[href]',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

type Direction = 'up' | 'down' | 'left' | 'right';

function isElementVisible(el: HTMLElement): boolean {
  if (el.closest('[inert]')) return false;
  const style = window.getComputedStyle(el);
  if (style.display === 'none' || style.visibility === 'hidden') return false;
  const rect = el.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0;
}

export function getFocusableElements(root: HTMLElement): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    isElementVisible
  );
}

function findNextSpatialTarget(
  current: HTMLElement,
  candidates: HTMLElement[],
  direction: Direction
): HTMLElement | null {
  const cur = current.getBoundingClientRect();
  const curCx = cur.left + cur.width / 2;
  const curCy = cur.top + cur.height / 2;

  let best: HTMLElement | null = null;
  let bestScore = Number.POSITIVE_INFINITY;

  for (const el of candidates) {
    if (el === current) continue;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;

    const dx = cx - curCx;
    const dy = cy - curCy;

    let primary = 0;
    let secondary = 0;
    let valid = false;

    if (direction === 'down') {
      valid = cy > curCy + 4 && rect.top >= cur.bottom - 8;
      primary = dy;
      secondary = Math.abs(dx);
    } else if (direction === 'up') {
      valid = cy < curCy - 4 && rect.bottom <= cur.top + 8;
      primary = -dy;
      secondary = Math.abs(dx);
    } else if (direction === 'right') {
      const sameRow =
        Math.min(cur.bottom, rect.bottom) - Math.max(cur.top, rect.top) > -6;
      valid = sameRow && cx > curCx + 4;
      primary = dx;
      secondary = Math.abs(dy);
    } else if (direction === 'left') {
      const sameRow =
        Math.min(cur.bottom, rect.bottom) - Math.max(cur.top, rect.top) > -6;
      valid = sameRow && cx < curCx - 4;
      primary = -dx;
      secondary = Math.abs(dy);
    }

    if (!valid || primary <= 0) continue;

    // Prefer items aligned on the same column (for up/down) or same row (for left/right)
    const rowOrColOverlap =
      direction === 'left' || direction === 'right'
        ? Math.min(cur.bottom, rect.bottom) - Math.max(cur.top, rect.top) > 0
        : Math.min(cur.right, rect.right) - Math.max(cur.left, rect.left) > 0;

    const alignmentPenalty =
      direction === 'left' || direction === 'right'
        ? 0.5
        : rowOrColOverlap
        ? 0.4
        : 2.2;

    const score = primary + secondary * alignmentPenalty;
    if (score < bestScore) {
      bestScore = score;
      best = el;
    }
  }

  // Fallback for Up/Down: step through DOM order so controls in multi-column grids never get orphaned
  if (!best && (direction === 'down' || direction === 'up')) {
    const idx = candidates.indexOf(current);
    if (idx !== -1) {
      const fallbackIdx = direction === 'down' ? idx + 1 : idx - 1;
      if (fallbackIdx >= 0 && fallbackIdx < candidates.length) {
        return candidates[fallbackIdx];
      }
    }
  }

  return best;
}

function shouldKeepArrowInsideTextControl(
  el: HTMLElement,
  direction: Direction
): boolean {
  if (el instanceof HTMLInputElement) {
    const textTypes = new Set([
      'text',
      'password',
      'search',
      'email',
      'url',
      'tel',
      'number',
    ]);
    if (!textTypes.has(el.type)) return false;

    // Always allow Up/Down to exit single-line inputs on Fire TV
    if (direction === 'up' || direction === 'down') return false;

    const value = el.value || '';
    if (value.length === 0) return false;

    const start = el.selectionStart ?? 0;
    const end = el.selectionEnd ?? value.length;
    if (direction === 'left') return start > 0;
    if (direction === 'right') return end < value.length;
    return false;
  }

  if (el instanceof HTMLTextAreaElement) {
    const value = el.value || '';
    if (value.length === 0) return false;
    const start = el.selectionStart ?? 0;
    const end = el.selectionEnd ?? value.length;
    if (direction === 'up' || direction === 'left') return start > 0;
    if (direction === 'down' || direction === 'right') return end < value.length;
  }

  return false;
}

function getDirectionFromKey(key: string): Direction | null {
  switch (key) {
    case 'ArrowUp':
    case 'Up':
      return 'up';
    case 'ArrowDown':
    case 'Down':
      return 'down';
    case 'ArrowLeft':
    case 'Left':
      return 'left';
    case 'ArrowRight':
    case 'Right':
      return 'right';
    default:
      return null;
  }
}

interface UseDpadNavigationOptions {
  containerRef: RefObject<HTMLElement | null>;
  active: boolean;
  trapFocus?: boolean;
  autoFocus?: boolean;
  onBack?: () => void;
}

/**
 * Enables reliable Fire TV / Android TV D-pad spatial navigation inside modals
 * or full pages, preventing WebView focus traps and ensuring visible scroll tracking.
 */
export function useDpadNavigation({
  containerRef,
  active,
  trapFocus = false,
  autoFocus = false,
  onBack,
}: UseDpadNavigationOptions) {
  useEffect(() => {
    if (!active) return;

    const previouslyFocused =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    // Move initial focus inside the modal on open so Fire TV remote works immediately
    let rafId = 0;
    if (autoFocus) {
      rafId = window.requestAnimationFrame(() => {
        const container = containerRef.current;
        if (!container) return;

        const preferred = container.querySelector<HTMLElement>(
          '[data-initial-focus="true"]'
        );
        if (preferred && isElementVisible(preferred)) {
          preferred.focus();
          return;
        }

        const focusables = getFocusableElements(container);
        if (focusables.length > 0) {
          focusables[0].focus();
        }
      });
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      const container = containerRef.current;
      if (!container) return;

      // Handle Fire TV Back / Escape
      if (
        onBack &&
        (e.key === 'Escape' ||
          e.key === 'GoBack' ||
          e.key === 'BrowserBack')
      ) {
        e.preventDefault();
        e.stopPropagation();
        onBack();
        return;
      }

      const focusables = getFocusableElements(container);
      if (focusables.length === 0) return;

      const current =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
      const isInside = Boolean(current && container.contains(current));

      // Keep Tab cycling cleanly inside modal
      if (trapFocus && e.key === 'Tab') {
        e.preventDefault();
        const idx = current ? focusables.indexOf(current) : -1;
        const nextIdx = e.shiftKey
          ? idx <= 0
            ? focusables.length - 1
            : idx - 1
          : idx === -1 || idx >= focusables.length - 1
          ? 0
          : idx + 1;
        focusables[nextIdx].focus();
        focusables[nextIdx].scrollIntoView({
          block: 'nearest',
          inline: 'nearest',
        });
        return;
      }

      const direction = getDirectionFromKey(e.key);
      if (!direction) return;

      // If focus escaped outside the active container (common on Fire TV WebView), recapture it
      if (!isInside || !current) {
        e.preventDefault();
        e.stopPropagation();
        focusables[0].focus();
        focusables[0].scrollIntoView({ block: 'nearest', inline: 'nearest' });
        return;
      }

      // Allow normal caret movement within non-empty text controls when appropriate
      if (shouldKeepArrowInsideTextControl(current, direction)) {
        return;
      }

      const nextTarget = findNextSpatialTarget(current, focusables, direction);
      if (nextTarget) {
        e.preventDefault();
        e.stopPropagation();
        nextTarget.focus();
        nextTarget.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      } else if (trapFocus) {
        // Inside a modal, consume boundary arrows so Android WebView can't escape to background elements
        e.preventDefault();
        e.stopPropagation();
        if (direction === 'down') {
          container.scrollBy({ top: 96, behavior: 'smooth' });
        } else if (direction === 'up') {
          container.scrollBy({ top: -96, behavior: 'smooth' });
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', handleKeyDown, true);

      // Restore focus back to the element that opened the modal after inert clears
      if (autoFocus && previouslyFocused) {
        window.setTimeout(() => {
          if (document.contains(previouslyFocused)) {
            previouslyFocused.focus();
          }
        }, 20);
      }
    };
  }, [active, autoFocus, containerRef, onBack, trapFocus]);
}

import { useEffect, useRef } from 'react';

export type PalaceArrowDirection = 'left' | 'up' | 'right' | 'down';
export type ChartLayerShortcutKey = 'major' | 'annual' | 'minor' | 'monthly' | 'flying';

export interface KeyboardShortcutHandlers {
  onOpenCommandPalette?: () => void;
  onEscape?: () => void;
  onPrevYear?: () => void;
  onNextYear?: () => void;
  onPrevMonth?: () => void;
  onNextMonth?: () => void;
  onToday?: () => void;
  onMovePalace?: (dir: PalaceArrowDirection) => void;
  onSelectPalaceIndex?: (index: number) => void;
  onToggleLayer?: (layer: ChartLayerShortcutKey) => void;
  onOpenScorePanel?: () => void;
  onFocusChat?: () => void;
  onOpenShortcutsHelp?: () => void;
}

/**
 * Returns true if the event target (or focused element) is a text-entry / form control
 * where single-key shortcuts must NOT hijack typing.
 */
export function isEditableEventTarget(target: EventTarget | null): boolean {
  if (!target || typeof target !== 'object') return false;
  const el = target as HTMLElement;
  const tag = typeof el.tagName === 'string' ? el.tagName.toUpperCase() : '';
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
    return true;
  }
  if (el.isContentEditable) return true;
  if (typeof el.getAttribute === 'function') {
    const ce = el.getAttribute('contenteditable');
    if (ce === '' || ce === 'true' || ce === 'plaintext-only') return true;
    const role = el.getAttribute('role');
    if (role === 'textbox' || role === 'combobox' || role === 'searchbox') return true;
  }
  return false;
}

const NUMBER_PALACE_MAP: Record<string, number> = {
  '1': 0,
  '2': 1,
  '3': 2,
  '4': 3,
  '5': 4,
  '6': 5,
  '7': 6,
  '8': 7,
  '9': 8,
  '0': 9,
  '-': 10,
  '=': 11,
};

const LAYER_KEY_MAP: Record<string, ChartLayerShortcutKey> = {
  d: 'major',
  n: 'annual',
  v: 'minor',
  m: 'monthly',
  p: 'flying',
};

/**
 * Pure event-listener factory shared by `useKeyboardShortcuts` and unit tests.
 * - Always honors `Ctrl/Cmd + K` (Command Palette) and `Escape` (close modals).
 * - Automatically suppresses all other shortcuts when user is typing in editable controls.
 */
export function createKeyboardShortcutListener(
  getHandlers: () => KeyboardShortcutHandlers,
  getActiveElement: () => EventTarget | null = () =>
    typeof document !== 'undefined' ? document.activeElement : null,
): (ev: KeyboardEvent) => void {
  return (ev: KeyboardEvent) => {
    const h = getHandlers();

    // 1. Ctrl+K / Cmd+K opens Command Palette from anywhere
    if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'k') {
      if (h.onOpenCommandPalette) {
        ev.preventDefault();
        h.onOpenCommandPalette();
      }
      return;
    }

    // 2. Escape closes active modals / overlays from anywhere
    if (ev.key === 'Escape') {
      if (h.onEscape) {
        h.onEscape();
      }
      return;
    }

    // 3. Ignore all remaining shortcuts while typing inside editable elements
    const activeEl = getActiveElement();
    if (isEditableEventTarget(ev.target) || isEditableEventTarget(activeEl)) {
      return;
    }

    // Never intercept browser Ctrl/Cmd combinations (Copy/Paste/Find/Reload)
    if (ev.ctrlKey || ev.metaKey) return;

    // 4. Alt + ArrowLeft / ArrowRight -> prev / next year
    if (ev.altKey && !ev.shiftKey) {
      if (ev.key === 'ArrowLeft' && h.onPrevYear) {
        ev.preventDefault();
        h.onPrevYear();
        return;
      }
      if (ev.key === 'ArrowRight' && h.onNextYear) {
        ev.preventDefault();
        h.onNextYear();
        return;
      }
      return;
    }

    if (ev.altKey) return;

    // 5. Shift + [ / ] (or `{` / `}`) -> prev / next lunar month
    if (ev.key === '{' || (ev.shiftKey && ev.code === 'BracketLeft')) {
      if (h.onPrevMonth) {
        ev.preventDefault();
        h.onPrevMonth();
      }
      return;
    }
    if (ev.key === '}' || (ev.shiftKey && ev.code === 'BracketRight')) {
      if (h.onNextMonth) {
        ev.preventDefault();
        h.onNextMonth();
      }
      return;
    }

    // 6. `[` and `]` -> prev / next year
    if (ev.key === '[') {
      if (h.onPrevYear) {
        ev.preventDefault();
        h.onPrevYear();
      }
      return;
    }
    if (ev.key === ']') {
      if (h.onNextYear) {
        ev.preventDefault();
        h.onNextYear();
      }
      return;
    }

    // 7. `?` -> Shortcuts help modal
    if (ev.key === '?') {
      if (h.onOpenShortcutsHelp) {
        ev.preventDefault();
        h.onOpenShortcutsHelp();
      }
      return;
    }

    // 8. `/` -> Focus Hỏi Đáp Lá Số input
    if (ev.key === '/') {
      if (h.onFocusChat) {
        ev.preventDefault();
        h.onFocusChat();
      }
      return;
    }

    // 9. Arrow keys -> Move palace focus around 4×4 ring
    if (!ev.shiftKey) {
      if (ev.key === 'ArrowLeft' && h.onMovePalace) {
        ev.preventDefault();
        h.onMovePalace('left');
        return;
      }
      if (ev.key === 'ArrowRight' && h.onMovePalace) {
        ev.preventDefault();
        h.onMovePalace('right');
        return;
      }
      if (ev.key === 'ArrowUp' && h.onMovePalace) {
        ev.preventDefault();
        h.onMovePalace('up');
        return;
      }
      if (ev.key === 'ArrowDown' && h.onMovePalace) {
        ev.preventDefault();
        h.onMovePalace('down');
        return;
      }
    }

    // 10. 1..9, 0, -, = -> Jump directly to 12 palaces
    if (!ev.shiftKey && Object.prototype.hasOwnProperty.call(NUMBER_PALACE_MAP, ev.key)) {
      if (h.onSelectPalaceIndex) {
        ev.preventDefault();
        h.onSelectPalaceIndex(NUMBER_PALACE_MAP[ev.key]);
      }
      return;
    }

    const lower = ev.key.toLowerCase();

    // 11. T -> Return to current Vietnam year & lunar month
    if (lower === 't' && h.onToday) {
      ev.preventDefault();
      h.onToday();
      return;
    }

    // 12. S -> Open / scroll to Score Panel
    if (lower === 's' && h.onOpenScorePanel) {
      ev.preventDefault();
      h.onOpenScorePanel();
      return;
    }

    // 13. D / N / V / M / P -> Toggle 5 chart display layers
    const layerKey = LAYER_KEY_MAP[lower];
    if (layerKey && h.onToggleLayer) {
      ev.preventDefault();
      h.onToggleLayer(layerKey);
    }
  };
}

/**
 * Global keyboard shortcuts hook for ZiWei workspace & quick navigation.
 */
export function useKeyboardShortcuts(
  handlers: KeyboardShortcutHandlers,
  enabled = true,
): void {
  const handlersRef = useRef(handlers);
  useEffect(() => {
    handlersRef.current = handlers;
  }, [handlers]);

  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return;
    const onKeyDown = createKeyboardShortcutListener(() => handlersRef.current);
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [enabled]);
}

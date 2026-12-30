import { describe, expect, it, vi } from 'vitest';
import {
  createKeyboardShortcutListener,
  isEditableEventTarget,
  type ChartLayerShortcutKey,
  type PalaceArrowDirection,
} from './useKeyboardShortcuts.js';

function makeMockElement(tagName: string, attrs: Record<string, string> = {}, isContentEditable = false): EventTarget {
  return {
    tagName,
    isContentEditable,
    getAttribute: (name: string) => attrs[name] ?? null,
  } as unknown as EventTarget;
}

function makeMockKeyEvent(opts: {
  key: string;
  code?: string;
  ctrlKey?: boolean;
  metaKey?: boolean;
  altKey?: boolean;
  shiftKey?: boolean;
  target?: EventTarget | null;
}): { event: KeyboardEvent; preventDefault: ReturnType<typeof vi.fn> } {
  const preventDefault = vi.fn();
  const event = {
    key: opts.key,
    code: opts.code ?? '',
    ctrlKey: Boolean(opts.ctrlKey),
    metaKey: Boolean(opts.metaKey),
    altKey: Boolean(opts.altKey),
    shiftKey: Boolean(opts.shiftKey),
    target: opts.target ?? makeMockElement('BODY'),
    preventDefault,
  } as unknown as KeyboardEvent;
  return { event, preventDefault };
}

describe('Phase 4 — Global Keyboard Shortcuts & Editable Input Guard', () => {
  it('correctly classifies editable vs non-editable targets', () => {
    expect(isEditableEventTarget(makeMockElement('INPUT'))).toBe(true);
    expect(isEditableEventTarget(makeMockElement('TEXTAREA'))).toBe(true);
    expect(isEditableEventTarget(makeMockElement('SELECT'))).toBe(true);
    expect(isEditableEventTarget(makeMockElement('DIV', {}, true))).toBe(true);
    expect(isEditableEventTarget(makeMockElement('DIV', { contenteditable: 'true' }))).toBe(true);
    expect(isEditableEventTarget(makeMockElement('DIV', { role: 'textbox' }))).toBe(true);

    expect(isEditableEventTarget(makeMockElement('DIV'))).toBe(false);
    expect(isEditableEventTarget(makeMockElement('BUTTON'))).toBe(false);
    expect(isEditableEventTarget(makeMockElement('BODY'))).toBe(false);
    expect(isEditableEventTarget(null)).toBe(false);
  });

  it('suppresses single-key shortcuts inside input/textarea while still honoring Ctrl/Cmd+K and Escape', () => {
    const handlers = {
      onOpenCommandPalette: vi.fn(),
      onEscape: vi.fn(),
      onPrevYear: vi.fn(),
      onNextYear: vi.fn(),
      onToday: vi.fn(),
      onOpenScorePanel: vi.fn(),
      onFocusChat: vi.fn(),
      onToggleLayer: vi.fn(),
      onOpenShortcutsHelp: vi.fn(),
    };

    const inputEl = makeMockElement('INPUT');
    const textareaEl = makeMockElement('TEXTAREA');
    const listener = createKeyboardShortcutListener(
      () => handlers,
      () => inputEl,
    );

    // Single-key shortcuts MUST NOT fire when focused in INPUT or TEXTAREA
    for (const k of ['[', ']', 't', 's', '/', '?', 'd', 'n', 'v', 'm', 'p', '1']) {
      listener(makeMockKeyEvent({ key: k, target: inputEl }).event);
      listener(makeMockKeyEvent({ key: k, target: textareaEl }).event);
    }

    expect(handlers.onPrevYear).not.toHaveBeenCalled();
    expect(handlers.onNextYear).not.toHaveBeenCalled();
    expect(handlers.onToday).not.toHaveBeenCalled();
    expect(handlers.onOpenScorePanel).not.toHaveBeenCalled();
    expect(handlers.onFocusChat).not.toHaveBeenCalled();
    expect(handlers.onToggleLayer).not.toHaveBeenCalled();
    expect(handlers.onOpenShortcutsHelp).not.toHaveBeenCalled();

    // Ctrl+K / Cmd+K and Escape MUST still fire even when inside an input!
    const ctrlK = makeMockKeyEvent({ key: 'k', ctrlKey: true, target: inputEl });
    listener(ctrlK.event);
    expect(handlers.onOpenCommandPalette).toHaveBeenCalledTimes(1);
    expect(ctrlK.preventDefault).toHaveBeenCalledTimes(1);

    const esc = makeMockKeyEvent({ key: 'Escape', target: textareaEl });
    listener(esc.event);
    expect(handlers.onEscape).toHaveBeenCalledTimes(1);
  });

  it('triggers all navigation, temporal, layer, score, and Q&A shortcuts outside editable fields', () => {
    const toggledLayers: ChartLayerShortcutKey[] = [];
    const arrowDirs: PalaceArrowDirection[] = [];
    const palaceIndices: number[] = [];

    const handlers = {
      onOpenCommandPalette: vi.fn(),
      onEscape: vi.fn(),
      onPrevYear: vi.fn(),
      onNextYear: vi.fn(),
      onPrevMonth: vi.fn(),
      onNextMonth: vi.fn(),
      onToday: vi.fn(),
      onMovePalace: vi.fn((d: PalaceArrowDirection) => arrowDirs.push(d)),
      onSelectPalaceIndex: vi.fn((idx: number) => palaceIndices.push(idx)),
      onToggleLayer: vi.fn((l: ChartLayerShortcutKey) => toggledLayers.push(l)),
      onOpenScorePanel: vi.fn(),
      onFocusChat: vi.fn(),
      onOpenShortcutsHelp: vi.fn(),
    };

    const bodyEl = makeMockElement('BODY');
    const listener = createKeyboardShortcutListener(
      () => handlers,
      () => bodyEl,
    );

    listener(makeMockKeyEvent({ key: '[', target: bodyEl }).event);
    listener(makeMockKeyEvent({ key: 'ArrowLeft', altKey: true, target: bodyEl }).event);
    listener(makeMockKeyEvent({ key: ']', target: bodyEl }).event);
    listener(makeMockKeyEvent({ key: 'ArrowRight', altKey: true, target: bodyEl }).event);
    listener(makeMockKeyEvent({ key: '{', shiftKey: true, code: 'BracketLeft', target: bodyEl }).event);
    listener(makeMockKeyEvent({ key: '}', shiftKey: true, code: 'BracketRight', target: bodyEl }).event);
    listener(makeMockKeyEvent({ key: 't', target: bodyEl }).event);
    listener(makeMockKeyEvent({ key: 'ArrowRight', target: bodyEl }).event);
    listener(makeMockKeyEvent({ key: 'ArrowUp', target: bodyEl }).event);
    listener(makeMockKeyEvent({ key: '1', target: bodyEl }).event);
    listener(makeMockKeyEvent({ key: '0', target: bodyEl }).event);
    listener(makeMockKeyEvent({ key: '=', target: bodyEl }).event);
    listener(makeMockKeyEvent({ key: 'd', target: bodyEl }).event);
    listener(makeMockKeyEvent({ key: 'n', target: bodyEl }).event);
    listener(makeMockKeyEvent({ key: 'v', target: bodyEl }).event);
    listener(makeMockKeyEvent({ key: 'm', target: bodyEl }).event);
    listener(makeMockKeyEvent({ key: 'p', target: bodyEl }).event);
    listener(makeMockKeyEvent({ key: 's', target: bodyEl }).event);
    listener(makeMockKeyEvent({ key: '/', target: bodyEl }).event);
    listener(makeMockKeyEvent({ key: '?', target: bodyEl }).event);

    expect(handlers.onPrevYear).toHaveBeenCalledTimes(2);
    expect(handlers.onNextYear).toHaveBeenCalledTimes(2);
    expect(handlers.onPrevMonth).toHaveBeenCalledTimes(1);
    expect(handlers.onNextMonth).toHaveBeenCalledTimes(1);
    expect(handlers.onToday).toHaveBeenCalledTimes(1);
    expect(arrowDirs).toEqual(['right', 'up']);
    expect(palaceIndices).toEqual([0, 9, 11]);
    expect(toggledLayers).toEqual(['major', 'annual', 'minor', 'monthly', 'flying']);
    expect(handlers.onOpenScorePanel).toHaveBeenCalledTimes(1);
    expect(handlers.onFocusChat).toHaveBeenCalledTimes(1);
    expect(handlers.onOpenShortcutsHelp).toHaveBeenCalledTimes(1);
  });
});

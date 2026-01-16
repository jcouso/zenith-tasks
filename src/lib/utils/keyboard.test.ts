// src/lib/utils/keyboard.test.ts

import { describe, it, expect, afterEach } from 'vitest';
import {
  isInputElement,
  isModifierKeyPressed,
  isModalOpen,
  shouldIgnoreKeyEvent,
  getKeyCombo,
  parseKeyCombo,
  matchesKeyCombo,
} from './keyboard';

// Helper to create a mock KeyboardEvent
function createKeyboardEvent(
  key: string,
  options: Partial<KeyboardEvent> & {
    target?: EventTarget;
    composedPath?: () => EventTarget[];
  } = {}
): KeyboardEvent {
  const event = {
    key,
    ctrlKey: false,
    metaKey: false,
    altKey: false,
    shiftKey: false,
    isComposing: false,
    target: document.body,
    composedPath: () => [options.target ?? document.body],
    ...options,
  } as unknown as KeyboardEvent;
  return event;
}

describe('keyboard utilities', () => {
  describe('isInputElement', () => {
    it('detects input elements', () => {
      const input = document.createElement('input');
      const event = createKeyboardEvent('j', { target: input, composedPath: () => [input] });
      expect(isInputElement(event)).toBe(true);
    });

    it('detects textarea elements', () => {
      const textarea = document.createElement('textarea');
      const event = createKeyboardEvent('j', { target: textarea, composedPath: () => [textarea] });
      expect(isInputElement(event)).toBe(true);
    });

    it('detects select elements', () => {
      const select = document.createElement('select');
      const event = createKeyboardEvent('j', { target: select, composedPath: () => [select] });
      expect(isInputElement(event)).toBe(true);
    });

    it('detects contenteditable elements', () => {
      const div = document.createElement('div');
      div.setAttribute('contenteditable', 'true');
      const event = createKeyboardEvent('j', { target: div, composedPath: () => [div] });
      expect(isInputElement(event)).toBe(true);
    });

    it('detects elements with role="textbox"', () => {
      const div = document.createElement('div');
      div.setAttribute('role', 'textbox');
      const event = createKeyboardEvent('j', { target: div, composedPath: () => [div] });
      expect(isInputElement(event)).toBe(true);
    });

    it('detects elements with role="combobox"', () => {
      const div = document.createElement('div');
      div.setAttribute('role', 'combobox');
      const event = createKeyboardEvent('j', { target: div, composedPath: () => [div] });
      expect(isInputElement(event)).toBe(true);
    });

    it('detects elements with role="searchbox"', () => {
      const div = document.createElement('div');
      div.setAttribute('role', 'searchbox');
      const event = createKeyboardEvent('j', { target: div, composedPath: () => [div] });
      expect(isInputElement(event)).toBe(true);
    });

    it('returns true during IME composition', () => {
      const div = document.createElement('div');
      const event = createKeyboardEvent('j', {
        target: div,
        composedPath: () => [div],
        isComposing: true,
      });
      expect(isInputElement(event)).toBe(true);
    });

    it('returns false for non-input elements', () => {
      const div = document.createElement('div');
      const event = createKeyboardEvent('j', { target: div, composedPath: () => [div] });
      expect(isInputElement(event)).toBe(false);
    });

    it('returns false for button elements', () => {
      const button = document.createElement('button');
      const event = createKeyboardEvent('j', { target: button, composedPath: () => [button] });
      expect(isInputElement(event)).toBe(false);
    });

    it('returns false for span elements', () => {
      const span = document.createElement('span');
      const event = createKeyboardEvent('j', { target: span, composedPath: () => [span] });
      expect(isInputElement(event)).toBe(false);
    });

    it('uses composedPath for shadow DOM support', () => {
      const input = document.createElement('input');
      const host = document.createElement('div');
      // Simulate shadow DOM where composedPath returns the actual input
      const event = createKeyboardEvent('j', {
        target: host,
        composedPath: () => [input, host],
      });
      expect(isInputElement(event)).toBe(true);
    });

    it('returns false when target is not an Element', () => {
      const event = {
        key: 'j',
        target: null,
        composedPath: () => [null],
        isComposing: false,
      } as unknown as KeyboardEvent;
      expect(isInputElement(event)).toBe(false);
    });
  });

  describe('isModifierKeyPressed', () => {
    it('returns true when ctrlKey is pressed', () => {
      const event = createKeyboardEvent('k', { ctrlKey: true });
      expect(isModifierKeyPressed(event)).toBe(true);
    });

    it('returns true when metaKey (Cmd) is pressed', () => {
      const event = createKeyboardEvent('k', { metaKey: true });
      expect(isModifierKeyPressed(event)).toBe(true);
    });

    it('returns true when both ctrlKey and metaKey are pressed', () => {
      const event = createKeyboardEvent('k', { ctrlKey: true, metaKey: true });
      expect(isModifierKeyPressed(event)).toBe(true);
    });

    it('returns false for no modifiers', () => {
      const event = createKeyboardEvent('k');
      expect(isModifierKeyPressed(event)).toBe(false);
    });

    it('returns false for shift only', () => {
      const event = createKeyboardEvent('K', { shiftKey: true });
      expect(isModifierKeyPressed(event)).toBe(false);
    });

    it('returns false for alt only', () => {
      const event = createKeyboardEvent('k', { altKey: true });
      expect(isModifierKeyPressed(event)).toBe(false);
    });
  });

  describe('isModalOpen', () => {
    afterEach(() => {
      // Clean up any added elements
      document.body.innerHTML = '';
    });

    it('returns true when aria-modal="true" element exists', () => {
      const modal = document.createElement('div');
      modal.setAttribute('aria-modal', 'true');
      document.body.appendChild(modal);
      expect(isModalOpen()).toBe(true);
    });

    it('returns true when dialog[open] exists', () => {
      const dialog = document.createElement('dialog');
      dialog.setAttribute('open', '');
      document.body.appendChild(dialog);
      expect(isModalOpen()).toBe(true);
    });

    it('returns false when no modal is open', () => {
      const div = document.createElement('div');
      document.body.appendChild(div);
      expect(isModalOpen()).toBe(false);
    });

    it('returns false for aria-modal="false"', () => {
      const modal = document.createElement('div');
      modal.setAttribute('aria-modal', 'false');
      document.body.appendChild(modal);
      expect(isModalOpen()).toBe(false);
    });

    it('returns false for dialog without open attribute', () => {
      const dialog = document.createElement('dialog');
      document.body.appendChild(dialog);
      expect(isModalOpen()).toBe(false);
    });
  });

  describe('shouldIgnoreKeyEvent', () => {
    afterEach(() => {
      document.body.innerHTML = '';
    });

    it('returns true when focused on input', () => {
      const input = document.createElement('input');
      const event = createKeyboardEvent('j', { target: input, composedPath: () => [input] });
      expect(shouldIgnoreKeyEvent(event, null)).toBe(true);
    });

    it('returns true when activeOverlay is modal', () => {
      const div = document.createElement('div');
      const event = createKeyboardEvent('j', { target: div, composedPath: () => [div] });
      expect(shouldIgnoreKeyEvent(event, 'modal')).toBe(true);
    });

    it('returns true when aria-modal exists in DOM', () => {
      const modal = document.createElement('div');
      modal.setAttribute('aria-modal', 'true');
      document.body.appendChild(modal);

      const div = document.createElement('div');
      const event = createKeyboardEvent('j', { target: div, composedPath: () => [div] });
      expect(shouldIgnoreKeyEvent(event, null)).toBe(true);
    });

    it('returns false for non-input focus with no overlay', () => {
      const div = document.createElement('div');
      const event = createKeyboardEvent('j', { target: div, composedPath: () => [div] });
      expect(shouldIgnoreKeyEvent(event, null)).toBe(false);
    });

    it('returns false when activeOverlay is palette (palette handles its own keys)', () => {
      const div = document.createElement('div');
      const event = createKeyboardEvent('j', { target: div, composedPath: () => [div] });
      expect(shouldIgnoreKeyEvent(event, 'palette')).toBe(false);
    });

    it('returns false when activeOverlay is detail', () => {
      const div = document.createElement('div');
      const event = createKeyboardEvent('j', { target: div, composedPath: () => [div] });
      expect(shouldIgnoreKeyEvent(event, 'detail')).toBe(false);
    });
  });

  describe('getKeyCombo', () => {
    it('returns plain key for no modifiers', () => {
      const event = createKeyboardEvent('j');
      expect(getKeyCombo(event)).toBe('j');
    });

    it('returns uppercase key normalized to lowercase', () => {
      const event = createKeyboardEvent('J');
      expect(getKeyCombo(event)).toBe('j');
    });

    it('returns Ctrl+key for Ctrl modifier', () => {
      const event = createKeyboardEvent('k', { ctrlKey: true });
      expect(getKeyCombo(event)).toBe('Ctrl+k');
    });

    it('returns Meta+key for Meta modifier', () => {
      const event = createKeyboardEvent('k', { metaKey: true });
      expect(getKeyCombo(event)).toBe('Meta+k');
    });

    it('returns Alt+key for Alt modifier', () => {
      const event = createKeyboardEvent('k', { altKey: true });
      expect(getKeyCombo(event)).toBe('Alt+k');
    });

    it('returns Shift+key for Shift modifier with regular keys', () => {
      // Using a regular key with Shift should include Shift in the combo
      const event = createKeyboardEvent('Enter', { shiftKey: true });
      expect(getKeyCombo(event)).toBe('Shift+Enter');
    });

    it('does not include Shift for inherently shifted keys like ?', () => {
      // '?' is typed with Shift+/ but we want to match on '?' not 'Shift+?'
      const event = createKeyboardEvent('?', { shiftKey: true });
      expect(getKeyCombo(event)).toBe('?');
    });

    it('returns combined modifiers in order Ctrl+Meta+Alt+Shift', () => {
      const event = createKeyboardEvent('k', {
        ctrlKey: true,
        metaKey: true,
        altKey: true,
        shiftKey: true,
      });
      expect(getKeyCombo(event)).toBe('Ctrl+Meta+Alt+Shift+k');
    });

    it('preserves special keys like Enter', () => {
      const event = createKeyboardEvent('Enter');
      expect(getKeyCombo(event)).toBe('Enter');
    });

    it('preserves special keys like Escape', () => {
      const event = createKeyboardEvent('Escape');
      expect(getKeyCombo(event)).toBe('Escape');
    });

    it('preserves special keys like ArrowDown', () => {
      const event = createKeyboardEvent('ArrowDown');
      expect(getKeyCombo(event)).toBe('ArrowDown');
    });

    it('handles Ctrl+Enter correctly', () => {
      const event = createKeyboardEvent('Enter', { ctrlKey: true });
      expect(getKeyCombo(event)).toBe('Ctrl+Enter');
    });

    it('handles Shift+Enter correctly', () => {
      const event = createKeyboardEvent('Enter', { shiftKey: true });
      expect(getKeyCombo(event)).toBe('Shift+Enter');
    });
  });

  describe('parseKeyCombo', () => {
    it('parses plain key', () => {
      expect(parseKeyCombo('j')).toEqual({ modifiers: [], key: 'j' });
    });

    it('parses Ctrl+key', () => {
      expect(parseKeyCombo('Ctrl+k')).toEqual({ modifiers: ['Ctrl'], key: 'k' });
    });

    it('parses Meta+key', () => {
      expect(parseKeyCombo('Meta+k')).toEqual({ modifiers: ['Meta'], key: 'k' });
    });

    it('parses multiple modifiers', () => {
      expect(parseKeyCombo('Ctrl+Shift+Enter')).toEqual({
        modifiers: ['Ctrl', 'Shift'],
        key: 'Enter',
      });
    });

    it('parses all four modifiers', () => {
      expect(parseKeyCombo('Ctrl+Meta+Alt+Shift+k')).toEqual({
        modifiers: ['Ctrl', 'Meta', 'Alt', 'Shift'],
        key: 'k',
      });
    });

    it('handles empty string', () => {
      expect(parseKeyCombo('')).toEqual({ modifiers: [], key: '' });
    });
  });

  describe('matchesKeyCombo', () => {
    it('matches exact key combo', () => {
      const event = createKeyboardEvent('j');
      expect(matchesKeyCombo('j', event)).toBe(true);
    });

    it('does not match different key', () => {
      const event = createKeyboardEvent('k');
      expect(matchesKeyCombo('j', event)).toBe(false);
    });

    it('matches Ctrl+key combo', () => {
      const event = createKeyboardEvent('k', { ctrlKey: true });
      expect(matchesKeyCombo('Ctrl+k', event)).toBe(true);
    });

    it('does not match when Ctrl is expected but not pressed', () => {
      const event = createKeyboardEvent('k');
      expect(matchesKeyCombo('Ctrl+k', event)).toBe(false);
    });

    it('matches CmdOrCtrl pattern with Ctrl', () => {
      const event = createKeyboardEvent('k', { ctrlKey: true });
      expect(matchesKeyCombo('CmdOrCtrl+k', event)).toBe(true);
    });

    it('matches CmdOrCtrl pattern with Meta', () => {
      const event = createKeyboardEvent('k', { metaKey: true });
      expect(matchesKeyCombo('CmdOrCtrl+k', event)).toBe(true);
    });

    it('does not match CmdOrCtrl pattern without either modifier', () => {
      const event = createKeyboardEvent('k');
      expect(matchesKeyCombo('CmdOrCtrl+k', event)).toBe(false);
    });

    it('matches special keys like Enter', () => {
      const event = createKeyboardEvent('Enter');
      expect(matchesKeyCombo('Enter', event)).toBe(true);
    });

    it('matches Escape key', () => {
      const event = createKeyboardEvent('Escape');
      expect(matchesKeyCombo('Escape', event)).toBe(true);
    });
  });
});

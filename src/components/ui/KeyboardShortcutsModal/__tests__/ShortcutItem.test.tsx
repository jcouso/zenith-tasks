// src/components/ui/KeyboardShortcutsModal/__tests__/ShortcutItem.test.tsx

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ShortcutItem } from '../ShortcutItem';
import type { ShortcutDefinition } from '@/lib/keyboard';

// Mock navigator for Mac platform
const mockMacNavigator = {
  userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
};

// Mock navigator for Windows platform
const mockWindowsNavigator = {
  userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
};

describe('ShortcutItem', () => {
  beforeEach(() => {
    vi.stubGlobal('navigator', mockMacNavigator);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe('renders key combinations correctly', () => {
    it('renders a single key', () => {
      const shortcut: ShortcutDefinition = {
        id: 'test-single',
        combos: [{ keys: ['j'] }],
        description: 'Move down',
        category: 'navigation',
      };

      render(<ShortcutItem shortcut={shortcut} />);

      expect(screen.getByText('Move down')).toBeInTheDocument();
      expect(screen.getByText('J')).toBeInTheDocument();
    });

    it('renders modifier combinations (chords)', () => {
      const shortcut: ShortcutDefinition = {
        id: 'test-chord',
        combos: [{ keys: ['Cmd', 'K'] }],
        description: 'Open command palette',
        category: 'search-commands',
      };

      render(<ShortcutItem shortcut={shortcut} />);

      expect(screen.getByText('Open command palette')).toBeInTheDocument();
      // On Mac, Cmd shows as the symbol
      expect(screen.getByText('\u2318')).toBeInTheDocument();
      expect(screen.getByText('K')).toBeInTheDocument();
      // Should have + between modifier and key
      expect(screen.getByText('+')).toBeInTheDocument();
    });

    it('renders multiple key alternatives', () => {
      const shortcut: ShortcutDefinition = {
        id: 'test-alternatives',
        combos: [{ keys: ['Delete'] }, { keys: ['Backspace'] }],
        description: 'Delete selected task',
        category: 'actions',
      };

      render(<ShortcutItem shortcut={shortcut} />);

      expect(screen.getByText('Delete selected task')).toBeInTheDocument();
      // On Mac, Delete shows as the delete forward symbol
      expect(screen.getByText('\u2326')).toBeInTheDocument();
      // On Mac, Backspace shows as the delete backward symbol
      expect(screen.getByText('\u232B')).toBeInTheDocument();
      // Should have / between alternatives
      expect(screen.getByText('/')).toBeInTheDocument();
    });

    it('renders range shortcuts correctly', () => {
      const shortcut: ShortcutDefinition = {
        id: 'test-range',
        combos: [{ keys: ['1'] }, { keys: ['2'] }, { keys: ['3'] }, { keys: ['4'] }],
        description: 'Set priority P1-P4',
        category: 'actions',
        range: '1-4',
      };

      render(<ShortcutItem shortcut={shortcut} />);

      expect(screen.getByText('Set priority P1-P4')).toBeInTheDocument();
      expect(screen.getByText('1')).toBeInTheDocument();
      expect(screen.getByText('4')).toBeInTheDocument();
      // Should have - between range values
      expect(screen.getByText('-')).toBeInTheDocument();
      // Should NOT show all 4 keys individually
      expect(screen.queryAllByText('2')).toHaveLength(0);
      expect(screen.queryAllByText('3')).toHaveLength(0);
    });
  });

  describe('handles special key display', () => {
    it('displays Enter key with readable label', () => {
      const shortcut: ShortcutDefinition = {
        id: 'test-enter',
        combos: [{ keys: ['Enter'] }],
        description: 'Confirm action',
        category: 'navigation',
      };

      render(<ShortcutItem shortcut={shortcut} />);

      // On Mac, Enter shows as return symbol
      expect(screen.getByText('\u21A9')).toBeInTheDocument();
    });

    it('displays Escape key with readable label', () => {
      const shortcut: ShortcutDefinition = {
        id: 'test-escape',
        combos: [{ keys: ['Escape'] }],
        description: 'Cancel',
        category: 'navigation',
      };

      render(<ShortcutItem shortcut={shortcut} />);

      expect(screen.getByText('Esc')).toBeInTheDocument();
    });

    it('displays arrow keys with symbols', () => {
      const shortcut: ShortcutDefinition = {
        id: 'test-arrows',
        combos: [{ keys: ['ArrowUp'] }, { keys: ['ArrowDown'] }],
        description: 'Navigate',
        category: 'navigation',
      };

      render(<ShortcutItem shortcut={shortcut} />);

      expect(screen.getByText('\u2191')).toBeInTheDocument(); // Up arrow
      expect(screen.getByText('\u2193')).toBeInTheDocument(); // Down arrow
    });

    it('displays Tab key correctly', () => {
      const shortcut: ShortcutDefinition = {
        id: 'test-tab',
        combos: [{ keys: ['Tab'] }],
        description: 'Next field',
        category: 'navigation',
      };

      render(<ShortcutItem shortcut={shortcut} />);

      // On Mac, Tab shows as tab symbol
      expect(screen.getByText('\u21E5')).toBeInTheDocument();
    });
  });

  describe('platform-specific display', () => {
    it('shows Cmd symbol on Mac', () => {
      vi.stubGlobal('navigator', mockMacNavigator);

      const shortcut: ShortcutDefinition = {
        id: 'test-cmd',
        combos: [{ keys: ['Cmd', 'K'] }],
        description: 'Command',
        category: 'search-commands',
      };

      render(<ShortcutItem shortcut={shortcut} />);

      expect(screen.getByText('\u2318')).toBeInTheDocument();
    });

    it('shows Ctrl on Windows/Linux', () => {
      vi.stubGlobal('navigator', mockWindowsNavigator);

      const shortcut: ShortcutDefinition = {
        id: 'test-ctrl',
        combos: [{ keys: ['Ctrl', 'K'] }],
        description: 'Command',
        category: 'search-commands',
      };

      render(<ShortcutItem shortcut={shortcut} />);

      expect(screen.getByText('Ctrl')).toBeInTheDocument();
    });

    it('filters platform-specific Cmd/Ctrl combos on Mac', () => {
      vi.stubGlobal('navigator', mockMacNavigator);

      const shortcut: ShortcutDefinition = {
        id: 'test-both',
        combos: [
          { keys: ['Cmd', 'K'], displayKeys: ['Cmd', 'K'] },
          { keys: ['Ctrl', 'K'], displayKeys: ['Ctrl', 'K'] },
        ],
        description: 'Command palette',
        category: 'search-commands',
      };

      render(<ShortcutItem shortcut={shortcut} />);

      // On Mac, should show Cmd, not Ctrl
      expect(screen.getByText('\u2318')).toBeInTheDocument();
      expect(screen.queryByText('Ctrl')).not.toBeInTheDocument();
    });

    it('filters platform-specific Cmd/Ctrl combos on Windows', () => {
      vi.stubGlobal('navigator', mockWindowsNavigator);

      const shortcut: ShortcutDefinition = {
        id: 'test-both',
        combos: [
          { keys: ['Cmd', 'K'], displayKeys: ['Cmd', 'K'] },
          { keys: ['Ctrl', 'K'], displayKeys: ['Ctrl', 'K'] },
        ],
        description: 'Command palette',
        category: 'search-commands',
      };

      render(<ShortcutItem shortcut={shortcut} />);

      // On Windows, should show Ctrl, not Cmd symbol
      expect(screen.getByText('Ctrl')).toBeInTheDocument();
      expect(screen.queryByText('\u2318')).not.toBeInTheDocument();
    });
  });

  describe('styling and accessibility', () => {
    it('renders kbd elements for keys', () => {
      const shortcut: ShortcutDefinition = {
        id: 'test-kbd',
        combos: [{ keys: ['j'] }],
        description: 'Test',
        category: 'navigation',
      };

      const { container } = render(<ShortcutItem shortcut={shortcut} />);

      const kbdElements = container.querySelectorAll('kbd');
      expect(kbdElements.length).toBeGreaterThan(0);
    });

    it('truncates long descriptions', () => {
      const shortcut: ShortcutDefinition = {
        id: 'test-long',
        combos: [{ keys: ['j'] }],
        description: 'This is a very long description that might need to be truncated in the UI',
        category: 'navigation',
      };

      const { container } = render(<ShortcutItem shortcut={shortcut} />);

      // Check for truncate class
      const descriptionElement = container.querySelector('.truncate');
      expect(descriptionElement).toBeInTheDocument();
    });
  });
});

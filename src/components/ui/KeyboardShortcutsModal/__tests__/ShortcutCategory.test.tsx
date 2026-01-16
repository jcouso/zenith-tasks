// src/components/ui/KeyboardShortcutsModal/__tests__/ShortcutCategory.test.tsx

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ShortcutCategory } from '../ShortcutCategory';
import type { ShortcutDefinition } from '@/lib/keyboard';

// Mock navigator for platform detection
const mockMacNavigator = {
  userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
};

describe('ShortcutCategory', () => {
  beforeEach(() => {
    vi.stubGlobal('navigator', mockMacNavigator);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('renders category header with correct label', () => {
    const shortcuts: ShortcutDefinition[] = [
      {
        id: 'test-1',
        combos: [{ keys: ['j'] }],
        description: 'Move down',
        category: 'navigation',
      },
    ];

    render(<ShortcutCategory category="navigation" shortcuts={shortcuts} />);

    expect(screen.getByText('Navigation')).toBeInTheDocument();
  });

  it('renders all shortcuts in the category', () => {
    const shortcuts: ShortcutDefinition[] = [
      {
        id: 'test-1',
        combos: [{ keys: ['j'] }],
        description: 'Move down',
        category: 'navigation',
      },
      {
        id: 'test-2',
        combos: [{ keys: ['k'] }],
        description: 'Move up',
        category: 'navigation',
      },
    ];

    render(<ShortcutCategory category="navigation" shortcuts={shortcuts} />);

    expect(screen.getByText('Move down')).toBeInTheDocument();
    expect(screen.getByText('Move up')).toBeInTheDocument();
  });

  it('returns null when no shortcuts are provided', () => {
    const { container } = render(<ShortcutCategory category="navigation" shortcuts={[]} />);

    expect(container.firstChild).toBeNull();
  });

  it('renders correct label for actions category', () => {
    const shortcuts: ShortcutDefinition[] = [
      {
        id: 'test-1',
        combos: [{ keys: ['d'] }],
        description: 'Toggle done',
        category: 'actions',
      },
    ];

    render(<ShortcutCategory category="actions" shortcuts={shortcuts} />);

    expect(screen.getByText('Actions')).toBeInTheDocument();
  });

  it('renders correct label for views category', () => {
    const shortcuts: ShortcutDefinition[] = [
      {
        id: 'test-1',
        combos: [{ keys: ['t'] }],
        description: 'Move to Today',
        category: 'views',
      },
    ];

    render(<ShortcutCategory category="views" shortcuts={shortcuts} />);

    expect(screen.getByText('Views')).toBeInTheDocument();
  });

  it('renders correct label for search-commands category', () => {
    const shortcuts: ShortcutDefinition[] = [
      {
        id: 'test-1',
        combos: [{ keys: ['/'] }],
        description: 'Focus search',
        category: 'search-commands',
      },
    ];

    render(<ShortcutCategory category="search-commands" shortcuts={shortcuts} />);

    expect(screen.getByText('Search & Commands')).toBeInTheDocument();
  });

  it('applies custom className', () => {
    const shortcuts: ShortcutDefinition[] = [
      {
        id: 'test-1',
        combos: [{ keys: ['j'] }],
        description: 'Move down',
        category: 'navigation',
      },
    ];

    const { container } = render(
      <ShortcutCategory category="navigation" shortcuts={shortcuts} className="custom-class" />
    );

    expect(container.firstChild).toHaveClass('custom-class');
  });

  it('renders shortcuts in order', () => {
    const shortcuts: ShortcutDefinition[] = [
      {
        id: 'test-1',
        combos: [{ keys: ['j'] }],
        description: 'First shortcut',
        category: 'navigation',
      },
      {
        id: 'test-2',
        combos: [{ keys: ['k'] }],
        description: 'Second shortcut',
        category: 'navigation',
      },
      {
        id: 'test-3',
        combos: [{ keys: ['Enter'] }],
        description: 'Third shortcut',
        category: 'navigation',
      },
    ];

    render(<ShortcutCategory category="navigation" shortcuts={shortcuts} />);

    const descriptions = screen.getAllByText(/shortcut/i);
    expect(descriptions[0]).toHaveTextContent('First shortcut');
    expect(descriptions[1]).toHaveTextContent('Second shortcut');
    expect(descriptions[2]).toHaveTextContent('Third shortcut');
  });
});

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, cleanup, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Edit, Trash2, Copy, Settings } from 'lucide-react';
import { Dropdown } from './Dropdown';

// Helper to find dropdown menu in portal
function getDropdownMenu() {
  return document.querySelector('[role="menu"]');
}

// Helper to find floating portal
function getFloatingPortal() {
  return document.querySelector('[data-floating-portal]');
}

// Cleanup portaled content
function cleanupPortals() {
  document.querySelectorAll('[data-floating-portal]').forEach((el) => {
    try {
      el.remove();
    } catch {
      // Ignore errors during cleanup
    }
  });
}

// Mock viewport dimensions
function mockViewport(width: number, height: number) {
  Object.defineProperty(window, 'innerWidth', { value: width, configurable: true });
  Object.defineProperty(window, 'innerHeight', { value: height, configurable: true });
}

describe('Dropdown', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    mockViewport(1024, 768);
    cleanupPortals();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    cleanup();
    cleanupPortals();
  });

  describe('rendering', () => {
    it('renders trigger but not menu initially', () => {
      render(
        <Dropdown>
          <Dropdown.Trigger>Open Menu</Dropdown.Trigger>
          <Dropdown.Menu>
            <Dropdown.Item>Item 1</Dropdown.Item>
          </Dropdown.Menu>
        </Dropdown>
      );

      expect(screen.getByRole('button', { name: 'Open Menu' })).toBeInTheDocument();
      expect(getDropdownMenu()).not.toBeInTheDocument();
    });
  });

  describe('open/close behavior', () => {
    it('opens on trigger click', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      render(
        <Dropdown>
          <Dropdown.Trigger>Open Menu</Dropdown.Trigger>
          <Dropdown.Menu>
            <Dropdown.Item>Item 1</Dropdown.Item>
          </Dropdown.Menu>
        </Dropdown>
      );

      await user.click(screen.getByRole('button', { name: 'Open Menu' }));

      act(() => {
        vi.advanceTimersByTime(16);
      });

      await waitFor(() => {
        expect(getDropdownMenu()).toBeInTheDocument();
        expect(screen.getByRole('menuitem', { name: 'Item 1' })).toBeInTheDocument();
      });
    });

    it('closes on second trigger click', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      render(
        <Dropdown>
          <Dropdown.Trigger>Open Menu</Dropdown.Trigger>
          <Dropdown.Menu>
            <Dropdown.Item>Item 1</Dropdown.Item>
          </Dropdown.Menu>
        </Dropdown>
      );

      const trigger = screen.getByRole('button', { name: 'Open Menu' });

      // Open
      await user.click(trigger);
      act(() => {
        vi.advanceTimersByTime(16);
      });
      expect(getDropdownMenu()).toBeInTheDocument();

      // Close
      await user.click(trigger);
      await waitFor(() => {
        expect(getDropdownMenu()).not.toBeInTheDocument();
      });
    });

    it('closes on outside click', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      render(
        <div>
          <button>Outside button</button>
          <Dropdown>
            <Dropdown.Trigger>Open Menu</Dropdown.Trigger>
            <Dropdown.Menu>
              <Dropdown.Item>Item 1</Dropdown.Item>
            </Dropdown.Menu>
          </Dropdown>
        </div>
      );

      // Open dropdown
      await user.click(screen.getByRole('button', { name: 'Open Menu' }));
      act(() => {
        vi.advanceTimersByTime(16);
      });
      expect(getDropdownMenu()).toBeInTheDocument();

      // Click outside
      await user.click(screen.getByRole('button', { name: 'Outside button' }));

      await waitFor(() => {
        expect(getDropdownMenu()).not.toBeInTheDocument();
      });
    });

    it('closes on Escape key', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      render(
        <Dropdown>
          <Dropdown.Trigger>Open Menu</Dropdown.Trigger>
          <Dropdown.Menu>
            <Dropdown.Item>Item 1</Dropdown.Item>
          </Dropdown.Menu>
        </Dropdown>
      );

      // Open dropdown
      await user.click(screen.getByRole('button', { name: 'Open Menu' }));
      act(() => {
        vi.advanceTimersByTime(16);
      });
      expect(getDropdownMenu()).toBeInTheDocument();

      // Press Escape
      await user.keyboard('{Escape}');

      await waitFor(() => {
        expect(getDropdownMenu()).not.toBeInTheDocument();
      });
    });

    it('returns focus to trigger on close', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      render(
        <Dropdown>
          <Dropdown.Trigger>Open Menu</Dropdown.Trigger>
          <Dropdown.Menu>
            <Dropdown.Item>Item 1</Dropdown.Item>
          </Dropdown.Menu>
        </Dropdown>
      );

      const trigger = screen.getByRole('button', { name: 'Open Menu' });

      // Open dropdown
      await user.click(trigger);
      act(() => {
        vi.advanceTimersByTime(16);
      });

      // Press Escape
      await user.keyboard('{Escape}');

      await waitFor(() => {
        expect(document.activeElement).toBe(trigger);
      });
    });

    it('calls onOpenChange callback', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      const onOpenChange = vi.fn();

      render(
        <Dropdown onOpenChange={onOpenChange}>
          <Dropdown.Trigger>Open Menu</Dropdown.Trigger>
          <Dropdown.Menu>
            <Dropdown.Item>Item 1</Dropdown.Item>
          </Dropdown.Menu>
        </Dropdown>
      );

      await user.click(screen.getByRole('button', { name: 'Open Menu' }));
      expect(onOpenChange).toHaveBeenCalledWith(true);

      await user.keyboard('{Escape}');
      expect(onOpenChange).toHaveBeenCalledWith(false);
    });
  });

  describe('item selection', () => {
    it('calls onSelect when item is clicked', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      const onSelect = vi.fn();

      render(
        <Dropdown>
          <Dropdown.Trigger>Open Menu</Dropdown.Trigger>
          <Dropdown.Menu>
            <Dropdown.Item onSelect={onSelect}>Click me</Dropdown.Item>
          </Dropdown.Menu>
        </Dropdown>
      );

      await user.click(screen.getByRole('button', { name: 'Open Menu' }));
      act(() => {
        vi.advanceTimersByTime(16);
      });

      await user.click(screen.getByRole('menuitem', { name: 'Click me' }));

      expect(onSelect).toHaveBeenCalledTimes(1);
    });

    it('closes dropdown after item selection', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      render(
        <Dropdown>
          <Dropdown.Trigger>Open Menu</Dropdown.Trigger>
          <Dropdown.Menu>
            <Dropdown.Item onSelect={vi.fn()}>Select me</Dropdown.Item>
          </Dropdown.Menu>
        </Dropdown>
      );

      await user.click(screen.getByRole('button', { name: 'Open Menu' }));
      act(() => {
        vi.advanceTimersByTime(16);
      });

      await user.click(screen.getByRole('menuitem', { name: 'Select me' }));

      await waitFor(() => {
        expect(getDropdownMenu()).not.toBeInTheDocument();
      });
    });
  });

  describe('disabled items', () => {
    it('does not call onSelect for disabled items', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      const onSelect = vi.fn();

      render(
        <Dropdown>
          <Dropdown.Trigger>Open Menu</Dropdown.Trigger>
          <Dropdown.Menu>
            <Dropdown.Item onSelect={onSelect} disabled>
              Disabled item
            </Dropdown.Item>
          </Dropdown.Menu>
        </Dropdown>
      );

      await user.click(screen.getByRole('button', { name: 'Open Menu' }));
      act(() => {
        vi.advanceTimersByTime(16);
      });

      // Try to click disabled item
      const item = screen.getByRole('menuitem', { name: 'Disabled item' });
      await user.click(item);

      expect(onSelect).not.toHaveBeenCalled();
    });

    it('applies disabled styling', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      render(
        <Dropdown>
          <Dropdown.Trigger>Open Menu</Dropdown.Trigger>
          <Dropdown.Menu>
            <Dropdown.Item disabled>Disabled item</Dropdown.Item>
          </Dropdown.Menu>
        </Dropdown>
      );

      await user.click(screen.getByRole('button', { name: 'Open Menu' }));
      act(() => {
        vi.advanceTimersByTime(16);
      });

      const item = screen.getByRole('menuitem', { name: 'Disabled item' });
      expect(item).toHaveAttribute('aria-disabled', 'true');
      expect(item).toBeDisabled();
      expect(item).toHaveClass('cursor-not-allowed');
    });
  });

  describe('keyboard navigation', () => {
    it('Arrow Down moves focus to next item', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      render(
        <Dropdown>
          <Dropdown.Trigger>Open Menu</Dropdown.Trigger>
          <Dropdown.Menu>
            <Dropdown.Item>Item 1</Dropdown.Item>
            <Dropdown.Item>Item 2</Dropdown.Item>
            <Dropdown.Item>Item 3</Dropdown.Item>
          </Dropdown.Menu>
        </Dropdown>
      );

      await user.click(screen.getByRole('button', { name: 'Open Menu' }));
      act(() => {
        vi.advanceTimersByTime(50);
      });

      // First item should be focused
      await waitFor(() => {
        expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: 'Item 1' }));
      });

      // Press Arrow Down
      await user.keyboard('{ArrowDown}');

      await waitFor(() => {
        expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: 'Item 2' }));
      });
    });

    it('Arrow Up moves focus to previous item', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      render(
        <Dropdown>
          <Dropdown.Trigger>Open Menu</Dropdown.Trigger>
          <Dropdown.Menu>
            <Dropdown.Item>Item 1</Dropdown.Item>
            <Dropdown.Item>Item 2</Dropdown.Item>
            <Dropdown.Item>Item 3</Dropdown.Item>
          </Dropdown.Menu>
        </Dropdown>
      );

      await user.click(screen.getByRole('button', { name: 'Open Menu' }));
      act(() => {
        vi.advanceTimersByTime(50);
      });

      // Navigate to Item 2
      await user.keyboard('{ArrowDown}');

      await waitFor(() => {
        expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: 'Item 2' }));
      });

      // Press Arrow Up
      await user.keyboard('{ArrowUp}');

      await waitFor(() => {
        expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: 'Item 1' }));
      });
    });

    it('Home moves focus to first item', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      render(
        <Dropdown>
          <Dropdown.Trigger>Open Menu</Dropdown.Trigger>
          <Dropdown.Menu>
            <Dropdown.Item>Item 1</Dropdown.Item>
            <Dropdown.Item>Item 2</Dropdown.Item>
            <Dropdown.Item>Item 3</Dropdown.Item>
          </Dropdown.Menu>
        </Dropdown>
      );

      await user.click(screen.getByRole('button', { name: 'Open Menu' }));
      act(() => {
        vi.advanceTimersByTime(50);
      });

      // Navigate to last item
      await user.keyboard('{End}');

      await waitFor(() => {
        expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: 'Item 3' }));
      });

      // Press Home
      await user.keyboard('{Home}');

      await waitFor(() => {
        expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: 'Item 1' }));
      });
    });

    it('End moves focus to last item', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      render(
        <Dropdown>
          <Dropdown.Trigger>Open Menu</Dropdown.Trigger>
          <Dropdown.Menu>
            <Dropdown.Item>Item 1</Dropdown.Item>
            <Dropdown.Item>Item 2</Dropdown.Item>
            <Dropdown.Item>Item 3</Dropdown.Item>
          </Dropdown.Menu>
        </Dropdown>
      );

      await user.click(screen.getByRole('button', { name: 'Open Menu' }));
      act(() => {
        vi.advanceTimersByTime(50);
      });

      await user.keyboard('{End}');

      await waitFor(() => {
        expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: 'Item 3' }));
      });
    });

    it('Enter activates focused item', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      const onSelect = vi.fn();

      render(
        <Dropdown>
          <Dropdown.Trigger>Open Menu</Dropdown.Trigger>
          <Dropdown.Menu>
            <Dropdown.Item onSelect={onSelect}>Item 1</Dropdown.Item>
          </Dropdown.Menu>
        </Dropdown>
      );

      await user.click(screen.getByRole('button', { name: 'Open Menu' }));
      act(() => {
        vi.advanceTimersByTime(50);
      });

      await user.keyboard('{Enter}');

      expect(onSelect).toHaveBeenCalledTimes(1);
    });

    it('Space activates focused item', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      const onSelect = vi.fn();

      render(
        <Dropdown>
          <Dropdown.Trigger>Open Menu</Dropdown.Trigger>
          <Dropdown.Menu>
            <Dropdown.Item onSelect={onSelect}>Item 1</Dropdown.Item>
          </Dropdown.Menu>
        </Dropdown>
      );

      await user.click(screen.getByRole('button', { name: 'Open Menu' }));
      act(() => {
        vi.advanceTimersByTime(50);
      });

      await user.keyboard('{ }');

      expect(onSelect).toHaveBeenCalledTimes(1);
    });

    it('Tab closes dropdown and moves focus out', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      render(
        <Dropdown>
          <Dropdown.Trigger>Open Menu</Dropdown.Trigger>
          <Dropdown.Menu>
            <Dropdown.Item>Item 1</Dropdown.Item>
          </Dropdown.Menu>
        </Dropdown>
      );

      await user.click(screen.getByRole('button', { name: 'Open Menu' }));
      act(() => {
        vi.advanceTimersByTime(50);
      });

      expect(getDropdownMenu()).toBeInTheDocument();

      await user.keyboard('{Tab}');

      await waitFor(() => {
        expect(getDropdownMenu()).not.toBeInTheDocument();
      });
    });

    it('wraps focus at boundaries', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      render(
        <Dropdown>
          <Dropdown.Trigger>Open Menu</Dropdown.Trigger>
          <Dropdown.Menu>
            <Dropdown.Item>Item 1</Dropdown.Item>
            <Dropdown.Item>Item 2</Dropdown.Item>
          </Dropdown.Menu>
        </Dropdown>
      );

      await user.click(screen.getByRole('button', { name: 'Open Menu' }));
      act(() => {
        vi.advanceTimersByTime(50);
      });

      // At first item, press Up to wrap to last
      await user.keyboard('{ArrowUp}');

      await waitFor(() => {
        expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: 'Item 2' }));
      });

      // At last item, press Down to wrap to first
      await user.keyboard('{ArrowDown}');

      await waitFor(() => {
        expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: 'Item 1' }));
      });
    });
  });

  describe('type-ahead', () => {
    it('focuses matching item when typing', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      render(
        <Dropdown>
          <Dropdown.Trigger>Open Menu</Dropdown.Trigger>
          <Dropdown.Menu>
            <Dropdown.Item>Apple</Dropdown.Item>
            <Dropdown.Item>Banana</Dropdown.Item>
            <Dropdown.Item>Cherry</Dropdown.Item>
          </Dropdown.Menu>
        </Dropdown>
      );

      await user.click(screen.getByRole('button', { name: 'Open Menu' }));
      act(() => {
        vi.advanceTimersByTime(50);
      });

      // Type 'b' to focus Banana
      await user.keyboard('b');

      await waitFor(() => {
        expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: 'Banana' }));
      });
    });

    it('matches multi-character sequences', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      render(
        <Dropdown>
          <Dropdown.Trigger>Open Menu</Dropdown.Trigger>
          <Dropdown.Menu>
            <Dropdown.Item>Create</Dropdown.Item>
            <Dropdown.Item>Copy</Dropdown.Item>
            <Dropdown.Item>Cut</Dropdown.Item>
          </Dropdown.Menu>
        </Dropdown>
      );

      await user.click(screen.getByRole('button', { name: 'Open Menu' }));
      act(() => {
        vi.advanceTimersByTime(50);
      });

      // Type 'co' to focus Copy (not Create or Cut)
      await user.keyboard('co');

      await waitFor(() => {
        expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: 'Copy' }));
      });
    });

    it('ignores navigation keys in type-ahead', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      render(
        <Dropdown>
          <Dropdown.Trigger>Open Menu</Dropdown.Trigger>
          <Dropdown.Menu>
            <Dropdown.Item>Apple</Dropdown.Item>
            <Dropdown.Item>Banana</Dropdown.Item>
          </Dropdown.Menu>
        </Dropdown>
      );

      await user.click(screen.getByRole('button', { name: 'Open Menu' }));
      act(() => {
        vi.advanceTimersByTime(50);
      });

      // Arrow keys should navigate, not type-ahead
      await user.keyboard('{ArrowDown}');

      await waitFor(() => {
        expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: 'Banana' }));
      });
    });

    it('ignores modifier keys in type-ahead', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      render(
        <Dropdown>
          <Dropdown.Trigger>Open Menu</Dropdown.Trigger>
          <Dropdown.Menu>
            <Dropdown.Item>Apple</Dropdown.Item>
            <Dropdown.Item>Banana</Dropdown.Item>
          </Dropdown.Menu>
        </Dropdown>
      );

      await user.click(screen.getByRole('button', { name: 'Open Menu' }));
      act(() => {
        vi.advanceTimersByTime(50);
      });

      // Ctrl+B should not trigger type-ahead for 'b'
      await user.keyboard('{Control>}b{/Control}');

      // Focus should remain on first item (Apple)
      await waitFor(() => {
        expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: 'Apple' }));
      });
    });

    it('resets type-ahead buffer after 500ms', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      render(
        <Dropdown>
          <Dropdown.Trigger>Open Menu</Dropdown.Trigger>
          <Dropdown.Menu>
            <Dropdown.Item>Apple</Dropdown.Item>
            <Dropdown.Item>Banana</Dropdown.Item>
            <Dropdown.Item>Blueberry</Dropdown.Item>
          </Dropdown.Menu>
        </Dropdown>
      );

      await user.click(screen.getByRole('button', { name: 'Open Menu' }));
      act(() => {
        vi.advanceTimersByTime(50);
      });

      // Type 'b' to focus Banana
      await user.keyboard('b');
      await waitFor(() => {
        expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: 'Banana' }));
      });

      // Wait for buffer to reset
      act(() => {
        vi.advanceTimersByTime(600);
      });

      // Type 'b' again - should start fresh and focus Banana again
      await user.keyboard('b');
      await waitFor(() => {
        expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: 'Banana' }));
      });
    });
  });

  describe('ARIA attributes', () => {
    it('trigger has correct ARIA attributes', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      render(
        <Dropdown>
          <Dropdown.Trigger>Open Menu</Dropdown.Trigger>
          <Dropdown.Menu>
            <Dropdown.Item>Item 1</Dropdown.Item>
          </Dropdown.Menu>
        </Dropdown>
      );

      const trigger = screen.getByRole('button', { name: 'Open Menu' });

      // Before opening
      expect(trigger).toHaveAttribute('aria-haspopup', 'menu');
      expect(trigger).toHaveAttribute('aria-expanded', 'false');

      // After opening
      await user.click(trigger);
      act(() => {
        vi.advanceTimersByTime(16);
      });

      expect(trigger).toHaveAttribute('aria-expanded', 'true');
      expect(trigger).toHaveAttribute('aria-controls');
    });

    it('menu has correct ARIA attributes', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      render(
        <Dropdown>
          <Dropdown.Trigger>Open Menu</Dropdown.Trigger>
          <Dropdown.Menu>
            <Dropdown.Item>Item 1</Dropdown.Item>
          </Dropdown.Menu>
        </Dropdown>
      );

      await user.click(screen.getByRole('button', { name: 'Open Menu' }));
      act(() => {
        vi.advanceTimersByTime(16);
      });

      const menu = getDropdownMenu();
      expect(menu).toHaveAttribute('role', 'menu');
      expect(menu).toHaveAttribute('aria-orientation', 'vertical');
    });

    it('items have correct ARIA attributes', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      render(
        <Dropdown>
          <Dropdown.Trigger>Open Menu</Dropdown.Trigger>
          <Dropdown.Menu>
            <Dropdown.Item>Regular item</Dropdown.Item>
            <Dropdown.Item disabled>Disabled item</Dropdown.Item>
          </Dropdown.Menu>
        </Dropdown>
      );

      await user.click(screen.getByRole('button', { name: 'Open Menu' }));
      act(() => {
        vi.advanceTimersByTime(16);
      });

      const regularItem = screen.getByRole('menuitem', { name: 'Regular item' });
      const disabledItem = screen.getByRole('menuitem', { name: 'Disabled item' });

      expect(regularItem).toHaveAttribute('role', 'menuitem');
      expect(disabledItem).toHaveAttribute('aria-disabled', 'true');
    });
  });

  describe('portal rendering', () => {
    it('renders menu in portal', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      const { container } = render(
        <div id="app-root">
          <Dropdown>
            <Dropdown.Trigger>Open Menu</Dropdown.Trigger>
            <Dropdown.Menu>
              <Dropdown.Item>Item 1</Dropdown.Item>
            </Dropdown.Menu>
          </Dropdown>
        </div>
      );

      await user.click(screen.getByRole('button', { name: 'Open Menu' }));
      act(() => {
        vi.advanceTimersByTime(16);
      });

      // Menu should not be inside app-root
      const appRoot = container.querySelector('#app-root');
      expect(appRoot?.querySelector('[role="menu"]')).toBeNull();

      // Menu should be in portal at body level
      expect(getFloatingPortal()).toBeInTheDocument();
      expect(document.body.querySelector('[role="menu"]')).toBeInTheDocument();
    });

    it('portal has correct z-index', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      render(
        <Dropdown>
          <Dropdown.Trigger>Open Menu</Dropdown.Trigger>
          <Dropdown.Menu>
            <Dropdown.Item>Item 1</Dropdown.Item>
          </Dropdown.Menu>
        </Dropdown>
      );

      await user.click(screen.getByRole('button', { name: 'Open Menu' }));
      act(() => {
        vi.advanceTimersByTime(16);
      });

      const portal = getFloatingPortal();
      expect(portal).toHaveClass('z-[var(--z-dropdown)]');
    });
  });

  describe('icons and styling', () => {
    it('renders items with icons', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      render(
        <Dropdown>
          <Dropdown.Trigger>Open Menu</Dropdown.Trigger>
          <Dropdown.Menu>
            <Dropdown.Item icon={Edit}>Edit</Dropdown.Item>
            <Dropdown.Item icon={Copy}>Copy</Dropdown.Item>
          </Dropdown.Menu>
        </Dropdown>
      );

      await user.click(screen.getByRole('button', { name: 'Open Menu' }));
      act(() => {
        vi.advanceTimersByTime(16);
      });

      const editItem = screen.getByRole('menuitem', { name: 'Edit' });
      const copyItem = screen.getByRole('menuitem', { name: 'Copy' });

      // Icons should be present (as SVG elements)
      expect(editItem.querySelector('svg')).toBeInTheDocument();
      expect(copyItem.querySelector('svg')).toBeInTheDocument();
    });

    it('applies destructive styling', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      render(
        <Dropdown>
          <Dropdown.Trigger>Open Menu</Dropdown.Trigger>
          <Dropdown.Menu>
            <Dropdown.Item destructive icon={Trash2}>
              Delete
            </Dropdown.Item>
          </Dropdown.Menu>
        </Dropdown>
      );

      await user.click(screen.getByRole('button', { name: 'Open Menu' }));
      act(() => {
        vi.advanceTimersByTime(16);
      });

      const deleteItem = screen.getByRole('menuitem', { name: 'Delete' });
      expect(deleteItem).toHaveClass('text-danger');
    });
  });

  describe('separator', () => {
    it('renders separator between items', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      render(
        <Dropdown>
          <Dropdown.Trigger>Open Menu</Dropdown.Trigger>
          <Dropdown.Menu>
            <Dropdown.Item>Item 1</Dropdown.Item>
            <Dropdown.Separator />
            <Dropdown.Item>Item 2</Dropdown.Item>
          </Dropdown.Menu>
        </Dropdown>
      );

      await user.click(screen.getByRole('button', { name: 'Open Menu' }));
      act(() => {
        vi.advanceTimersByTime(16);
      });

      const separator = document.querySelector('[role="separator"]');
      expect(separator).toBeInTheDocument();
    });
  });

  describe('animation', () => {
    it('respects prefers-reduced-motion', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      render(
        <Dropdown>
          <Dropdown.Trigger>Open Menu</Dropdown.Trigger>
          <Dropdown.Menu>
            <Dropdown.Item>Item 1</Dropdown.Item>
          </Dropdown.Menu>
        </Dropdown>
      );

      await user.click(screen.getByRole('button', { name: 'Open Menu' }));
      act(() => {
        vi.advanceTimersByTime(16);
      });

      const menu = getDropdownMenu();
      expect(menu).toHaveClass('motion-safe:animate-in');
      expect(menu).toHaveClass('motion-reduce:opacity-100');
    });
  });

  describe('placement', () => {
    it('accepts placement prop', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      render(
        <Dropdown placement="top">
          <Dropdown.Trigger>Open Menu</Dropdown.Trigger>
          <Dropdown.Menu>
            <Dropdown.Item>Item 1</Dropdown.Item>
          </Dropdown.Menu>
        </Dropdown>
      );

      await user.click(screen.getByRole('button', { name: 'Open Menu' }));
      act(() => {
        vi.advanceTimersByTime(16);
      });

      // Menu should be rendered (positioning is handled by hook)
      expect(getDropdownMenu()).toBeInTheDocument();
    });
  });

  describe('custom className', () => {
    it('trigger accepts custom className', () => {
      render(
        <Dropdown>
          <Dropdown.Trigger className="custom-trigger">Open Menu</Dropdown.Trigger>
          <Dropdown.Menu>
            <Dropdown.Item>Item 1</Dropdown.Item>
          </Dropdown.Menu>
        </Dropdown>
      );

      expect(screen.getByRole('button', { name: 'Open Menu' })).toHaveClass('custom-trigger');
    });

    it('menu accepts custom className', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      render(
        <Dropdown>
          <Dropdown.Trigger>Open Menu</Dropdown.Trigger>
          <Dropdown.Menu className="custom-menu">
            <Dropdown.Item>Item 1</Dropdown.Item>
          </Dropdown.Menu>
        </Dropdown>
      );

      await user.click(screen.getByRole('button', { name: 'Open Menu' }));
      act(() => {
        vi.advanceTimersByTime(16);
      });

      expect(getDropdownMenu()).toHaveClass('custom-menu');
    });

    it('item accepts custom className', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      render(
        <Dropdown>
          <Dropdown.Trigger>Open Menu</Dropdown.Trigger>
          <Dropdown.Menu>
            <Dropdown.Item className="custom-item">Item 1</Dropdown.Item>
          </Dropdown.Menu>
        </Dropdown>
      );

      await user.click(screen.getByRole('button', { name: 'Open Menu' }));
      act(() => {
        vi.advanceTimersByTime(16);
      });

      expect(screen.getByRole('menuitem', { name: 'Item 1' })).toHaveClass('custom-item');
    });
  });

  describe('complex example', () => {
    it('works with full-featured dropdown', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      const onEdit = vi.fn();
      const onCopy = vi.fn();
      const onDelete = vi.fn();
      const onSettings = vi.fn();

      render(
        <Dropdown>
          <Dropdown.Trigger>Actions</Dropdown.Trigger>
          <Dropdown.Menu>
            <Dropdown.Item icon={Edit} onSelect={onEdit}>
              Edit
            </Dropdown.Item>
            <Dropdown.Item icon={Copy} onSelect={onCopy}>
              Copy
            </Dropdown.Item>
            <Dropdown.Separator />
            <Dropdown.Item icon={Settings} onSelect={onSettings} disabled>
              Settings
            </Dropdown.Item>
            <Dropdown.Separator />
            <Dropdown.Item icon={Trash2} onSelect={onDelete} destructive>
              Delete
            </Dropdown.Item>
          </Dropdown.Menu>
        </Dropdown>
      );

      // Open dropdown
      await user.click(screen.getByRole('button', { name: 'Actions' }));
      act(() => {
        vi.advanceTimersByTime(50);
      });

      // All items visible
      expect(screen.getByRole('menuitem', { name: 'Edit' })).toBeInTheDocument();
      expect(screen.getByRole('menuitem', { name: 'Copy' })).toBeInTheDocument();
      expect(screen.getByRole('menuitem', { name: 'Settings' })).toBeInTheDocument();
      expect(screen.getByRole('menuitem', { name: 'Delete' })).toBeInTheDocument();

      // Click Edit
      await user.click(screen.getByRole('menuitem', { name: 'Edit' }));
      expect(onEdit).toHaveBeenCalled();

      // Dropdown should close
      await waitFor(() => {
        expect(getDropdownMenu()).not.toBeInTheDocument();
      });
    });
  });
});

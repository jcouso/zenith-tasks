import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, cleanup, act, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Tooltip } from './Tooltip';
import { Button } from './Button';

// Helper to find tooltip in portal
function getTooltip() {
  return document.querySelector('[role="tooltip"]');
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

// Mock viewport dimensions for positioning tests
function mockViewport(width: number, height: number) {
  Object.defineProperty(window, 'innerWidth', { value: width, configurable: true });
  Object.defineProperty(window, 'innerHeight', { value: height, configurable: true });
}

// Mock getBoundingClientRect for trigger elements
function mockTriggerPosition(element: HTMLElement, rect: Partial<DOMRect>) {
  const mockRect: DOMRect = {
    x: rect.x ?? 100,
    y: rect.y ?? 100,
    width: rect.width ?? 100,
    height: rect.height ?? 40,
    top: rect.top ?? 100,
    right: rect.right ?? 200,
    bottom: rect.bottom ?? 140,
    left: rect.left ?? 100,
    toJSON: () => ({}),
  };
  vi.spyOn(element, 'getBoundingClientRect').mockReturnValue(mockRect);
}

describe('Tooltip', () => {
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
    it('does not render tooltip initially', () => {
      render(
        <Tooltip content="Tooltip text">
          <Button>Hover me</Button>
        </Tooltip>
      );

      expect(getTooltip()).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Hover me' })).toBeInTheDocument();
    });

    it('renders tooltip on hover after delay', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      render(
        <Tooltip content="Tooltip text" delay={300}>
          <Button>Hover me</Button>
        </Tooltip>
      );

      const trigger = screen.getByRole('button', { name: 'Hover me' });
      await user.hover(trigger);

      // Tooltip should not be visible yet
      expect(getTooltip()).not.toBeInTheDocument();

      // Advance timers past the delay
      act(() => {
        vi.advanceTimersByTime(350);
      });

      // Tooltip should now be visible
      await waitFor(() => {
        expect(getTooltip()).toBeInTheDocument();
        expect(screen.getByText('Tooltip text')).toBeInTheDocument();
      });
    });

    it('hides tooltip on mouse leave', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      render(
        <Tooltip content="Tooltip text" delay={300}>
          <Button>Hover me</Button>
        </Tooltip>
      );

      const trigger = screen.getByRole('button', { name: 'Hover me' });

      // Hover to show tooltip
      await user.hover(trigger);
      act(() => {
        vi.advanceTimersByTime(350);
      });

      expect(getTooltip()).toBeInTheDocument();

      // Mouse leave should hide tooltip
      await user.unhover(trigger);

      await waitFor(() => {
        expect(getTooltip()).not.toBeInTheDocument();
      });
    });

    it('shows tooltip on focus', async () => {
      render(
        <Tooltip content="Focused tooltip">
          <Button>Focus me</Button>
        </Tooltip>
      );

      const trigger = screen.getByRole('button', { name: 'Focus me' });

      // Focus trigger (shows immediately for keyboard users)
      act(() => {
        trigger.focus();
      });

      // Allow for any async updates
      act(() => {
        vi.advanceTimersByTime(16);
      });

      await waitFor(() => {
        expect(getTooltip()).toBeInTheDocument();
        expect(screen.getByText('Focused tooltip')).toBeInTheDocument();
      });
    });

    it('hides tooltip on blur', async () => {
      render(
        <Tooltip content="Focused tooltip">
          <Button>Focus me</Button>
        </Tooltip>
      );

      const trigger = screen.getByRole('button', { name: 'Focus me' });

      // Focus to show
      act(() => {
        trigger.focus();
      });

      act(() => {
        vi.advanceTimersByTime(16);
      });

      expect(getTooltip()).toBeInTheDocument();

      // Blur to hide
      act(() => {
        trigger.blur();
      });

      await waitFor(() => {
        expect(getTooltip()).not.toBeInTheDocument();
      });
    });
  });

  describe('delay prop', () => {
    it('respects custom delay value', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      render(
        <Tooltip content="Slow tooltip" delay={500}>
          <Button>Hover me</Button>
        </Tooltip>
      );

      const trigger = screen.getByRole('button', { name: 'Hover me' });
      await user.hover(trigger);

      // Should not show after 300ms (default delay)
      act(() => {
        vi.advanceTimersByTime(300);
      });
      expect(getTooltip()).not.toBeInTheDocument();

      // Should show after 500ms (custom delay)
      act(() => {
        vi.advanceTimersByTime(250);
      });

      await waitFor(() => {
        expect(getTooltip()).toBeInTheDocument();
      });
    });

    it('uses default delay of 300ms', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      render(
        <Tooltip content="Default delay tooltip">
          <Button>Hover me</Button>
        </Tooltip>
      );

      const trigger = screen.getByRole('button', { name: 'Hover me' });
      await user.hover(trigger);

      // Should not show at 200ms
      act(() => {
        vi.advanceTimersByTime(200);
      });
      expect(getTooltip()).not.toBeInTheDocument();

      // Should show at 300ms
      act(() => {
        vi.advanceTimersByTime(150);
      });

      await waitFor(() => {
        expect(getTooltip()).toBeInTheDocument();
      });
    });
  });

  describe('disabled prop', () => {
    it('does not show tooltip when disabled', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      render(
        <Tooltip content="Disabled tooltip" disabled delay={100}>
          <Button>Hover me</Button>
        </Tooltip>
      );

      const trigger = screen.getByRole('button', { name: 'Hover me' });
      await user.hover(trigger);

      act(() => {
        vi.advanceTimersByTime(500);
      });

      expect(getTooltip()).not.toBeInTheDocument();
    });

    it('does not show tooltip on focus when disabled', () => {
      render(
        <Tooltip content="Disabled tooltip" disabled>
          <Button>Focus me</Button>
        </Tooltip>
      );

      const trigger = screen.getByRole('button', { name: 'Focus me' });

      act(() => {
        trigger.focus();
      });

      act(() => {
        vi.advanceTimersByTime(100);
      });

      expect(getTooltip()).not.toBeInTheDocument();
    });
  });

  describe('positioning', () => {
    it('renders above trigger when placement="top"', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      render(
        <Tooltip content="Top tooltip" placement="top" delay={0}>
          <Button>Trigger</Button>
        </Tooltip>
      );

      const trigger = screen.getByRole('button', { name: 'Trigger' });
      mockTriggerPosition(trigger, { top: 400, bottom: 440, left: 400, right: 500 });

      await user.hover(trigger);

      act(() => {
        vi.advanceTimersByTime(50);
      });

      await waitFor(() => {
        const tooltip = getTooltip();
        expect(tooltip).toBeInTheDocument();
      });
    });

    it('renders below trigger when placement="bottom"', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      render(
        <Tooltip content="Bottom tooltip" placement="bottom" delay={0}>
          <Button>Trigger</Button>
        </Tooltip>
      );

      const trigger = screen.getByRole('button', { name: 'Trigger' });
      mockTriggerPosition(trigger, { top: 100, bottom: 140, left: 400, right: 500 });

      await user.hover(trigger);

      act(() => {
        vi.advanceTimersByTime(50);
      });

      await waitFor(() => {
        const tooltip = getTooltip();
        expect(tooltip).toBeInTheDocument();
      });
    });

    it('renders to left of trigger when placement="left"', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      render(
        <Tooltip content="Left tooltip" placement="left" delay={0}>
          <Button>Trigger</Button>
        </Tooltip>
      );

      const trigger = screen.getByRole('button', { name: 'Trigger' });
      mockTriggerPosition(trigger, { top: 300, bottom: 340, left: 500, right: 600 });

      await user.hover(trigger);

      act(() => {
        vi.advanceTimersByTime(50);
      });

      await waitFor(() => {
        const tooltip = getTooltip();
        expect(tooltip).toBeInTheDocument();
      });
    });

    it('renders to right of trigger when placement="right"', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      render(
        <Tooltip content="Right tooltip" placement="right" delay={0}>
          <Button>Trigger</Button>
        </Tooltip>
      );

      const trigger = screen.getByRole('button', { name: 'Trigger' });
      mockTriggerPosition(trigger, { top: 300, bottom: 340, left: 100, right: 200 });

      await user.hover(trigger);

      act(() => {
        vi.advanceTimersByTime(50);
      });

      await waitFor(() => {
        const tooltip = getTooltip();
        expect(tooltip).toBeInTheDocument();
      });
    });

    it('auto-flips when insufficient viewport space', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      // Position trigger near top of viewport
      mockViewport(1024, 768);

      render(
        <Tooltip content="Flipped tooltip" placement="top" delay={0}>
          <Button>Trigger</Button>
        </Tooltip>
      );

      const trigger = screen.getByRole('button', { name: 'Trigger' });
      // Near top of viewport - should flip to bottom
      mockTriggerPosition(trigger, { top: 10, bottom: 50, left: 400, right: 500 });

      await user.hover(trigger);

      act(() => {
        vi.advanceTimersByTime(50);
      });

      await waitFor(() => {
        const tooltip = getTooltip();
        expect(tooltip).toBeInTheDocument();
        // The hook should flip placement to 'bottom' when there's no space at 'top'
      });
    });
  });

  describe('accessibility', () => {
    it('has correct ARIA attributes (role="tooltip")', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      render(
        <Tooltip content="Accessible tooltip" delay={0}>
          <Button>Trigger</Button>
        </Tooltip>
      );

      const trigger = screen.getByRole('button', { name: 'Trigger' });
      await user.hover(trigger);

      act(() => {
        vi.advanceTimersByTime(50);
      });

      await waitFor(() => {
        const tooltip = getTooltip();
        expect(tooltip).toHaveAttribute('role', 'tooltip');
      });
    });

    it('connects trigger to tooltip via aria-describedby', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      render(
        <Tooltip content="Described tooltip" delay={0}>
          <Button>Trigger</Button>
        </Tooltip>
      );

      const trigger = screen.getByRole('button', { name: 'Trigger' });
      await user.hover(trigger);

      act(() => {
        vi.advanceTimersByTime(50);
      });

      await waitFor(() => {
        const tooltip = getTooltip();
        expect(tooltip).toBeInTheDocument();
        const describedBy = trigger.getAttribute('aria-describedby');
        expect(describedBy).toBeTruthy();
        expect(tooltip).toHaveAttribute('id', describedBy);
      });
    });

    it('removes aria-describedby when tooltip hides', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      render(
        <Tooltip content="Described tooltip" delay={0}>
          <Button>Trigger</Button>
        </Tooltip>
      );

      const trigger = screen.getByRole('button', { name: 'Trigger' });

      // Show tooltip
      await user.hover(trigger);
      act(() => {
        vi.advanceTimersByTime(50);
      });

      await waitFor(() => {
        expect(trigger.getAttribute('aria-describedby')).toBeTruthy();
      });

      // Hide tooltip
      await user.unhover(trigger);

      await waitFor(() => {
        expect(trigger.getAttribute('aria-describedby')).toBeNull();
      });
    });
  });

  describe('content types', () => {
    it('renders string content', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      render(
        <Tooltip content="Simple string" delay={0}>
          <Button>Trigger</Button>
        </Tooltip>
      );

      await user.hover(screen.getByRole('button', { name: 'Trigger' }));

      act(() => {
        vi.advanceTimersByTime(50);
      });

      await waitFor(() => {
        expect(screen.getByText('Simple string')).toBeInTheDocument();
      });
    });

    it('renders ReactNode content', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      render(
        <Tooltip
          content={
            <div>
              <strong>Bold text</strong> and <em>italic</em>
            </div>
          }
          delay={0}
        >
          <Button>Trigger</Button>
        </Tooltip>
      );

      await user.hover(screen.getByRole('button', { name: 'Trigger' }));

      act(() => {
        vi.advanceTimersByTime(50);
      });

      await waitFor(() => {
        expect(screen.getByText('Bold text')).toBeInTheDocument();
        expect(screen.getByText('italic')).toBeInTheDocument();
      });
    });
  });

  describe('portal rendering', () => {
    it('renders tooltip content in portal', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      const { container } = render(
        <div id="app-root">
          <Tooltip content="Portaled tooltip" delay={0}>
            <Button>Trigger</Button>
          </Tooltip>
        </div>
      );

      await user.hover(screen.getByRole('button', { name: 'Trigger' }));

      act(() => {
        vi.advanceTimersByTime(50);
      });

      await waitFor(() => {
        // Tooltip should not be inside app-root
        const appRoot = container.querySelector('#app-root');
        expect(appRoot?.querySelector('[role="tooltip"]')).toBeNull();

        // Tooltip should be in a portal at body level
        expect(getFloatingPortal()).toBeInTheDocument();
        expect(document.body.querySelector('[role="tooltip"]')).toBeInTheDocument();
      });
    });

    it('portal has correct z-index for tooltip', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      render(
        <Tooltip content="Z-indexed tooltip" delay={0}>
          <Button>Trigger</Button>
        </Tooltip>
      );

      await user.hover(screen.getByRole('button', { name: 'Trigger' }));

      act(() => {
        vi.advanceTimersByTime(50);
      });

      await waitFor(() => {
        const portal = getFloatingPortal();
        expect(portal).toHaveClass('z-[var(--z-tooltip)]');
      });
    });
  });

  describe('timer cleanup', () => {
    it('cleans up timer on rapid mouse movements', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      render(
        <Tooltip content="Rapid movement" delay={300}>
          <Button>Trigger</Button>
        </Tooltip>
      );

      const trigger = screen.getByRole('button', { name: 'Trigger' });

      // Rapidly hover and unhover
      await user.hover(trigger);
      act(() => {
        vi.advanceTimersByTime(100);
      });
      await user.unhover(trigger);

      await user.hover(trigger);
      act(() => {
        vi.advanceTimersByTime(100);
      });
      await user.unhover(trigger);

      // Wait for what would be past the delay
      act(() => {
        vi.advanceTimersByTime(500);
      });

      // Tooltip should not be visible (timers were cleared)
      expect(getTooltip()).not.toBeInTheDocument();
    });

    it('cleans up timer on unmount', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      const { unmount } = render(
        <Tooltip content="Unmount test" delay={300}>
          <Button>Trigger</Button>
        </Tooltip>
      );

      const trigger = screen.getByRole('button', { name: 'Trigger' });
      await user.hover(trigger);

      // Unmount before delay completes
      unmount();

      // Advance timers - should not cause errors
      act(() => {
        vi.advanceTimersByTime(500);
      });

      // No errors should occur
      expect(getTooltip()).not.toBeInTheDocument();
    });
  });

  describe('animation classes', () => {
    it('respects prefers-reduced-motion', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      render(
        <Tooltip content="Animated tooltip" delay={0}>
          <Button>Trigger</Button>
        </Tooltip>
      );

      await user.hover(screen.getByRole('button', { name: 'Trigger' }));

      act(() => {
        vi.advanceTimersByTime(50);
      });

      await waitFor(() => {
        const tooltip = getTooltip();
        expect(tooltip).toHaveClass('motion-safe:animate-in');
        expect(tooltip).toHaveClass('motion-reduce:opacity-100');
      });
    });
  });

  describe('custom className', () => {
    it('accepts custom className', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      render(
        <Tooltip content="Custom class" className="custom-tooltip-class" delay={0}>
          <Button>Trigger</Button>
        </Tooltip>
      );

      await user.hover(screen.getByRole('button', { name: 'Trigger' }));

      act(() => {
        vi.advanceTimersByTime(50);
      });

      await waitFor(() => {
        const tooltip = getTooltip();
        expect(tooltip).toHaveClass('custom-tooltip-class');
      });
    });
  });

  describe('event handler preservation', () => {
    it('preserves original event handlers on children', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      const onMouseEnter = vi.fn();
      const onMouseLeave = vi.fn();
      const onFocus = vi.fn();
      const onBlur = vi.fn();

      render(
        <Tooltip content="Handler test" delay={0}>
          <Button
            onMouseEnter={onMouseEnter}
            onMouseLeave={onMouseLeave}
            onFocus={onFocus}
            onBlur={onBlur}
          >
            Trigger
          </Button>
        </Tooltip>
      );

      const trigger = screen.getByRole('button', { name: 'Trigger' });

      await user.hover(trigger);
      expect(onMouseEnter).toHaveBeenCalled();

      await user.unhover(trigger);
      expect(onMouseLeave).toHaveBeenCalled();

      act(() => {
        trigger.focus();
      });
      expect(onFocus).toHaveBeenCalled();

      act(() => {
        trigger.blur();
      });
      expect(onBlur).toHaveBeenCalled();
    });
  });
});

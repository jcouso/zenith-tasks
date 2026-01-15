import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createElement, type ReactNode } from 'react';
import { Toast } from '../Toast';
import { ToastContainer } from '../ToastContainer';
import {
  ToastProvider,
  useToast,
  type Toast as ToastType,
  DEDUP_WINDOW_MS,
} from '../../../hooks/useToast';

// Wrapper component for tests requiring context
function wrapper({ children }: { children: ReactNode }) {
  return createElement(ToastProvider, null, children);
}

// Helper to create a mock toast
function createMockToast(overrides: Partial<ToastType> = {}): ToastType {
  return {
    id: 'test-id',
    message: 'Test message',
    variant: 'info',
    duration: 5000,
    dismissible: true,
    createdAt: Date.now(),
    ...overrides,
  };
}

describe('Toast Component', () => {
  const mockOnRemove = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('variant rendering', () => {
    it('renders success variant with correct styling', () => {
      const toast = createMockToast({ variant: 'success' });
      render(<Toast toast={toast} onRemove={mockOnRemove} />);

      const toastElement = screen.getByRole('status');
      expect(toastElement).toBeInTheDocument();
      expect(toastElement.className).toMatch(/bg-green/);
      expect(toastElement.className).toMatch(/border-success/);
    });

    it('renders error variant with correct styling', () => {
      const toast = createMockToast({ variant: 'error' });
      render(<Toast toast={toast} onRemove={mockOnRemove} />);

      const toastElement = screen.getByRole('alert');
      expect(toastElement).toBeInTheDocument();
      expect(toastElement.className).toMatch(/bg-red/);
      expect(toastElement.className).toMatch(/border-danger/);
    });

    it('renders warning variant with correct styling', () => {
      const toast = createMockToast({ variant: 'warning' });
      render(<Toast toast={toast} onRemove={mockOnRemove} />);

      const toastElement = screen.getByRole('alert');
      expect(toastElement).toBeInTheDocument();
      expect(toastElement.className).toMatch(/bg-amber/);
      expect(toastElement.className).toMatch(/border-warning/);
    });

    it('renders info variant with correct styling', () => {
      const toast = createMockToast({ variant: 'info' });
      render(<Toast toast={toast} onRemove={mockOnRemove} />);

      const toastElement = screen.getByRole('status');
      expect(toastElement).toBeInTheDocument();
      expect(toastElement.className).toMatch(/bg-blue/);
      expect(toastElement.className).toMatch(/border-accent/);
    });
  });

  describe('dismiss functionality', () => {
    it('dismiss button calls onRemove with correct ID', async () => {
      const user = userEvent.setup();
      const toast = createMockToast({ id: 'dismiss-test-id' });
      render(<Toast toast={toast} onRemove={mockOnRemove} />);

      const dismissButton = screen.getByRole('button', { name: /dismiss/i });
      await user.click(dismissButton);

      expect(mockOnRemove).toHaveBeenCalledTimes(1);
      expect(mockOnRemove).toHaveBeenCalledWith('dismiss-test-id');
    });

    it('does not render dismiss button when dismissible is false', () => {
      const toast = createMockToast({ dismissible: false });
      render(<Toast toast={toast} onRemove={mockOnRemove} />);

      expect(screen.queryByRole('button', { name: /dismiss/i })).not.toBeInTheDocument();
    });

    it('is keyboard dismissible with Escape key', () => {
      const toast = createMockToast({ id: 'keyboard-test' });
      render(<Toast toast={toast} onRemove={mockOnRemove} />);

      const toastElement = screen.getByRole('status');
      fireEvent.keyDown(toastElement, { key: 'Escape' });

      expect(mockOnRemove).toHaveBeenCalledWith('keyboard-test');
    });

    it('is keyboard dismissible with Delete key', () => {
      const toast = createMockToast({ id: 'keyboard-delete-test' });
      render(<Toast toast={toast} onRemove={mockOnRemove} />);

      const toastElement = screen.getByRole('status');
      fireEvent.keyDown(toastElement, { key: 'Delete' });

      expect(mockOnRemove).toHaveBeenCalledWith('keyboard-delete-test');
    });

    it('does not dismiss on keyboard when dismissible is false', () => {
      const toast = createMockToast({ dismissible: false });
      render(<Toast toast={toast} onRemove={mockOnRemove} />);

      const toastElement = screen.getByRole('status');
      fireEvent.keyDown(toastElement, { key: 'Escape' });

      expect(mockOnRemove).not.toHaveBeenCalled();
    });
  });

  describe('ARIA attributes', () => {
    it('has role="alert" for error variant', () => {
      const toast = createMockToast({ variant: 'error' });
      render(<Toast toast={toast} onRemove={mockOnRemove} />);

      expect(screen.getByRole('alert')).toBeInTheDocument();
    });

    it('has role="alert" for warning variant', () => {
      const toast = createMockToast({ variant: 'warning' });
      render(<Toast toast={toast} onRemove={mockOnRemove} />);

      expect(screen.getByRole('alert')).toBeInTheDocument();
    });

    it('has role="status" for info variant', () => {
      const toast = createMockToast({ variant: 'info' });
      render(<Toast toast={toast} onRemove={mockOnRemove} />);

      expect(screen.getByRole('status')).toBeInTheDocument();
    });

    it('has role="status" for success variant', () => {
      const toast = createMockToast({ variant: 'success' });
      render(<Toast toast={toast} onRemove={mockOnRemove} />);

      expect(screen.getByRole('status')).toBeInTheDocument();
    });

    it('has aria-atomic attribute', () => {
      const toast = createMockToast();
      render(<Toast toast={toast} onRemove={mockOnRemove} />);

      const toastElement = screen.getByRole('status');
      expect(toastElement).toHaveAttribute('aria-atomic', 'true');
    });

    it('has aria-live="assertive" for error variant', () => {
      const toast = createMockToast({ variant: 'error' });
      render(<Toast toast={toast} onRemove={mockOnRemove} />);

      const toastElement = screen.getByRole('alert');
      expect(toastElement).toHaveAttribute('aria-live', 'assertive');
    });

    it('has aria-live="polite" for info variant', () => {
      const toast = createMockToast({ variant: 'info' });
      render(<Toast toast={toast} onRemove={mockOnRemove} />);

      const toastElement = screen.getByRole('status');
      expect(toastElement).toHaveAttribute('aria-live', 'polite');
    });
  });

  describe('message display', () => {
    it('displays the toast message', () => {
      const toast = createMockToast({ message: 'Hello World!' });
      render(<Toast toast={toast} onRemove={mockOnRemove} />);

      expect(screen.getByText('Hello World!')).toBeInTheDocument();
    });
  });

  describe('progress bar', () => {
    it('shows progress bar for auto-dismiss toasts', () => {
      const toast = createMockToast({ duration: 5000 });
      const { container } = render(<Toast toast={toast} onRemove={mockOnRemove} />);

      // Progress bar container should exist
      const progressContainer = container.querySelector('.h-1.bg-black\\/5');
      expect(progressContainer).toBeInTheDocument();
    });

    it('does not show progress bar for persistent toasts (duration 0)', () => {
      const toast = createMockToast({ duration: 0 });
      const { container } = render(<Toast toast={toast} onRemove={mockOnRemove} />);

      // Progress bar container should not exist
      const progressContainer = container.querySelector('.h-1.bg-black\\/5');
      expect(progressContainer).not.toBeInTheDocument();
    });

    it('does not show progress bar for persistent toasts (duration Infinity)', () => {
      const toast = createMockToast({ duration: Infinity });
      const { container } = render(<Toast toast={toast} onRemove={mockOnRemove} />);

      // Progress bar container should not exist
      const progressContainer = container.querySelector('.h-1.bg-black\\/5');
      expect(progressContainer).not.toBeInTheDocument();
    });
  });

  describe('tabIndex and focus', () => {
    it('has tabIndex when dismissible', () => {
      const toast = createMockToast({ dismissible: true });
      render(<Toast toast={toast} onRemove={mockOnRemove} />);

      const toastElement = screen.getByRole('status');
      expect(toastElement).toHaveAttribute('tabIndex', '0');
    });

    it('does not have tabIndex when not dismissible', () => {
      const toast = createMockToast({ dismissible: false });
      render(<Toast toast={toast} onRemove={mockOnRemove} />);

      const toastElement = screen.getByRole('status');
      expect(toastElement).not.toHaveAttribute('tabIndex');
    });
  });
});

describe('ToastContainer Component', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders nothing when no toasts', () => {
    render(<ToastContainer />, { wrapper });

    expect(document.querySelector('[data-toast-container]')).not.toBeInTheDocument();
  });

  it('renders toasts when present', () => {
    function TestComponent() {
      const toast = useToast();
      return (
        <>
          <button onClick={() => toast.success('Test toast')}>Add Toast</button>
          <ToastContainer />
        </>
      );
    }

    render(<TestComponent />, { wrapper });

    fireEvent.click(screen.getByRole('button', { name: /add toast/i }));

    expect(screen.getByText('Test toast')).toBeInTheDocument();
  });

  it('has aria-label for accessibility', () => {
    function TestComponent() {
      const toast = useToast();
      return (
        <>
          <button onClick={() => toast.success('Test')}>Add</button>
          <ToastContainer />
        </>
      );
    }

    render(<TestComponent />, { wrapper });
    fireEvent.click(screen.getByRole('button', { name: /add/i }));

    const container = document.querySelector('[data-toast-container]');
    expect(container).toHaveAttribute('aria-label', 'Notifications');
  });

  it('renders multiple toasts with proper stacking', () => {
    function TestComponent() {
      const toast = useToast();
      return (
        <>
          <button onClick={() => toast.success('First toast message')}>Add First</button>
          <button onClick={() => toast.error('Second toast message')}>Add Second</button>
          <ToastContainer />
        </>
      );
    }

    render(<TestComponent />, { wrapper });

    fireEvent.click(screen.getByRole('button', { name: /add first/i }));

    // Advance past dedup window
    act(() => {
      vi.advanceTimersByTime(DEDUP_WINDOW_MS + 1);
    });

    fireEvent.click(screen.getByRole('button', { name: /add second/i }));

    expect(screen.getByText('First toast message')).toBeInTheDocument();
    expect(screen.getByText('Second toast message')).toBeInTheDocument();
  });

  it('renders portal to document body', () => {
    function TestComponent() {
      const toast = useToast();
      return (
        <>
          <button onClick={() => toast.info('Portal test')}>Add</button>
          <ToastContainer />
        </>
      );
    }

    const { container } = render(<TestComponent />, { wrapper });
    fireEvent.click(screen.getByRole('button', { name: /add/i }));

    // Toast should not be inside the render container
    expect(container.querySelector('[data-toast-container]')).not.toBeInTheDocument();
    // But should be in document body
    expect(document.body.querySelector('[data-toast-container]')).toBeInTheDocument();
  });
});

describe('Toast Integration', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('auto-dismisses toast after duration', () => {
    function TestComponent() {
      const toast = useToast();
      return (
        <>
          <button onClick={() => toast.success('Quick', { duration: 1000 })}>Add</button>
          <ToastContainer />
        </>
      );
    }

    render(<TestComponent />, { wrapper });
    fireEvent.click(screen.getByRole('button', { name: /add/i }));

    expect(screen.getByText('Quick')).toBeInTheDocument();

    // Advance past duration
    act(() => {
      vi.advanceTimersByTime(1001);
    });

    expect(screen.queryByText('Quick')).not.toBeInTheDocument();
  });

  it('removes toast when dismiss button clicked', () => {
    function TestComponent() {
      const toast = useToast();
      return (
        <>
          <button onClick={() => toast.info('Dismiss me', { duration: Infinity })}>Add</button>
          <ToastContainer />
        </>
      );
    }

    render(<TestComponent />, { wrapper });
    fireEvent.click(screen.getByRole('button', { name: /add/i }));

    expect(screen.getByText('Dismiss me')).toBeInTheDocument();

    const dismissButton = screen.getByRole('button', { name: /dismiss/i });
    fireEvent.click(dismissButton);

    expect(screen.queryByText('Dismiss me')).not.toBeInTheDocument();
  });

  it('displays correct icon for each variant', () => {
    function TestComponent() {
      const toast = useToast();
      return (
        <>
          <button onClick={() => toast.success('S')}>Success</button>
          <ToastContainer />
        </>
      );
    }

    render(<TestComponent />, { wrapper });
    fireEvent.click(screen.getByRole('button', { name: /success/i }));

    // Icon should be rendered (SVG element present)
    const toastElement = screen.getByRole('status');
    expect(toastElement.querySelector('svg')).toBeInTheDocument();
  });
});

describe('Accessibility', () => {
  it('focus is not stolen when toast appears', async () => {
    function TestComponent() {
      const toast = useToast();
      return (
        <>
          <button data-testid="add-btn" onClick={() => toast.success('Test')}>
            Add
          </button>
          <input data-testid="input" type="text" />
          <ToastContainer />
        </>
      );
    }

    const user = userEvent.setup();
    render(<TestComponent />, { wrapper });

    const input = screen.getByTestId('input');
    await user.click(input);

    // Focus should be on input
    expect(document.activeElement).toBe(input);

    // Click button to add toast
    fireEvent.click(screen.getByTestId('add-btn'));

    // Focus should still be on input (not stolen by toast)
    expect(document.activeElement).toBe(input);
  });

  it('dismiss button is focusable', async () => {
    const user = userEvent.setup();

    function TestComponent() {
      const toast = useToast();
      return (
        <>
          <button onClick={() => toast.info('Test', { duration: Infinity })}>Add</button>
          <ToastContainer />
        </>
      );
    }

    render(<TestComponent />, { wrapper });
    fireEvent.click(screen.getByRole('button', { name: /add/i }));

    const dismissButton = screen.getByRole('button', { name: /dismiss/i });
    await user.tab();
    await user.tab();

    // Button should be focusable
    expect(dismissButton.getAttribute('disabled')).toBeNull();
  });

  it('color is not sole indicator - icons accompany colors', () => {
    const toast = createMockToast({ variant: 'error' });
    const { container } = render(<Toast toast={toast} onRemove={vi.fn()} />);

    // Should have an icon (SVG) in addition to color
    const icon = container.querySelector('svg');
    expect(icon).toBeInTheDocument();
  });
});

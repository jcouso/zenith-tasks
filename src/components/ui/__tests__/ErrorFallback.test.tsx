import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createRef } from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ErrorFallback } from '../ErrorFallback';

describe('ErrorFallback', () => {
  const mockError = new Error('Test error message');
  mockError.stack = 'Error: Test error message\n    at TestComponent (test.tsx:1:1)';

  const defaultProps = {
    error: mockError,
    resetErrorBoundary: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('rendering', () => {
    it('displays error message', () => {
      render(<ErrorFallback {...defaultProps} />);

      expect(screen.getByText('Test error message')).toBeInTheDocument();
    });

    it('displays fallback message when error has no message', () => {
      const errorWithoutMessage = new Error();
      render(<ErrorFallback {...defaultProps} error={errorWithoutMessage} />);

      expect(screen.getByText('An unexpected error occurred')).toBeInTheDocument();
    });

    it('displays "Something went wrong" heading', () => {
      render(<ErrorFallback {...defaultProps} />);

      expect(screen.getByText('Something went wrong')).toBeInTheDocument();
    });

    it('renders Try Again button', () => {
      render(<ErrorFallback {...defaultProps} />);

      expect(screen.getByRole('button', { name: /try again/i })).toBeInTheDocument();
    });

    it('renders Reload Page button', () => {
      render(<ErrorFallback {...defaultProps} />);

      expect(screen.getByRole('button', { name: /reload page/i })).toBeInTheDocument();
    });
  });

  describe('reset functionality', () => {
    it('calls resetErrorBoundary when Try Again is clicked', async () => {
      const user = userEvent.setup();
      const resetFn = vi.fn();

      render(<ErrorFallback {...defaultProps} resetErrorBoundary={resetFn} />);

      await user.click(screen.getByRole('button', { name: /try again/i }));

      expect(resetFn).toHaveBeenCalledTimes(1);
    });

    it('does not call resetErrorBoundary when button is disabled', async () => {
      const user = userEvent.setup();
      const resetFn = vi.fn();

      render(<ErrorFallback {...defaultProps} resetErrorBoundary={resetFn} resetDisabled={true} />);

      const button = screen.getByRole('button', { name: /try again/i });
      await user.click(button);

      expect(resetFn).not.toHaveBeenCalled();
    });
  });

  describe('resetDisabled prop', () => {
    it('disables retry button when resetDisabled is true', () => {
      render(<ErrorFallback {...defaultProps} resetDisabled={true} />);

      expect(screen.getByRole('button', { name: /try again/i })).toBeDisabled();
    });

    it('shows recovery message when resetDisabled is true', () => {
      render(<ErrorFallback {...defaultProps} resetDisabled={true} />);

      expect(screen.getByText(/unable to recover/i)).toBeInTheDocument();
    });

    it('enables retry button when resetDisabled is false', () => {
      render(<ErrorFallback {...defaultProps} resetDisabled={false} />);

      expect(screen.getByRole('button', { name: /try again/i })).not.toBeDisabled();
    });

    it('has aria-disabled attribute when resetDisabled is true', () => {
      render(<ErrorFallback {...defaultProps} resetDisabled={true} />);

      expect(screen.getByRole('button', { name: /try again/i })).toHaveAttribute(
        'aria-disabled',
        'true'
      );
    });
  });

  // Tests for autoFocus prop - eslint-disable for autoFocus warnings since we're testing the feature
  /* eslint-disable jsx-a11y/no-autofocus */
  describe('autoFocus prop', () => {
    it('focuses retry button when autoFocus is true (default)', async () => {
      const retryButtonRef = createRef<HTMLButtonElement>();

      render(<ErrorFallback {...defaultProps} retryButtonRef={retryButtonRef} autoFocus={true} />);

      // Wait for requestAnimationFrame
      await waitFor(() => {
        expect(document.activeElement).toBe(retryButtonRef.current);
      });
    });

    it('does not focus retry button when autoFocus is false', async () => {
      const retryButtonRef = createRef<HTMLButtonElement>();

      render(<ErrorFallback {...defaultProps} retryButtonRef={retryButtonRef} autoFocus={false} />);

      // Wait a bit and verify it's not focused
      await new Promise((resolve) => setTimeout(resolve, 50));
      expect(document.activeElement).not.toBe(retryButtonRef.current);
    });

    it('does not focus retry button when resetDisabled is true', async () => {
      const retryButtonRef = createRef<HTMLButtonElement>();

      render(
        <ErrorFallback
          {...defaultProps}
          retryButtonRef={retryButtonRef}
          autoFocus={true}
          resetDisabled={true}
        />
      );

      // Wait a bit and verify it's not focused
      await new Promise((resolve) => setTimeout(resolve, 50));
      expect(document.activeElement).not.toBe(retryButtonRef.current);
    });
  });
  /* eslint-enable jsx-a11y/no-autofocus */

  describe('showDetails prop', () => {
    // Note: In test environment, NODE_ENV is 'test', not 'production'
    // so by default details should show

    it('shows error details when showDetails is true', () => {
      render(<ErrorFallback {...defaultProps} showDetails={true} />);

      expect(screen.getByText(/show error details/i)).toBeInTheDocument();
    });

    it('hides error details when showDetails is false', () => {
      render(<ErrorFallback {...defaultProps} showDetails={false} />);

      expect(screen.queryByText(/show error details/i)).not.toBeInTheDocument();
    });

    it('shows stack trace in details when expanded', () => {
      render(<ErrorFallback {...defaultProps} showDetails={true} />);

      // The stack trace is inside a details element
      const details = screen.getByText(/show error details/i).closest('details');
      expect(details).toBeInTheDocument();

      // Open the details
      fireEvent.click(screen.getByText(/show error details/i));

      expect(screen.getByText(/TestComponent/)).toBeInTheDocument();
    });

    it('does not show details section when error has no stack', () => {
      const errorWithoutStack = new Error('No stack');
      delete errorWithoutStack.stack;

      render(<ErrorFallback {...defaultProps} error={errorWithoutStack} showDetails={true} />);

      expect(screen.queryByText(/show error details/i)).not.toBeInTheDocument();
    });
  });

  describe('accessibility', () => {
    it('has role="alert"', () => {
      render(<ErrorFallback {...defaultProps} />);

      expect(screen.getByRole('alert')).toBeInTheDocument();
    });

    it('has aria-live="assertive"', () => {
      render(<ErrorFallback {...defaultProps} />);

      const alert = screen.getByRole('alert');
      expect(alert).toHaveAttribute('aria-live', 'assertive');
    });

    it('buttons are keyboard accessible', async () => {
      const user = userEvent.setup();
      const resetFn = vi.fn();

      render(<ErrorFallback {...defaultProps} resetErrorBoundary={resetFn} />);

      const tryAgainButton = screen.getByRole('button', { name: /try again/i });

      // Focus and press Enter
      tryAgainButton.focus();
      await user.keyboard('{Enter}');

      expect(resetFn).toHaveBeenCalledTimes(1);
    });
  });

  describe('reload functionality', () => {
    it('reloads page when Reload Page button is clicked', async () => {
      const user = userEvent.setup();

      // Mock window.location.reload
      const originalLocation = window.location;
      const reloadMock = vi.fn();

      Object.defineProperty(window, 'location', {
        value: {
          href: originalLocation.href,
          origin: originalLocation.origin,
          pathname: originalLocation.pathname,
          reload: reloadMock,
        },
        writable: true,
      });

      render(<ErrorFallback {...defaultProps} />);

      await user.click(screen.getByRole('button', { name: /reload page/i }));

      expect(reloadMock).toHaveBeenCalledTimes(1);

      // Restore
      Object.defineProperty(window, 'location', {
        value: originalLocation,
        writable: true,
      });
    });
  });
});

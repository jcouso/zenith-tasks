import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, waitFor, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ConfirmDialog } from './ConfirmDialog';
import { resetScrollLockState } from '../../hooks/useBodyScrollLock';

// Helper to find alertdialog
function getAlertDialog() {
  return document.querySelector('[role="alertdialog"]');
}

// Cleanup portaled content
function cleanupPortals() {
  // Clean up any portaled content safely
  document.querySelectorAll('[data-modal-portal]').forEach((el) => {
    try {
      el.remove();
    } catch {
      // Ignore errors during cleanup
    }
  });
  // Clean up live regions
  const liveRegion = document.getElementById('sr-announcements');
  if (liveRegion) {
    try {
      liveRegion.remove();
    } catch {
      // Ignore errors during cleanup
    }
  }
}

describe('ConfirmDialog', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    resetScrollLockState();
    cleanupPortals();
    // Reset body styles
    document.body.style.overflow = '';
    document.body.style.position = '';
    document.body.style.top = '';
    document.body.style.left = '';
    document.body.style.right = '';
    document.body.style.width = '';
  });

  afterEach(() => {
    vi.useRealTimers();
    cleanup();
    resetScrollLockState();
    cleanupPortals();
    // Reset body styles
    document.body.style.overflow = '';
    document.body.style.position = '';
    document.body.style.top = '';
    document.body.style.left = '';
    document.body.style.right = '';
    document.body.style.width = '';
  });

  describe('rendering', () => {
    it('renders title, message, and buttons', async () => {
      render(
        <ConfirmDialog
          isOpen
          onClose={vi.fn()}
          onConfirm={vi.fn()}
          title="Confirm Action"
          message="Are you sure you want to proceed?"
        />
      );

      await vi.runAllTimersAsync();

      expect(screen.getByText('Confirm Action')).toBeInTheDocument();
      expect(screen.getByText('Are you sure you want to proceed?')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Confirm' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument();
    });

    it('custom labels applied', async () => {
      render(
        <ConfirmDialog
          isOpen
          onClose={vi.fn()}
          onConfirm={vi.fn()}
          title="Delete Item"
          message="This will be permanent."
          confirmLabel="Delete"
          cancelLabel="Keep"
        />
      );

      await vi.runAllTimersAsync();

      expect(screen.getByRole('button', { name: 'Delete' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Keep' })).toBeInTheDocument();
    });

    it('hidden when isOpen is false', () => {
      render(
        <ConfirmDialog
          isOpen={false}
          onClose={vi.fn()}
          onConfirm={vi.fn()}
          title="Hidden Dialog"
          message="You should not see this."
        />
      );

      expect(screen.queryByText('Hidden Dialog')).not.toBeInTheDocument();
    });
  });

  describe('variants', () => {
    it('danger variant applies destructive button style', async () => {
      render(
        <ConfirmDialog
          isOpen
          onClose={vi.fn()}
          onConfirm={vi.fn()}
          title="Delete"
          message="This is dangerous."
          variant="danger"
        />
      );

      await vi.runAllTimersAsync();

      const confirmButton = screen.getByRole('button', { name: 'Confirm' });
      expect(confirmButton).toHaveClass('bg-danger');
    });

    it('warning variant shows warning icon', async () => {
      render(
        <ConfirmDialog
          isOpen
          onClose={vi.fn()}
          onConfirm={vi.fn()}
          title="Warning"
          message="Be careful."
          variant="warning"
        />
      );

      await vi.runAllTimersAsync();

      const iconContainer = document.querySelector('.bg-warning\\/10');
      expect(iconContainer).toBeInTheDocument();
    });

    it('info variant shows info styling', async () => {
      render(
        <ConfirmDialog
          isOpen
          onClose={vi.fn()}
          onConfirm={vi.fn()}
          title="Info"
          message="Just so you know."
          variant="info"
        />
      );

      await vi.runAllTimersAsync();

      const iconContainer = document.querySelector('.bg-accent\\/10');
      expect(iconContainer).toBeInTheDocument();
    });

    it('danger variant shows danger icon styling', async () => {
      render(
        <ConfirmDialog
          isOpen
          onClose={vi.fn()}
          onConfirm={vi.fn()}
          title="Danger"
          message="This is dangerous."
          variant="danger"
        />
      );

      await vi.runAllTimersAsync();

      const iconContainer = document.querySelector('.bg-danger\\/10');
      expect(iconContainer).toBeInTheDocument();
    });
  });

  describe('button interactions', () => {
    it('calls onConfirm when confirm clicked', async () => {
      const onConfirm = vi.fn();
      render(
        <ConfirmDialog
          isOpen
          onClose={vi.fn()}
          onConfirm={onConfirm}
          title="Confirm"
          message="Proceed?"
        />
      );

      await vi.runAllTimersAsync();

      await userEvent.click(screen.getByRole('button', { name: 'Confirm' }));

      expect(onConfirm).toHaveBeenCalledTimes(1);
    });

    it('calls onClose when cancel clicked', async () => {
      const onClose = vi.fn();
      render(
        <ConfirmDialog
          isOpen
          onClose={onClose}
          onConfirm={vi.fn()}
          title="Cancel Test"
          message="Cancel this?"
        />
      );

      await vi.runAllTimersAsync();

      await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));

      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('cancel button focused by default', async () => {
      render(
        <ConfirmDialog
          isOpen
          onClose={vi.fn()}
          onConfirm={vi.fn()}
          title="Focus Test"
          message="Which button is focused?"
        />
      );

      await vi.runAllTimersAsync();

      await waitFor(() => {
        expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Cancel' }));
      });
    });
  });

  describe('async onConfirm handling', () => {
    it('shows loading state during async onConfirm', async () => {
      let resolvePromise: () => void;
      const asyncConfirm = vi.fn(
        () =>
          new Promise<void>((resolve) => {
            resolvePromise = resolve;
          })
      );

      render(
        <ConfirmDialog
          isOpen
          onClose={vi.fn()}
          onConfirm={asyncConfirm}
          title="Async Test"
          message="Loading..."
        />
      );

      await vi.runAllTimersAsync();

      await userEvent.click(screen.getByRole('button', { name: 'Confirm' }));

      // Should show loading state
      const confirmButton = screen.getByRole('button', { name: 'Confirm' });
      expect(confirmButton).toHaveAttribute('aria-busy', 'true');

      // Resolve the promise
      resolvePromise!();
      await vi.runAllTimersAsync();
    });

    it('disables both buttons during loading', async () => {
      let resolvePromise: () => void;
      const asyncConfirm = vi.fn(
        () =>
          new Promise<void>((resolve) => {
            resolvePromise = resolve;
          })
      );

      render(
        <ConfirmDialog
          isOpen
          onClose={vi.fn()}
          onConfirm={asyncConfirm}
          title="Disable Test"
          message="Buttons disabled?"
        />
      );

      await vi.runAllTimersAsync();

      await userEvent.click(screen.getByRole('button', { name: 'Confirm' }));

      // Both buttons should be disabled
      expect(screen.getByRole('button', { name: 'Confirm' })).toBeDisabled();
      expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled();

      // Resolve the promise
      resolvePromise!();
      await vi.runAllTimersAsync();
    });

    it('remains open with error message on async failure', async () => {
      const asyncConfirm = vi.fn(() => Promise.reject(new Error('Something went wrong')));
      const onClose = vi.fn();

      render(
        <ConfirmDialog
          isOpen
          onClose={onClose}
          onConfirm={asyncConfirm}
          title="Error Test"
          message="This will fail."
        />
      );

      await vi.runAllTimersAsync();

      await userEvent.click(screen.getByRole('button', { name: 'Confirm' }));

      await vi.runAllTimersAsync();

      // Dialog should remain open
      expect(onClose).not.toHaveBeenCalled();

      // Error message should be displayed
      expect(screen.getByText('Something went wrong')).toBeInTheDocument();
      // Find the error alert inside the dialog (not the sr-announcements region)
      const errorAlert = screen.getByText('Something went wrong').closest('[role="alert"]');
      expect(errorAlert).toHaveTextContent('Something went wrong');
    });

    it('closes only on async success', async () => {
      const asyncConfirm = vi.fn(() => Promise.resolve());
      const onClose = vi.fn();

      render(
        <ConfirmDialog
          isOpen
          onClose={onClose}
          onConfirm={asyncConfirm}
          title="Success"
          message="Will succeed."
        />
      );

      await vi.runAllTimersAsync();

      await userEvent.click(screen.getByRole('button', { name: 'Confirm' }));

      await vi.runAllTimersAsync();

      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('handles non-Error rejection', async () => {
      // eslint-disable-next-line @typescript-eslint/prefer-promise-reject-errors
      const asyncConfirm = vi.fn(() => Promise.reject('String error'));

      render(
        <ConfirmDialog
          isOpen
          onClose={vi.fn()}
          onConfirm={asyncConfirm}
          title="Error Test"
          message="Non-Error rejection."
        />
      );

      await vi.runAllTimersAsync();

      await userEvent.click(screen.getByRole('button', { name: 'Confirm' }));

      await vi.runAllTimersAsync();

      // Default error message should be shown
      expect(screen.getByText('An error occurred')).toBeInTheDocument();
    });

    it('re-enables buttons after error', async () => {
      const asyncConfirm = vi.fn(() => Promise.reject(new Error('Failed')));

      render(
        <ConfirmDialog
          isOpen
          onClose={vi.fn()}
          onConfirm={asyncConfirm}
          title="Re-enable Test"
          message="Buttons re-enabled?"
        />
      );

      await vi.runAllTimersAsync();

      await userEvent.click(screen.getByRole('button', { name: 'Confirm' }));

      await vi.runAllTimersAsync();

      // Buttons should be re-enabled after error
      expect(screen.getByRole('button', { name: 'Confirm' })).not.toBeDisabled();
      expect(screen.getByRole('button', { name: 'Cancel' })).not.toBeDisabled();
    });
  });

  describe('keyboard handling', () => {
    it('Escape closes dialog', async () => {
      const onClose = vi.fn();
      render(
        <ConfirmDialog
          isOpen
          onClose={onClose}
          onConfirm={vi.fn()}
          title="Escape Test"
          message="Press Escape"
        />
      );

      await vi.runAllTimersAsync();

      await userEvent.keyboard('{Escape}');

      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('Escape does not close during loading', async () => {
      let resolvePromise: () => void;
      const asyncConfirm = vi.fn(
        () =>
          new Promise<void>((resolve) => {
            resolvePromise = resolve;
          })
      );
      const onClose = vi.fn();

      render(
        <ConfirmDialog
          isOpen
          onClose={onClose}
          onConfirm={asyncConfirm}
          title="Escape During Loading"
          message="Cannot escape during loading"
        />
      );

      await vi.runAllTimersAsync();

      await userEvent.click(screen.getByRole('button', { name: 'Confirm' }));

      // Try to escape during loading
      await userEvent.keyboard('{Escape}');

      expect(onClose).not.toHaveBeenCalled();

      // Resolve to clean up
      resolvePromise!();
      await vi.runAllTimersAsync();
    });
  });

  describe('accessibility', () => {
    it('uses alertdialog role', async () => {
      render(
        <ConfirmDialog
          isOpen
          onClose={vi.fn()}
          onConfirm={vi.fn()}
          title="Alertdialog Test"
          message="Has alertdialog role?"
        />
      );

      await vi.runAllTimersAsync();

      const alertDialog = getAlertDialog();
      expect(alertDialog).toBeInTheDocument();
      expect(alertDialog).toHaveAttribute('role', 'alertdialog');
    });

    it('has aria-modal attribute', async () => {
      render(
        <ConfirmDialog
          isOpen
          onClose={vi.fn()}
          onConfirm={vi.fn()}
          title="Modal Test"
          message="Has aria-modal?"
        />
      );

      await vi.runAllTimersAsync();

      const alertDialog = getAlertDialog();
      expect(alertDialog).toHaveAttribute('aria-modal', 'true');
    });

    it('message has aria-describedby', async () => {
      render(
        <ConfirmDialog
          isOpen
          onClose={vi.fn()}
          onConfirm={vi.fn()}
          title="Describedby Test"
          message="This message should be described."
        />
      );

      await vi.runAllTimersAsync();

      const alertDialog = getAlertDialog();
      const describedBy = alertDialog?.getAttribute('aria-describedby');
      expect(describedBy).toBeTruthy();

      const messageElement = document.getElementById(describedBy!);
      expect(messageElement).toHaveTextContent('This message should be described.');
    });

    it('ConfirmDialog has accessible focus ring', async () => {
      render(
        <ConfirmDialog
          isOpen
          onClose={vi.fn()}
          onConfirm={vi.fn()}
          title="Accessible Dialog"
          message="This dialog should be accessible."
          variant="danger"
        />
      );

      await vi.runAllTimersAsync();

      const cancelButton = screen.getByRole('button', { name: 'Cancel' });
      expect(cancelButton).toHaveClass('focus-visible:ring-2');
    });
  });

  describe('ReactNode message support', () => {
    it('accepts ReactNode as message', async () => {
      render(
        <ConfirmDialog
          isOpen
          onClose={vi.fn()}
          onConfirm={vi.fn()}
          title="Rich Message"
          message={
            <div>
              <strong>Warning:</strong> This action is <em>irreversible</em>.
            </div>
          }
        />
      );

      await vi.runAllTimersAsync();

      expect(screen.getByText('Warning:')).toBeInTheDocument();
      expect(screen.getByText(/irreversible/)).toBeInTheDocument();
    });
  });

  describe('className support', () => {
    it('accepts custom className', async () => {
      render(
        <ConfirmDialog
          isOpen
          onClose={vi.fn()}
          onConfirm={vi.fn()}
          title="Custom Class"
          message="Has custom class?"
          className="my-custom-dialog"
        />
      );

      await vi.runAllTimersAsync();

      const dialog = document.querySelector('[role="dialog"]');
      expect(dialog).toHaveClass('my-custom-dialog');
    });
  });
});

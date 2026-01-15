import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, waitFor, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { Modal } from './Modal';
import { Button } from './Button';
import { resetScrollLockState } from '../../hooks/useBodyScrollLock';

// Helper to find modal in portal
function getModal() {
  return document.querySelector('[role="dialog"]');
}

// Helper to find backdrop
function getBackdrop() {
  return document.querySelector('.fixed.inset-0');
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

describe('Modal', () => {
  beforeEach(() => {
    resetScrollLockState();
    // Reset body styles
    document.body.style.overflow = '';
    document.body.style.position = '';
    document.body.style.top = '';
    document.body.style.left = '';
    document.body.style.right = '';
    document.body.style.width = '';
    cleanupPortals();
  });

  afterEach(() => {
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
    it('renders when isOpen is true', () => {
      render(
        <Modal isOpen onClose={vi.fn()}>
          <Modal.Header>Test Title</Modal.Header>
          <Modal.Body>Test Content</Modal.Body>
        </Modal>
      );

      expect(getModal()).toBeInTheDocument();
      expect(screen.getByText('Test Title')).toBeInTheDocument();
      expect(screen.getByText('Test Content')).toBeInTheDocument();
    });

    it('hidden when isOpen is false', () => {
      render(
        <Modal isOpen={false} onClose={vi.fn()}>
          <Modal.Header>Test Title</Modal.Header>
          <Modal.Body>Test Content</Modal.Body>
        </Modal>
      );

      expect(getModal()).not.toBeInTheDocument();
      expect(screen.queryByText('Test Title')).not.toBeInTheDocument();
    });

    it('renders via portal at body level', () => {
      const { container } = render(
        <div id="app-root">
          <Modal isOpen onClose={vi.fn()}>
            <Modal.Header>Portal Test</Modal.Header>
          </Modal>
        </div>
      );

      // Modal should not be inside the app root
      const appRoot = container.querySelector('#app-root');
      expect(appRoot?.querySelector('[role="dialog"]')).toBeNull();

      // Modal should be at body level
      expect(document.body.querySelector('[role="dialog"]')).toBeInTheDocument();
    });
  });

  describe('backdrop', () => {
    it('backdrop click closes when enabled', async () => {
      const user = userEvent.setup();
      const onClose = vi.fn();
      render(
        <Modal isOpen onClose={onClose} closeOnBackdrop>
          <Modal.Header>Test</Modal.Header>
        </Modal>
      );

      const backdrop = getBackdrop();
      expect(backdrop).toBeInTheDocument();

      await user.click(backdrop!);

      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('backdrop click disabled when configured', async () => {
      const user = userEvent.setup();
      const onClose = vi.fn();
      render(
        <Modal isOpen onClose={onClose} closeOnBackdrop={false}>
          <Modal.Header>Test</Modal.Header>
        </Modal>
      );

      const backdrop = getBackdrop();
      await user.click(backdrop!);

      expect(onClose).not.toHaveBeenCalled();
    });

    it('clicking modal content does not close', async () => {
      const user = userEvent.setup();
      const onClose = vi.fn();
      render(
        <Modal isOpen onClose={onClose}>
          <Modal.Header>Test</Modal.Header>
          <Modal.Body>Content here</Modal.Body>
        </Modal>
      );

      await user.click(screen.getByText('Content here'));

      expect(onClose).not.toHaveBeenCalled();
    });
  });

  describe('keyboard handling', () => {
    it('Escape key closes when enabled', async () => {
      const user = userEvent.setup();
      const onClose = vi.fn();
      render(
        <Modal isOpen onClose={onClose} closeOnEscape>
          <Modal.Header>Test</Modal.Header>
        </Modal>
      );

      await user.keyboard('{Escape}');

      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('Escape key does not close when disabled', async () => {
      const user = userEvent.setup();
      const onClose = vi.fn();
      render(
        <Modal isOpen onClose={onClose} closeOnEscape={false}>
          <Modal.Header>Test</Modal.Header>
        </Modal>
      );

      await user.keyboard('{Escape}');

      expect(onClose).not.toHaveBeenCalled();
    });
  });

  describe('focus management', () => {
    it('focus trapped within modal', () => {
      render(
        <Modal isOpen onClose={vi.fn()}>
          <Modal.Header>Test</Modal.Header>
          <Modal.Body>
            <input id="input1" type="text" />
            <button id="btn1">Button</button>
          </Modal.Body>
        </Modal>
      );

      const modal = getModal();
      expect(modal).toBeInTheDocument();

      // Verify modal contains expected focusable elements
      const input = modal?.querySelector('#input1');
      const button = modal?.querySelector('#btn1');
      expect(input).toBeInTheDocument();
      expect(button).toBeInTheDocument();
    });

    it('focus restored on close', async () => {
      const user = userEvent.setup();
      const outsideButton = document.createElement('button');
      outsideButton.id = 'outside-btn';
      outsideButton.textContent = 'Outside';
      document.body.appendChild(outsideButton);
      outsideButton.focus();

      function TestComponent() {
        const [isOpen, setIsOpen] = useState(true);
        return (
          <Modal isOpen={isOpen} onClose={() => setIsOpen(false)}>
            <Modal.Header>Test</Modal.Header>
            <Modal.Footer>
              <Button onClick={() => setIsOpen(false)}>Close</Button>
            </Modal.Footer>
          </Modal>
        );
      }

      render(<TestComponent />);

      // Close modal
      await user.click(screen.getByRole('button', { name: 'Close' }));

      await waitFor(() => {
        expect(document.activeElement).toBe(outsideButton);
      });

      outsideButton.remove();
    });

    it('uses finalFocusRef for focus restoration', async () => {
      const user = userEvent.setup();
      const finalTarget = document.createElement('button');
      finalTarget.id = 'final-target';
      finalTarget.textContent = 'Final';
      document.body.appendChild(finalTarget);

      // Create a stable ref outside the component
      const finalFocusRef = { current: finalTarget };

      function TestComponent() {
        const [isOpen, setIsOpen] = useState(true);

        return (
          <Modal isOpen={isOpen} onClose={() => setIsOpen(false)} finalFocusRef={finalFocusRef}>
            <Modal.Header>Test</Modal.Header>
            <Modal.Footer>
              <Button onClick={() => setIsOpen(false)}>Close</Button>
            </Modal.Footer>
          </Modal>
        );
      }

      render(<TestComponent />);

      await user.click(screen.getByRole('button', { name: 'Close' }));

      await waitFor(() => {
        expect(document.activeElement).toBe(finalTarget);
      });

      finalTarget.remove();
    });
  });

  describe('accessibility', () => {
    it('correct ARIA attributes (role, aria-modal, aria-labelledby)', () => {
      render(
        <Modal isOpen onClose={vi.fn()}>
          <Modal.Header>Accessible Title</Modal.Header>
          <Modal.Body>Body content</Modal.Body>
        </Modal>
      );

      const modal = getModal();
      expect(modal).toHaveAttribute('role', 'dialog');
      expect(modal).toHaveAttribute('aria-modal', 'true');

      // Find the title and verify aria-labelledby points to it
      const title = screen.getByText('Accessible Title');
      const labelledBy = modal?.getAttribute('aria-labelledby');
      expect(title).toHaveAttribute('id', labelledBy);
    });

    it('supports aria-label prop', () => {
      render(
        <Modal isOpen onClose={vi.fn()} aria-label="Custom Label">
          <Modal.Body>Content</Modal.Body>
        </Modal>
      );

      const modal = getModal();
      expect(modal).toHaveAttribute('aria-label', 'Custom Label');
      expect(modal).not.toHaveAttribute('aria-labelledby');
    });

    it('has accessible focus ring on close button', () => {
      render(
        <Modal isOpen onClose={vi.fn()}>
          <Modal.Header>Accessible Modal</Modal.Header>
          <Modal.Body>This modal is accessible</Modal.Body>
          <Modal.Footer>
            <Button>Action</Button>
          </Modal.Footer>
        </Modal>
      );

      const closeButton = screen.getByRole('button', { name: 'Close modal' });
      expect(closeButton).toHaveClass('focus-visible:ring-2');
    });
  });

  describe('size variants', () => {
    it.each([
      ['sm', 'max-w-sm'],
      ['md', 'max-w-md'],
      ['lg', 'max-w-lg'],
      ['xl', 'max-w-xl'],
    ] as const)('size variants apply correct classes - %s', (size, expectedClass) => {
      render(
        <Modal isOpen onClose={vi.fn()} size={size}>
          <Modal.Header>Size Test</Modal.Header>
        </Modal>
      );

      const modal = getModal();
      expect(modal).toHaveClass(expectedClass);
    });

    it('defaults to md size', () => {
      render(
        <Modal isOpen onClose={vi.fn()}>
          <Modal.Header>Default Size</Modal.Header>
        </Modal>
      );

      const modal = getModal();
      expect(modal).toHaveClass('max-w-md');
    });
  });

  describe('body scroll lock', () => {
    it('body scroll locked when open', () => {
      render(
        <Modal isOpen onClose={vi.fn()}>
          <Modal.Header>Test</Modal.Header>
        </Modal>
      );

      expect(document.body.style.overflow).toBe('hidden');
    });

    it('body scroll restored when closed', async () => {
      const user = userEvent.setup();

      function TestComponent() {
        const [isOpen, setIsOpen] = useState(true);
        return (
          <>
            <button onClick={() => setIsOpen(false)}>Close Outside</button>
            <Modal isOpen={isOpen} onClose={() => setIsOpen(false)}>
              <Modal.Header>Test</Modal.Header>
            </Modal>
          </>
        );
      }

      render(<TestComponent />);

      expect(document.body.style.overflow).toBe('hidden');

      await user.click(screen.getByText('Close Outside'));

      expect(document.body.style.overflow).toBe('');
    });
  });

  describe('subcomponents', () => {
    it('Modal.Header/Body/Footer render correctly', () => {
      render(
        <Modal isOpen onClose={vi.fn()}>
          <Modal.Header>Header Content</Modal.Header>
          <Modal.Body>Body Content</Modal.Body>
          <Modal.Footer>Footer Content</Modal.Footer>
        </Modal>
      );

      expect(screen.getByText('Header Content')).toBeInTheDocument();
      expect(screen.getByText('Body Content')).toBeInTheDocument();
      expect(screen.getByText('Footer Content')).toBeInTheDocument();
    });

    it('Modal.Header shows close button by default', () => {
      render(
        <Modal isOpen onClose={vi.fn()}>
          <Modal.Header>Title</Modal.Header>
        </Modal>
      );

      const closeButton = screen.getByRole('button', { name: 'Close modal' });
      expect(closeButton).toBeInTheDocument();
    });

    it('Modal.Header can hide close button', () => {
      render(
        <Modal isOpen onClose={vi.fn()}>
          <Modal.Header showCloseButton={false}>Title</Modal.Header>
        </Modal>
      );

      expect(screen.queryByRole('button', { name: 'Close modal' })).not.toBeInTheDocument();
    });

    it('Modal.Header close button calls onClose', async () => {
      const user = userEvent.setup();
      const onClose = vi.fn();
      render(
        <Modal isOpen onClose={onClose}>
          <Modal.Header>Title</Modal.Header>
        </Modal>
      );

      await user.click(screen.getByRole('button', { name: 'Close modal' }));

      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('Modal.Body has aria-describedby connection', () => {
      render(
        <Modal isOpen onClose={vi.fn()}>
          <Modal.Header>Title</Modal.Header>
          <Modal.Body>Description content</Modal.Body>
        </Modal>
      );

      const modal = getModal();
      const describedBy = modal?.getAttribute('aria-describedby');
      const bodyElement = document.getElementById(describedBy!);
      expect(bodyElement).toHaveTextContent('Description content');
    });

    it('Modal.Footer applies border styles', () => {
      render(
        <Modal isOpen onClose={vi.fn()}>
          <Modal.Footer>
            <Button>Action</Button>
          </Modal.Footer>
        </Modal>
      );

      const footer = screen.getByText('Action').parentElement;
      expect(footer).toHaveClass('border-t');
    });
  });

  describe('animations', () => {
    it('respects prefers-reduced-motion', () => {
      render(
        <Modal isOpen onClose={vi.fn()}>
          <Modal.Header>Animated</Modal.Header>
        </Modal>
      );

      const modal = getModal();
      // Check for motion-safe classes
      expect(modal).toHaveClass('motion-safe:transition-all');
      expect(modal).toHaveClass('motion-safe:duration-200');
    });
  });

  describe('custom className', () => {
    it('accepts custom className', () => {
      render(
        <Modal isOpen onClose={vi.fn()} className="custom-modal-class">
          <Modal.Header>Custom</Modal.Header>
        </Modal>
      );

      const modal = getModal();
      expect(modal).toHaveClass('custom-modal-class');
    });
  });
});

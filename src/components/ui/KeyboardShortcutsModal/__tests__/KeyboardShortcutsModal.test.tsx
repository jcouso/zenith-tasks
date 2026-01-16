// src/components/ui/KeyboardShortcutsModal/__tests__/KeyboardShortcutsModal.test.tsx

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { KeyboardShortcutsModal } from '../KeyboardShortcutsModal';

// Mock navigator for platform detection
const mockMacNavigator = {
  userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
};

describe('KeyboardShortcutsModal', () => {
  beforeEach(() => {
    vi.stubGlobal('navigator', mockMacNavigator);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe('rendering', () => {
    it('renders when isOpen is true', () => {
      render(<KeyboardShortcutsModal isOpen={true} onClose={vi.fn()} />);

      expect(screen.getByRole('dialog')).toBeInTheDocument();
      expect(screen.getByText('Keyboard Shortcuts')).toBeInTheDocument();
    });

    it('does not render when isOpen is false', () => {
      render(<KeyboardShortcutsModal isOpen={false} onClose={vi.fn()} />);

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('displays all categories', () => {
      render(<KeyboardShortcutsModal isOpen={true} onClose={vi.fn()} />);

      expect(screen.getByText('Navigation')).toBeInTheDocument();
      expect(screen.getByText('Actions')).toBeInTheDocument();
      expect(screen.getByText('Views')).toBeInTheDocument();
      expect(screen.getByText('Search & Commands')).toBeInTheDocument();
    });

    it('displays search input', () => {
      render(<KeyboardShortcutsModal isOpen={true} onClose={vi.fn()} />);

      expect(screen.getByPlaceholderText('Search shortcuts...')).toBeInTheDocument();
    });

    it('displays footer hint', () => {
      render(<KeyboardShortcutsModal isOpen={true} onClose={vi.fn()} />);

      expect(screen.getByText(/Press/)).toBeInTheDocument();
      // Use getAllByText since ? appears multiple times (in shortcuts list and footer)
      expect(screen.getAllByText('?').length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText(/to toggle this panel/)).toBeInTheDocument();
    });
  });

  describe('search functionality', () => {
    it('filters shortcuts when typing in search', async () => {
      const user = userEvent.setup();
      render(<KeyboardShortcutsModal isOpen={true} onClose={vi.fn()} />);

      const searchInput = screen.getByPlaceholderText('Search shortcuts...');
      await user.type(searchInput, 'delete');

      // Should show delete shortcut
      expect(screen.getByText('Delete selected task')).toBeInTheDocument();

      // Should hide unrelated shortcuts
      expect(screen.queryByText('Move selection down')).not.toBeInTheDocument();
    });

    it('shows no results message when no matches', async () => {
      const user = userEvent.setup();
      render(<KeyboardShortcutsModal isOpen={true} onClose={vi.fn()} />);

      const searchInput = screen.getByPlaceholderText('Search shortcuts...');
      await user.type(searchInput, 'xyznonexistent');

      expect(screen.getByText(/No shortcuts found for "xyznonexistent"/)).toBeInTheDocument();
    });

    it('shows clear search button when there is a query', async () => {
      const user = userEvent.setup();
      render(<KeyboardShortcutsModal isOpen={true} onClose={vi.fn()} />);

      const searchInput = screen.getByPlaceholderText('Search shortcuts...');
      await user.type(searchInput, 'navigation');

      // There should be a clear button with text "Clear" (aria-label is "Clear search")
      expect(screen.getByLabelText('Clear search')).toBeInTheDocument();
    });

    it('clears search when clear button is clicked', async () => {
      const user = userEvent.setup();
      render(<KeyboardShortcutsModal isOpen={true} onClose={vi.fn()} />);

      const searchInput = screen.getByPlaceholderText('Search shortcuts...');
      await user.type(searchInput, 'navigation');

      const clearButton = screen.getByLabelText('Clear search');
      await user.click(clearButton);

      expect(searchInput).toHaveValue('');
      // All categories should be visible again
      expect(screen.getByText('Navigation')).toBeInTheDocument();
    });

    it('hides categories with no matching shortcuts', async () => {
      const user = userEvent.setup();
      render(<KeyboardShortcutsModal isOpen={true} onClose={vi.fn()} />);

      const searchInput = screen.getByPlaceholderText('Search shortcuts...');
      // Search for something only in search-commands category
      await user.type(searchInput, 'palette');

      expect(screen.getByText('Search & Commands')).toBeInTheDocument();
      // Other categories should not be visible
      expect(screen.queryByText('Navigation')).not.toBeInTheDocument();
      expect(screen.queryByText('Actions')).not.toBeInTheDocument();
    });
  });

  describe('focus management', () => {
    it('focuses search input when modal opens', async () => {
      render(<KeyboardShortcutsModal isOpen={true} onClose={vi.fn()} />);

      await waitFor(() => {
        expect(screen.getByPlaceholderText('Search shortcuts...')).toHaveFocus();
      });
    });

    it('clears search query when modal closes and reopens', () => {
      const { rerender } = render(<KeyboardShortcutsModal isOpen={true} onClose={vi.fn()} />);

      const searchInput = screen.getByPlaceholderText('Search shortcuts...');
      fireEvent.change(searchInput, { target: { value: 'test' } });
      expect(searchInput).toHaveValue('test');

      // Close modal
      rerender(<KeyboardShortcutsModal isOpen={false} onClose={vi.fn()} />);

      // Reopen modal
      rerender(<KeyboardShortcutsModal isOpen={true} onClose={vi.fn()} />);

      // Search should be cleared
      expect(screen.getByPlaceholderText('Search shortcuts...')).toHaveValue('');
    });
  });

  describe('close behavior', () => {
    it('calls onClose when close button is clicked', async () => {
      const onClose = vi.fn();
      const user = userEvent.setup();
      render(<KeyboardShortcutsModal isOpen={true} onClose={onClose} />);

      const closeButton = screen.getByRole('button', { name: 'Close modal' });
      await user.click(closeButton);

      expect(onClose).toHaveBeenCalled();
    });

    it('calls onClose when Escape is pressed', () => {
      const onClose = vi.fn();
      render(<KeyboardShortcutsModal isOpen={true} onClose={onClose} />);

      fireEvent.keyDown(document, { key: 'Escape' });

      expect(onClose).toHaveBeenCalled();
    });

    it('calls onClose when backdrop is clicked', () => {
      const onClose = vi.fn();
      render(<KeyboardShortcutsModal isOpen={true} onClose={onClose} />);

      // Click on the backdrop (the element with onClick that checks currentTarget)
      const backdrop = document.querySelector('[data-modal-portal] > div');
      if (backdrop) {
        fireEvent.click(backdrop);
      }

      expect(onClose).toHaveBeenCalled();
    });
  });

  describe('accessibility', () => {
    it('has role="dialog"', () => {
      render(<KeyboardShortcutsModal isOpen={true} onClose={vi.fn()} />);

      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });

    it('has aria-modal="true"', () => {
      render(<KeyboardShortcutsModal isOpen={true} onClose={vi.fn()} />);

      expect(screen.getByRole('dialog')).toHaveAttribute('aria-modal', 'true');
    });

    it('search input has accessible label', () => {
      render(<KeyboardShortcutsModal isOpen={true} onClose={vi.fn()} />);

      expect(screen.getByLabelText('Search keyboard shortcuts')).toBeInTheDocument();
    });
  });

  describe('shortcut display', () => {
    it('displays navigation shortcuts', () => {
      render(<KeyboardShortcutsModal isOpen={true} onClose={vi.fn()} />);

      expect(screen.getByText('Move selection down')).toBeInTheDocument();
      expect(screen.getByText('Move selection up')).toBeInTheDocument();
    });

    it('displays action shortcuts', () => {
      render(<KeyboardShortcutsModal isOpen={true} onClose={vi.fn()} />);

      expect(screen.getByText('Toggle task completion')).toBeInTheDocument();
      expect(screen.getByText('Delete selected task')).toBeInTheDocument();
    });

    it('displays view shortcuts', () => {
      render(<KeyboardShortcutsModal isOpen={true} onClose={vi.fn()} />);

      expect(screen.getByText('Move to Today')).toBeInTheDocument();
      expect(screen.getByText('Move to Someday')).toBeInTheDocument();
      expect(screen.getByText('Move to Inbox')).toBeInTheDocument();
    });

    it('displays search & commands shortcuts', () => {
      render(<KeyboardShortcutsModal isOpen={true} onClose={vi.fn()} />);

      expect(screen.getByText('Focus search')).toBeInTheDocument();
      expect(screen.getByText('Show keyboard shortcuts')).toBeInTheDocument();
      expect(screen.getByText('Open command palette')).toBeInTheDocument();
    });
  });
});

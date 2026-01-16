// src/components/ui/KeyboardShortcutsModal/KeyboardShortcutsModal.tsx

import { useRef, useState, useEffect, useCallback } from 'react';
import { Search } from 'lucide-react';
import { cn } from '@/lib/cn';
import { Modal } from '../Modal';
import { Input } from '../Input';
import { Icon } from '../Icon';
import { ShortcutCategory } from './ShortcutCategory';
import { useShortcutFilter } from './useShortcutFilter';

export interface KeyboardShortcutsModalProps {
  /** Whether the modal is open */
  isOpen: boolean;
  /** Callback when modal should close */
  onClose: () => void;
}

/**
 * Modal displaying all available keyboard shortcuts.
 * Features:
 * - Grouped by category (navigation, actions, views, search & commands)
 * - Search/filter functionality
 * - Respects prefers-reduced-motion
 * - Full keyboard navigation support
 */
export function KeyboardShortcutsModal({ isOpen, onClose }: KeyboardShortcutsModalProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const { byCategory, categories, hasResults } = useShortcutFilter(searchQuery);

  // Capture focus before opening and restore on close
  useEffect(() => {
    if (!isOpen) return;

    // Capture the currently focused element
    previousFocusRef.current = document.activeElement as HTMLElement | null;

    // Focus search input after modal opens
    const frame = requestAnimationFrame(() => {
      searchInputRef.current?.focus();
    });

    return () => {
      cancelAnimationFrame(frame);
      // Restore focus on close only if element is still connected to DOM
      if (previousFocusRef.current?.isConnected) {
        previousFocusRef.current.focus();
      }
      // Clear search query when closing
      setSearchQuery('');
    };
  }, [isOpen]);

  // Handle search input change
  const handleSearchChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
  }, []);

  // Clear search
  const handleClearSearch = useCallback(() => {
    setSearchQuery('');
    searchInputRef.current?.focus();
  }, []);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="lg"
      closeOnEscape={true}
      closeOnBackdrop={true}
      aria-label="Keyboard shortcuts"
    >
      <Modal.Header showCloseButton={true}>Keyboard Shortcuts</Modal.Header>
      <Modal.Body className="p-0">
        {/* Search input */}
        <div className="px-6 py-3 border-b border-surface-tertiary">
          <div className="relative">
            <Icon
              icon={Search}
              size="sm"
              className="absolute left-3 top-1/2 -translate-y-1/2 text-content-muted pointer-events-none"
            />
            <Input
              ref={searchInputRef}
              type="text"
              placeholder="Search shortcuts..."
              value={searchQuery}
              onChange={handleSearchChange}
              className="pl-9 pr-8"
              aria-label="Search keyboard shortcuts"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={handleClearSearch}
                className={cn(
                  'absolute right-2 top-1/2 -translate-y-1/2',
                  'text-content-muted hover:text-content-primary',
                  'text-xs font-medium',
                  'focus:outline-none focus:ring-2 focus:ring-accent focus:ring-offset-1 rounded'
                )}
                aria-label="Clear search"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Shortcuts list */}
        <div className="px-6 py-4 max-h-[60vh] overflow-y-auto">
          {hasResults ? (
            <div className="space-y-6">
              {categories.map((category) => (
                <ShortcutCategory
                  key={category}
                  category={category}
                  shortcuts={byCategory[category]}
                />
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <p className="text-content-muted text-sm">No shortcuts found for "{searchQuery}"</p>
              <button
                type="button"
                onClick={handleClearSearch}
                className="mt-2 text-accent text-sm hover:underline focus:outline-none focus:ring-2 focus:ring-accent focus:ring-offset-2 rounded"
              >
                Clear search
              </button>
            </div>
          )}
        </div>
      </Modal.Body>
      <Modal.Footer className="border-t border-surface-tertiary justify-center">
        <p className="text-xs text-content-muted">
          Press{' '}
          <kbd className="px-1.5 py-0.5 text-xs font-mono bg-surface-secondary rounded border border-surface-tertiary">
            ?
          </kbd>{' '}
          to toggle this panel
        </p>
      </Modal.Footer>
    </Modal>
  );
}

KeyboardShortcutsModal.displayName = 'KeyboardShortcutsModal';

// src/components/ui/CommandPalette.tsx

import { useEffect, useRef, useCallback, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { Search, Command as CommandIcon, Clock, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/cn';
import { useCommandPalette, type CommandSearchResult } from '@/hooks/useCommandPalette';
import { useBodyScrollLock } from '@/hooks/useBodyScrollLock';
import { useFocusTrap } from '@/hooks/useFocusTrap';
import { useAnnounce } from '@/hooks/useAnnounce';
import { highlightMatches } from '@/lib/utils/fuzzySearch';
import { Icon } from './Icon';
import { type CommandCategory } from '@/types/command';

/**
 * Command Palette component - A fuzzy searchable command interface.
 *
 * Features:
 * - Fuzzy search through commands
 * - Keyboard navigation (Arrow keys, Enter, Escape)
 * - Recent commands history
 * - Accessible with ARIA attributes
 * - Focus trap and scroll lock
 */
export function CommandPalette() {
  const {
    isOpen,
    query,
    setQuery,
    results,
    selectedIndex,
    setSelectedIndex,
    close,
    executeSelected,
    executeCommand,
    recentCommands,
    listId,
    availableCommands,
  } = useCommandPalette();

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const previousActiveElementRef = useRef<HTMLElement | null>(null);
  const { announce } = useAnnounce();

  // Lock body scroll when open
  useBodyScrollLock(isOpen);

  // Focus trap
  useFocusTrap(containerRef, {
    isActive: isOpen,
  });

  // Store previous active element on open
  useEffect(() => {
    if (isOpen) {
      previousActiveElementRef.current = document.activeElement as HTMLElement;
      // Focus input after a brief delay to ensure portal is mounted
      requestAnimationFrame(() => {
        inputRef.current?.focus();
      });
    }
  }, [isOpen]);

  // Restore focus on close
  useEffect(() => {
    if (!isOpen && previousActiveElementRef.current) {
      previousActiveElementRef.current.focus();
      previousActiveElementRef.current = null;
    }
  }, [isOpen]);

  // Announce results count
  useEffect(() => {
    if (isOpen && query.length > 0) {
      const count = results.length;
      const message =
        count === 0
          ? 'No commands found'
          : `${String(count)} command${count === 1 ? '' : 's'} found`;
      announce(message, 'polite');
    }
  }, [isOpen, query, results.length, announce]);

  // Handle keyboard navigation
  const handleKeyDown = useCallback(
    (e: ReactKeyboardEvent<HTMLDivElement>) => {
      switch (e.key) {
        case 'ArrowDown':
          e.preventDefault();
          e.stopPropagation();
          if (results.length > 0) {
            setSelectedIndex(selectedIndex < results.length - 1 ? selectedIndex + 1 : 0);
          }
          break;

        case 'ArrowUp':
          e.preventDefault();
          e.stopPropagation();
          if (results.length > 0) {
            setSelectedIndex(selectedIndex > 0 ? selectedIndex - 1 : results.length - 1);
          }
          break;

        case 'Enter':
          e.preventDefault();
          e.stopPropagation();
          void executeSelected();
          break;

        case 'Escape':
          e.preventDefault();
          e.stopPropagation();
          close();
          break;
      }
    },
    [results.length, selectedIndex, setSelectedIndex, executeSelected, close]
  );

  // Handle backdrop click
  const handleBackdropClick = useCallback(
    (e: React.MouseEvent) => {
      if (e.target === e.currentTarget) {
        e.stopPropagation();
        close();
      }
    },
    [close]
  );

  // Determine what to show
  const showRecentCommands = query.trim() === '' && recentCommands.length > 0;
  const showAllCommands = query.trim() === '' && recentCommands.length === 0;
  const showSearchResults = query.trim() !== '';
  const showEmpty = showSearchResults && results.length === 0;

  // Get display items (flat list for keyboard navigation, but we'll render with categories)
  const displayItems = showSearchResults
    ? results
    : showRecentCommands
      ? recentCommands.map((cmd) => ({ command: cmd, score: 0, matches: [] }))
      : showAllCommands
        ? availableCommands.map((cmd) => ({ command: cmd, score: 0, matches: [] }))
        : [];

  // SSR guard
  if (typeof document === 'undefined') {
    return null;
  }

  if (!isOpen) {
    return null;
  }

  return createPortal(
    <div data-command-palette-portal>
      {/* Backdrop */}
      {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions */}
      <div
        className={cn(
          'fixed inset-0 z-50 flex items-start justify-center pt-[15vh]',
          'bg-black/50 backdrop-blur-sm',
          'motion-safe:animate-fade-in'
        )}
        onClick={handleBackdropClick}
      >
        {/* Command Palette Container */}
        {/* eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions */}
        <div
          ref={containerRef}
          role="dialog"
          aria-modal="true"
          aria-label="Command palette"
          onKeyDown={handleKeyDown}
          className={cn(
            'w-full max-w-lg mx-4',
            'bg-surface-primary rounded-xl shadow-2xl',
            'border border-surface-tertiary',
            'overflow-hidden',
            'motion-safe:animate-slide-up'
          )}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Search Input */}
          <div className="flex items-center gap-3 px-4 py-3 border-b border-surface-tertiary">
            <Icon icon={Search} size="sm" className="text-content-muted flex-shrink-0" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search commands..."
              className={cn(
                'flex-1 bg-transparent text-content-primary placeholder:text-content-muted',
                'focus:outline-none text-base'
              )}
              aria-controls={listId}
              aria-activedescendant={
                selectedIndex >= 0 && displayItems.length > 0
                  ? `command-item-${String(selectedIndex)}`
                  : undefined
              }
              aria-autocomplete="list"
              aria-expanded="true"
              role="combobox"
            />
            <kbd className="hidden sm:flex items-center gap-1 px-2 py-1 text-xs text-content-muted bg-surface-secondary rounded border border-surface-tertiary">
              <span>esc</span>
            </kbd>
          </div>

          {/* Results List */}
          <div
            id={listId}
            role="listbox"
            aria-label="Commands"
            className="max-h-[60vh] overflow-y-auto"
          >
            {/* Recent Commands Header */}
            {showRecentCommands && (
              <div className="px-4 py-2 text-xs font-medium text-content-muted uppercase tracking-wider flex items-center gap-2">
                <Icon icon={Clock} size="sm" />
                Recent Commands
              </div>
            )}

            {/* All Commands Header */}
            {showAllCommands && (
              <div className="px-4 py-2 text-xs font-medium text-content-muted uppercase tracking-wider flex items-center gap-2">
                <Icon icon={CommandIcon} size="sm" />
                All Commands
              </div>
            )}

            {/* Empty State */}
            {showEmpty && (
              <div className="px-4 py-8 text-center text-content-secondary">
                <p>No commands found for &quot;{query}&quot;</p>
                <p className="text-sm text-content-muted mt-1">Try a different search term</p>
              </div>
            )}

            {/* Command Items */}
            {displayItems.map((item, index) => (
              <CommandPaletteItem
                key={item.command.id}
                result={item}
                index={index}
                isSelected={selectedIndex === index}
                onSelect={() => void executeCommand(index)}
                onHover={() => setSelectedIndex(index)}
              />
            ))}

            {/* Keyboard Shortcuts Hint */}
            {displayItems.length > 0 && (
              <div className="flex items-center justify-between px-4 py-2 text-xs text-content-muted border-t border-surface-tertiary bg-surface-secondary">
                <div className="flex items-center gap-4">
                  <span className="flex items-center gap-1">
                    <kbd className="px-1.5 py-0.5 bg-surface-primary rounded border border-surface-tertiary">
                      ↑
                    </kbd>
                    <kbd className="px-1.5 py-0.5 bg-surface-primary rounded border border-surface-tertiary">
                      ↓
                    </kbd>
                    <span className="ml-1">navigate</span>
                  </span>
                  <span className="flex items-center gap-1">
                    <kbd className="px-1.5 py-0.5 bg-surface-primary rounded border border-surface-tertiary">
                      ↵
                    </kbd>
                    <span className="ml-1">select</span>
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}

CommandPalette.displayName = 'CommandPalette';

/**
 * Props for CommandPaletteItem
 */
interface CommandPaletteItemProps {
  result: CommandSearchResult;
  index: number;
  isSelected: boolean;
  onSelect: () => void;
  onHover: () => void;
}

/**
 * Individual command item in the palette list.
 */
function CommandPaletteItem({
  result,
  index,
  isSelected,
  onSelect,
  onHover,
}: CommandPaletteItemProps) {
  const { command, matches } = result;

  // Highlight matched characters in the label
  const labelSegments = highlightMatches(command.label, matches);

  // Handle keyboard selection (Enter/Space)
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onSelect();
    }
  };

  return (
    <div
      id={`command-item-${String(index)}`}
      role="option"
      aria-selected={isSelected}
      tabIndex={isSelected ? 0 : -1}
      onClick={onSelect}
      onKeyDown={handleKeyDown}
      onMouseEnter={onHover}
      className={cn(
        'flex items-center justify-between px-4 py-3 cursor-pointer',
        'transition-colors duration-75',
        isSelected ? 'bg-accent/10 text-accent' : 'text-content-primary hover:bg-surface-secondary'
      )}
    >
      <div className="flex items-center gap-3 min-w-0">
        <div className="flex-shrink-0 w-5 h-5 flex items-center justify-center">
          {getCategoryIcon(command.category)}
        </div>
        <div className="min-w-0">
          <div className="font-medium truncate">
            {labelSegments.map((segment, i) =>
              segment.isMatch ? (
                <span key={i} className="text-accent font-semibold">
                  {segment.text}
                </span>
              ) : (
                <span key={i}>{segment.text}</span>
              )
            )}
          </div>
          {command.description && (
            <div className="text-sm text-content-secondary truncate">{command.description}</div>
          )}
        </div>
      </div>
      <div className="flex items-center gap-2 flex-shrink-0 ml-4">
        {command.shortcut && (
          <kbd className="px-2 py-0.5 text-xs bg-surface-secondary rounded border border-surface-tertiary text-content-muted">
            {command.shortcut}
          </kbd>
        )}
        <Icon icon={ChevronRight} size="sm" className="text-content-muted" />
      </div>
    </div>
  );
}

CommandPaletteItem.displayName = 'CommandPaletteItem';

/**
 * Get an icon for a command category.
 */
function getCategoryIcon(category: CommandCategory): React.ReactNode {
  // Using simple colored dots for category indication
  const colorMap: Record<CommandCategory, string> = {
    view: 'bg-blue-500',
    task: 'bg-green-500',
    settings: 'bg-purple-500',
    general: 'bg-amber-500',
  };

  return <div className={cn('w-2 h-2 rounded-full', colorMap[category])} aria-hidden="true" />;
}

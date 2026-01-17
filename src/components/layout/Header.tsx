// src/components/layout/Header.tsx

import { Menu, Search, Command } from 'lucide-react';
import { cn } from '@/lib/cn';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { useUIStore } from '@/stores/uiStore';
import { useViewStore } from '@/stores/viewStore';
import { useSidebarMode, useSidebarActions } from '@/hooks/useSidebarMode';
import { VIEW_META } from '@/config/viewRegistry';

export interface HeaderProps {
  /** Additional CSS classes */
  className?: string;
  /** Test ID for testing */
  'data-testid'?: string;
}

/**
 * Application header component.
 *
 * Features:
 * - Mobile menu toggle button (visible only on mobile)
 * - Current view title display
 * - Search button shortcut
 * - Command palette toggle button
 *
 * The header provides quick access to global actions and displays
 * context about the current view.
 */
export function Header({ className, 'data-testid': testId = 'header' }: HeaderProps) {
  const { isMobile } = useSidebarMode();
  const { openMobileSidebar } = useSidebarActions();

  // Current view for title display
  const currentView = useViewStore((state) => state.currentView);
  const viewMeta = VIEW_META[currentView];

  // UI actions
  const openCommandPalette = useUIStore((state) => state.openCommandPalette);
  const setView = useViewStore((state) => state.setView);

  // Handle search click - navigate to search view
  const handleSearchClick = () => {
    setView('search');
  };

  return (
    <header
      className={cn(
        'flex items-center justify-between h-14 px-4 border-b border-border bg-surface',
        className
      )}
      data-testid={testId}
    >
      {/* Left side - Mobile menu + View title */}
      <div className="flex items-center gap-3">
        {/* Mobile menu button */}
        {isMobile && (
          <Button
            variant="ghost"
            size="sm"
            onClick={openMobileSidebar}
            aria-label="Open navigation menu"
            data-testid="mobile-menu-button"
          >
            <Icon icon={Menu} size="md" />
          </Button>
        )}

        {/* View title - only shown on mobile since desktop has sidebar */}
        {isMobile && <h1 className="text-lg font-semibold text-text-primary">{viewMeta.label}</h1>}
      </div>

      {/* Right side - Actions */}
      <div className="flex items-center gap-2">
        {/* Search button */}
        <Button
          variant="ghost"
          size="sm"
          onClick={handleSearchClick}
          aria-label="Search tasks"
          data-testid="search-button"
        >
          <Icon icon={Search} size="md" />
          <span className="sr-only sm:not-sr-only sm:ml-2 text-sm text-text-secondary">/</span>
        </Button>

        {/* Command palette button */}
        <Button
          variant="ghost"
          size="sm"
          onClick={openCommandPalette}
          aria-label="Open command palette"
          data-testid="command-palette-button"
        >
          <Icon icon={Command} size="md" />
          <span className="sr-only sm:not-sr-only sm:ml-1 text-sm text-text-secondary">
            <kbd className="font-sans">⌘K</kbd>
          </span>
        </Button>
      </div>
    </header>
  );
}

Header.displayName = 'Header';

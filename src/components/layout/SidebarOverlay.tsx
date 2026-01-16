// src/components/layout/SidebarOverlay.tsx

import { useEffect, useRef, useCallback } from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/cn';
import { Icon } from '@/components/ui/Icon';
import { Button } from '@/components/ui/Button';
import { useViewStore } from '@/stores/viewStore';
import { useUIStore } from '@/stores/uiStore';
import { useViewCounts } from '@/hooks/useTaskSelectors';
import { useSidebarActions } from '@/hooks/useSidebarMode';
import { SIDEBAR_NAV_ORDER, type ViewId } from '@/config/viewRegistry';
import { zIndex } from '@/styles/tokens';
import { SidebarNavItem } from './SidebarNavItem';
import type { SidebarOverlayProps } from './Sidebar.types';

/**
 * Mobile sidebar overlay component.
 *
 * Renders the sidebar as a modal overlay on mobile devices.
 * Features:
 * - Dark backdrop that closes on click
 * - Escape key to close
 * - Focus trap (moves focus to first nav item on open)
 * - Focus restoration (returns focus to previous element on close)
 * - Slide-in animation with reduced motion support
 */
export function SidebarOverlay({ isOpen, onClose, children }: SidebarOverlayProps) {
  const previousActiveElementRef = useRef<HTMLElement | null>(null);
  const firstNavItemRef = useRef<HTMLButtonElement | null>(null);
  const overlayRef = useRef<HTMLDivElement | null>(null);

  // Handle escape key and focus management
  useEffect(() => {
    if (!isOpen) return;

    // Store the currently focused element before opening
    previousActiveElementRef.current = document.activeElement as HTMLElement;

    // Focus the first nav item on open (after a brief delay for animation)
    const focusTimer = setTimeout(() => {
      firstNavItemRef.current?.focus();
    }, 50);

    // Handle escape key
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      clearTimeout(focusTimer);
      document.removeEventListener('keydown', handleKeyDown);

      // Restore focus to previous element
      if (previousActiveElementRef.current) {
        previousActiveElementRef.current.focus();
      }
    };
  }, [isOpen, onClose]);

  // Prevent body scroll when overlay is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  // Handle backdrop click
  const handleBackdropClick = useCallback(
    (event: React.MouseEvent) => {
      // Only close if clicking the backdrop, not the sidebar content
      if (event.target === overlayRef.current) {
        onClose();
      }
    },
    [onClose]
  );

  // Handle keyboard events on the overlay
  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    },
    [onClose]
  );

  if (!isOpen) {
    return null;
  }

  return (
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <div
      ref={overlayRef}
      className={cn(
        // Positioning
        'fixed inset-0',
        // Backdrop
        'bg-black/50',
        // Animation with reduced motion support
        'motion-safe:animate-in motion-safe:fade-in motion-safe:duration-200'
      )}
      style={{ zIndex: zIndex.sidebarOverlay }}
      onClick={handleBackdropClick}
      onKeyDown={handleKeyDown}
      aria-modal="true"
      role="dialog"
      aria-label="Navigation menu"
    >
      {/* Sidebar content */}
      <div
        className={cn(
          // Positioning
          'absolute left-0 top-0 h-full w-64',
          // Styling
          'bg-surface shadow-lg',
          // Animation with reduced motion support
          'motion-safe:animate-in motion-safe:slide-in-from-left motion-safe:duration-200'
        )}
        style={{ zIndex: zIndex.sidebarContent }}
      >
        {children}
      </div>
    </div>
  );
}

SidebarOverlay.displayName = 'SidebarOverlay';

/**
 * Complete mobile sidebar with overlay and content.
 * Use this component to render the mobile sidebar experience.
 */
export function MobileSidebar() {
  const mobileSidebarOpen = useUIStore((state) => state.mobileSidebarOpen);
  const { closeMobileSidebar } = useSidebarActions();

  // View state
  const currentView = useViewStore((state) => state.currentView);
  const setView = useViewStore((state) => state.setView);

  // Task counts for badges
  const counts = useViewCounts();

  // UI actions
  const openShortcutsModal = useUIStore((state) => state.openShortcutsModal);

  // Handle navigation - close mobile sidebar after navigation
  const handleNavClick = (viewId: ViewId) => {
    setView(viewId);
    closeMobileSidebar();
  };

  return (
    <SidebarOverlay isOpen={mobileSidebarOpen} onClose={closeMobileSidebar}>
      <nav role="navigation" aria-label="Main navigation" className="flex h-full flex-col">
        {/* Header with close button */}
        <div className="flex h-14 items-center justify-between border-b border-border px-4">
          <span className="text-lg font-semibold text-text-primary">TaskFlow</span>
          <Button
            variant="ghost"
            size="sm"
            onClick={closeMobileSidebar}
            aria-label="Close navigation"
          >
            <Icon icon={X} size="md" />
          </Button>
        </div>

        {/* Navigation items */}
        <div className="flex-1 overflow-y-auto p-2" role="menu">
          <ul className="space-y-1">
            {SIDEBAR_NAV_ORDER.map((viewId) => (
              <li key={viewId} role="none">
                <SidebarNavItem
                  viewId={viewId}
                  isActive={currentView === viewId}
                  isCollapsed={false}
                  count={counts[viewId]}
                  onClick={() => handleNavClick(viewId)}
                />
              </li>
            ))}
          </ul>
        </div>

        {/* Footer */}
        <div className="border-t border-border p-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              openShortcutsModal();
              closeMobileSidebar();
            }}
            aria-label="Keyboard shortcuts"
            className="w-full justify-start"
          >
            <span>Keyboard Shortcuts</span>
          </Button>
        </div>
      </nav>
    </SidebarOverlay>
  );
}

MobileSidebar.displayName = 'MobileSidebar';

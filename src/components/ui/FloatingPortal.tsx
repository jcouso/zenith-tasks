import { type ReactNode, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';

export interface FloatingPortalProps {
  /** Content to render in the portal */
  children: ReactNode;
  /** Z-index CSS custom property name (e.g., 'dropdown', 'tooltip') */
  zIndex?: 'dropdown' | 'tooltip' | 'modal';
}

// Subscribe function for useSyncExternalStore (no-op since we only need initial value)
// eslint-disable-next-line @typescript-eslint/no-empty-function
const emptySubscribe = () => () => {};

// Snapshot functions for client/server rendering detection
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

/**
 * FloatingPortal component for rendering floating elements outside the normal DOM hierarchy.
 *
 * This component centralizes portal management for floating UI elements like dropdowns,
 * tooltips, and modals. It handles:
 * - SSR-safe portal rendering with useSyncExternalStore
 * - Consistent z-index management via CSS custom properties
 * - Clean unmounting behavior
 *
 * @example
 * ```tsx
 * <FloatingPortal zIndex="dropdown">
 *   <div className="dropdown-menu">Menu content</div>
 * </FloatingPortal>
 * ```
 */
export function FloatingPortal({ children, zIndex = 'dropdown' }: FloatingPortalProps) {
  // Use useSyncExternalStore to safely detect client-side rendering
  // This avoids hydration mismatches and the setState-in-effect pattern
  const isClient = useSyncExternalStore(emptySubscribe, getClientSnapshot, getServerSnapshot);

  // Don't render on server or during SSR
  if (!isClient) {
    return null;
  }

  // Map z-index prop to CSS custom property
  const zIndexClass = {
    dropdown: 'z-[var(--z-dropdown)]',
    tooltip: 'z-[var(--z-tooltip)]',
    modal: 'z-[var(--z-modal-content)]',
  }[zIndex];

  return createPortal(
    <div data-floating-portal className={zIndexClass}>
      {children}
    </div>,
    document.body
  );
}

FloatingPortal.displayName = 'FloatingPortal';

import {
  Children,
  cloneElement,
  createContext,
  forwardRef,
  isValidElement,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
  type KeyboardEvent,
  type ReactElement,
} from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '../../lib/cn';
import { useFloatingPosition, type FloatingPlacement } from '../../hooks/useFloatingPosition';
import { FloatingPortal } from './FloatingPortal';
import { Icon } from './Icon';

// ============================================================================
// Dropdown Context
// ============================================================================

interface DropdownContextValue {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  setTriggerElement: (element: HTMLButtonElement | null) => void;
  getTriggerElement: () => HTMLButtonElement | null;
  triggerId: string;
  menuId: string;
  placement: FloatingPlacement;
  onItemSelect: () => void;
}

const DropdownContext = createContext<DropdownContextValue | null>(null);

function useDropdownContext() {
  const context = useContext(DropdownContext);
  if (!context) {
    throw new Error('Dropdown subcomponents must be used within a Dropdown');
  }
  return context;
}

// ============================================================================
// Main Dropdown Component
// ============================================================================

export interface DropdownProps {
  /** Children should include Dropdown.Trigger and Dropdown.Menu */
  children: ReactNode;
  /** Preferred placement of the dropdown menu */
  placement?: FloatingPlacement;
  /** Callback when dropdown opens or closes */
  onOpenChange?: (open: boolean) => void;
}

/**
 * Dropdown menu component with compound pattern.
 *
 * Features:
 * - Portal rendering to avoid overflow issues
 * - Automatic positioning with flip behavior
 * - Click outside and Escape to close
 * - Full keyboard navigation with roving tabindex
 * - Type-ahead search (printable characters only)
 * - ARIA attributes for accessibility
 * - Animation with reduced motion support
 *
 * @example
 * ```tsx
 * <Dropdown>
 *   <Dropdown.Trigger asChild>
 *     <Button>Open Menu</Button>
 *   </Dropdown.Trigger>
 *   <Dropdown.Menu>
 *     <Dropdown.Item onSelect={() => console.log('Edit')}>Edit</Dropdown.Item>
 *     <Dropdown.Item onSelect={() => console.log('Delete')} destructive>Delete</Dropdown.Item>
 *   </Dropdown.Menu>
 * </Dropdown>
 * ```
 */
function DropdownRoot({ children, placement = 'bottom', onOpenChange }: DropdownProps) {
  const [isOpen, setIsOpenState] = useState(false);
  const triggerElementRef = useRef<HTMLButtonElement | null>(null);
  const triggerId = useId();
  const menuId = useId();

  const setIsOpen = useCallback(
    (open: boolean) => {
      setIsOpenState(open);
      onOpenChange?.(open);
    },
    [onOpenChange]
  );

  const setTriggerElement = useCallback((element: HTMLButtonElement | null) => {
    triggerElementRef.current = element;
  }, []);

  const getTriggerElement = useCallback(() => {
    return triggerElementRef.current;
  }, []);

  const onItemSelect = useCallback(() => {
    setIsOpen(false);
    // Return focus to trigger after selection
    triggerElementRef.current?.focus();
  }, [setIsOpen]);

  // Handle click outside
  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      // Check if click is outside trigger and menu
      const menuElement = document.getElementById(menuId);
      const triggerElement = triggerElementRef.current;

      if (
        menuElement &&
        !menuElement.contains(target) &&
        triggerElement &&
        !triggerElement.contains(target)
      ) {
        setIsOpen(false);
      }
    };

    // Delay to prevent immediate close on trigger click
    const timeoutId = window.setTimeout(() => {
      document.addEventListener('mousedown', handleClickOutside);
    }, 0);

    return () => {
      window.clearTimeout(timeoutId);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen, menuId, setIsOpen]);

  // Handle Escape key
  useEffect(() => {
    if (!isOpen) return;

    const handleEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setIsOpen(false);
        triggerElementRef.current?.focus();
      }
    };

    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isOpen, setIsOpen]);

  return (
    <DropdownContext.Provider
      value={{
        isOpen,
        setIsOpen,
        setTriggerElement,
        getTriggerElement,
        triggerId,
        menuId,
        placement,
        onItemSelect,
      }}
    >
      {children}
    </DropdownContext.Provider>
  );
}

// ============================================================================
// Dropdown Trigger
// ============================================================================

export interface DropdownTriggerProps {
  /** Content for the trigger */
  children: ReactNode;
  /** Whether to merge with child element */
  asChild?: boolean;
  /** Additional class name */
  className?: string;
}

/**
 * Dropdown trigger button.
 */
const DropdownTrigger = forwardRef<HTMLButtonElement, DropdownTriggerProps>(
  function DropdownTrigger({ children, asChild, className }, ref) {
    const { isOpen, setIsOpen, setTriggerElement, triggerId, menuId } = useDropdownContext();

    const handleClick = useCallback(() => {
      setIsOpen(!isOpen);
    }, [isOpen, setIsOpen]);

    const handleKeyDown = useCallback(
      (event: KeyboardEvent<HTMLButtonElement>) => {
        if (event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          setIsOpen(true);
        }
      },
      [setIsOpen]
    );

    // Callback ref that updates both internal state and forwards to external ref
    const handleRef = useCallback(
      (node: HTMLButtonElement | null) => {
        // Update internal trigger element
        setTriggerElement(node);
        // Forward to external ref if provided
        if (typeof ref === 'function') {
          ref(node);
        } else if (ref) {
          ref.current = node;
        }
      },
      [ref, setTriggerElement]
    );

    // TODO: asChild implementation could clone the child with props
    // For now, we always wrap in a button
    if (asChild) {
      // This is a simplified version - full implementation would use Slot pattern
      return (
        <button
          ref={handleRef}
          id={triggerId}
          type="button"
          aria-haspopup="menu"
          aria-expanded={isOpen}
          aria-controls={isOpen ? menuId : undefined}
          onClick={handleClick}
          onKeyDown={handleKeyDown}
          className={cn('inline-flex items-center', className)}
        >
          {children}
        </button>
      );
    }

    return (
      <button
        ref={handleRef}
        id={triggerId}
        type="button"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-controls={isOpen ? menuId : undefined}
        onClick={handleClick}
        onKeyDown={handleKeyDown}
        className={cn(
          'inline-flex items-center justify-center gap-2',
          'px-4 py-2 text-sm font-medium',
          'bg-surface-secondary text-content-primary',
          'border border-surface-tertiary rounded-md',
          'hover:bg-surface-tertiary',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
          className
        )}
      >
        {children}
      </button>
    );
  }
);

// ============================================================================
// Dropdown Menu
// ============================================================================

export interface DropdownMenuProps {
  /** Menu items (Dropdown.Item components) */
  children: ReactNode;
  /** Additional class name */
  className?: string;
  /** Array of item labels for type-ahead (auto-detected from children if not provided) */
  itemLabels?: string[];
}

/**
 * Dropdown menu container with keyboard navigation.
 */
function DropdownMenu({ children, className }: DropdownMenuProps) {
  const { isOpen, getTriggerElement, menuId, placement, onItemSelect, setIsOpen } =
    useDropdownContext();
  const [focusedIndex, setFocusedIndex] = useState(0);
  const menuRef = useRef<HTMLDivElement>(null);
  const itemsRef = useRef<(HTMLButtonElement | null)[]>([]);
  const searchBufferRef = useRef('');
  const searchTimeoutRef = useRef<number | null>(null);

  // Create a stable ref for the trigger element that works with useFloatingPosition
  const triggerRef = useRef<HTMLElement | null>(null);

  // Update trigger ref when menu opens
  useEffect(() => {
    if (isOpen) {
      triggerRef.current = getTriggerElement();
    }
  }, [isOpen, getTriggerElement]);

  const { position, floatingRef } = useFloatingPosition({
    placement,
    offset: 4,
    triggerRef,
    isOpen,
  });

  // Clear type-ahead timeout
  const clearTypeaheadTimeout = useCallback(() => {
    if (searchTimeoutRef.current !== null) {
      window.clearTimeout(searchTimeoutRef.current);
      searchTimeoutRef.current = null;
    }
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => clearTypeaheadTimeout();
  }, [clearTypeaheadTimeout]);

  // Count items (only DropdownItem components, not separators)
  const itemCount = Children.toArray(children).filter(
    (child) => isValidElement(child) && child.type === DropdownItem
  ).length;

  // Reset focused index when menu closes
  useEffect(() => {
    if (!isOpen) {
      setFocusedIndex(0);
      itemsRef.current = [];
    }
  }, [isOpen]);

  // Focus first item when menu opens
  useEffect(() => {
    if (isOpen && itemCount > 0) {
      // Use longer delay to ensure items are rendered
      const timeoutId = setTimeout(() => {
        const firstItem = itemsRef.current[0];
        if (firstItem) {
          firstItem.focus();
        }
      }, 50);
      return () => clearTimeout(timeoutId);
    }
  }, [isOpen, itemCount]);

  // Update focus when focusedIndex changes (but not on initial mount)
  const isInitialMount = useRef(true);
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }
    if (isOpen) {
      const item = itemsRef.current[focusedIndex];
      if (item) {
        item.focus();
      }
    }
  }, [focusedIndex, isOpen]);

  const handleKeyDown = useCallback(
    (event: KeyboardEvent<HTMLDivElement>) => {
      const items = itemsRef.current.filter((item): item is HTMLButtonElement => item !== null);
      const currentItemCount = items.length;

      if (currentItemCount === 0) return;

      // Handle navigation keys first
      switch (event.key) {
        case 'ArrowDown':
          event.preventDefault();
          setFocusedIndex((prev) => (prev + 1) % currentItemCount);
          return;
        case 'ArrowUp':
          event.preventDefault();
          setFocusedIndex((prev) => (prev - 1 + currentItemCount) % currentItemCount);
          return;
        case 'Home':
          event.preventDefault();
          setFocusedIndex(0);
          return;
        case 'End':
          event.preventDefault();
          setFocusedIndex(currentItemCount - 1);
          return;
        case 'Tab':
          // Close dropdown and let Tab proceed naturally
          setIsOpen(false);
          return;
        case 'Enter':
        case ' ':
          // Let the focused item handle activation
          return;
        case 'Escape':
          // Handled at document level
          return;
      }

      // Type-ahead: only process printable characters (single char, no modifiers)
      if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
        event.preventDefault();
        clearTypeaheadTimeout();
        searchBufferRef.current += event.key.toLowerCase();

        // Find matching item by text content
        const matchIndex = items.findIndex((item) => {
          const text = (item.textContent || '').toLowerCase();
          return text.startsWith(searchBufferRef.current);
        });

        if (matchIndex >= 0) {
          setFocusedIndex(matchIndex);
        }

        // Reset buffer after 500ms of inactivity
        searchTimeoutRef.current = window.setTimeout(() => {
          searchBufferRef.current = '';
        }, 500);
      }
    },
    [clearTypeaheadTimeout, setIsOpen]
  );

  if (!isOpen) return null;

  // Clone children to inject index prop
  let itemIndex = 0;
  const clonedChildren = Children.map(children, (child) => {
    if (isValidElement(child) && child.type === DropdownItem) {
      const currentIndex = itemIndex++;
      return cloneElement(child as ReactElement<DropdownItemProps>, {
        _index: currentIndex,
        _registerRef: (el: HTMLButtonElement | null) => {
          itemsRef.current[currentIndex] = el;
        },
      });
    }
    return child;
  });

  return (
    <FloatingPortal zIndex="dropdown">
      <div
        ref={(node) => {
          // Update floating ref from hook - floatingRef is always a RefObject from useRef
          floatingRef.current = node;
          // Update local menu ref
          menuRef.current = node;
        }}
        id={menuId}
        role="menu"
        aria-orientation="vertical"
        tabIndex={-1}
        onKeyDown={handleKeyDown}
        className={cn(
          'fixed',
          'min-w-[160px] py-1',
          'bg-surface-primary text-content-primary',
          'border border-surface-tertiary rounded-md shadow-lg',
          // Animation
          'motion-safe:animate-in motion-safe:fade-in-0 motion-safe:zoom-in-95',
          'motion-safe:duration-150',
          // Reduced motion
          'motion-reduce:opacity-100',
          className
        )}
        style={{
          left: position.x,
          top: position.y,
        }}
      >
        <DropdownMenuContext.Provider value={{ onItemSelect, focusedIndex }}>
          {clonedChildren}
        </DropdownMenuContext.Provider>
      </div>
    </FloatingPortal>
  );
}

// Context for menu items
interface DropdownMenuContextValue {
  onItemSelect: () => void;
  focusedIndex: number;
}

const DropdownMenuContext = createContext<DropdownMenuContextValue | null>(null);

function useDropdownMenuContext() {
  const context = useContext(DropdownMenuContext);
  if (!context) {
    throw new Error('Dropdown.Item must be used within a Dropdown.Menu');
  }
  return context;
}

// ============================================================================
// Dropdown Item
// ============================================================================

export interface DropdownItemProps {
  /** Content for the item */
  children: ReactNode;
  /** Callback when item is selected */
  onSelect?: () => void;
  /** Whether the item is disabled */
  disabled?: boolean;
  /** Icon to display before the label */
  icon?: LucideIcon;
  /** Whether this is a destructive action (red styling) */
  destructive?: boolean;
  /** Additional class name */
  className?: string;
  /** @internal Index injected by DropdownMenu */
  _index?: number;
  /** @internal Ref callback injected by DropdownMenu */
  _registerRef?: (el: HTMLButtonElement | null) => void;
}

/**
 * Individual dropdown menu item.
 */
function DropdownItem({
  children,
  onSelect,
  disabled = false,
  icon,
  destructive = false,
  className,
  _registerRef,
}: DropdownItemProps) {
  const { onItemSelect } = useDropdownMenuContext();

  const handleClick = useCallback(() => {
    if (disabled) return;
    onSelect?.();
    onItemSelect();
  }, [disabled, onSelect, onItemSelect]);

  const handleKeyDown = useCallback(
    (event: KeyboardEvent<HTMLButtonElement>) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        handleClick();
      }
    },
    [handleClick]
  );

  return (
    <button
      ref={_registerRef}
      role="menuitem"
      type="button"
      disabled={disabled}
      aria-disabled={disabled}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      className={cn(
        'flex items-center gap-2 w-full px-3 py-2 text-sm text-left',
        'outline-none',
        // Default state
        !disabled &&
          !destructive && [
            'text-content-primary',
            'hover:bg-surface-secondary',
            'focus:bg-surface-secondary',
          ],
        // Destructive state
        !disabled &&
          destructive && [
            'text-danger',
            'hover:bg-red-50 dark:hover:bg-red-950/30',
            'focus:bg-red-50 dark:focus:bg-red-950/30',
          ],
        // Disabled state
        disabled && 'text-content-muted cursor-not-allowed',
        className
      )}
    >
      {icon && <Icon icon={icon} size="sm" className="shrink-0" />}
      {children}
    </button>
  );
}

// ============================================================================
// Dropdown Separator
// ============================================================================

export interface DropdownSeparatorProps {
  /** Additional class name */
  className?: string;
}

/**
 * Visual separator between dropdown items.
 */
function DropdownSeparator({ className }: DropdownSeparatorProps) {
  return <div role="separator" className={cn('h-px my-1 bg-surface-tertiary', className)} />;
}

// ============================================================================
// Compound Component Export
// ============================================================================

// Add displayName for debugging
DropdownRoot.displayName = 'Dropdown';
DropdownTrigger.displayName = 'Dropdown.Trigger';

export const Dropdown = Object.assign(DropdownRoot, {
  Trigger: DropdownTrigger,
  Menu: DropdownMenu,
  Item: DropdownItem,
  Separator: DropdownSeparator,
});

import { memo, useCallback, useRef, useState, useEffect, type KeyboardEvent } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '../../lib/cn';
import type { TaskPriority } from '../../types/task';

export interface PriorityPickerProps {
  /** Current priority value */
  value: TaskPriority;
  /** Callback when priority changes */
  onChange: (priority: TaskPriority) => void;
  /** Whether the picker is disabled */
  disabled?: boolean;
  /** Additional CSS classes */
  className?: string;
}

/** Priority option configuration */
interface PriorityOption {
  value: TaskPriority;
  label: string;
  color: string;
  description: string;
}

const priorityOptions: PriorityOption[] = [
  { value: 'p1', label: 'P1', color: 'bg-red-500', description: 'Urgent' },
  { value: 'p2', label: 'P2', color: 'bg-orange-500', description: 'High' },
  { value: 'p3', label: 'P3', color: 'bg-blue-500', description: 'Medium' },
  { value: 'p4', label: 'P4', color: 'bg-gray-400', description: 'Low' },
];

/**
 * PriorityPicker allows users to select a task priority level.
 *
 * Features:
 * - Dropdown menu with priority options
 * - Color indicators for each priority level
 * - Full keyboard navigation (Tab, Arrow keys, Enter, Escape)
 * - Screen reader accessible with proper ARIA attributes
 * - Memoized for performance
 */
export const PriorityPicker = memo(function PriorityPicker({
  value,
  onChange,
  disabled = false,
  className,
}: PriorityPickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState(() =>
    priorityOptions.findIndex((opt) => opt.value === value)
  );
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);

  // Default to P4 if somehow the value doesn't match any option
  const currentOption = priorityOptions.find((opt) => opt.value === value) ?? {
    value: 'p4' as TaskPriority,
    label: 'P4',
    color: 'bg-gray-400',
    description: 'Low',
  };

  // Close menu on outside click
  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        menuRef.current &&
        !menuRef.current.contains(target) &&
        triggerRef.current &&
        !triggerRef.current.contains(target)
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
  }, [isOpen]);

  // Focus selected option when menu opens
  useEffect(() => {
    if (isOpen) {
      const selectedIndex = priorityOptions.findIndex((opt) => opt.value === value);
      const indexToFocus = selectedIndex >= 0 ? selectedIndex : 0;
      // Use timeout to ensure menu is rendered
      const timeoutId = setTimeout(() => {
        optionRefs.current[indexToFocus]?.focus();
      }, 10);
      return () => clearTimeout(timeoutId);
    }
  }, [isOpen, value]);

  // Open menu and set focused index to current value
  const openMenu = useCallback(() => {
    const selectedIndex = priorityOptions.findIndex((opt) => opt.value === value);
    setFocusedIndex(selectedIndex >= 0 ? selectedIndex : 0);
    setIsOpen(true);
  }, [value]);

  const handleTriggerClick = useCallback(() => {
    if (!disabled) {
      if (isOpen) {
        setIsOpen(false);
      } else {
        openMenu();
      }
    }
  }, [disabled, isOpen, openMenu]);

  const handleTriggerKeyDown = useCallback(
    (event: KeyboardEvent<HTMLButtonElement>) => {
      if (disabled) return;

      switch (event.key) {
        case 'ArrowDown':
        case 'Enter':
        case ' ':
          event.preventDefault();
          if (!isOpen) {
            openMenu();
          }
          break;
        case 'Escape':
          if (isOpen) {
            event.preventDefault();
            setIsOpen(false);
          }
          break;
      }
    },
    [disabled, isOpen, openMenu]
  );

  const handleOptionSelect = useCallback(
    (priority: TaskPriority) => {
      onChange(priority);
      setIsOpen(false);
      triggerRef.current?.focus();
    },
    [onChange]
  );

  const handleMenuKeyDown = useCallback((event: KeyboardEvent<HTMLDivElement>) => {
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        setFocusedIndex((prev) => {
          const next = (prev + 1) % priorityOptions.length;
          optionRefs.current[next]?.focus();
          return next;
        });
        break;
      case 'ArrowUp':
        event.preventDefault();
        setFocusedIndex((prev) => {
          const next = (prev - 1 + priorityOptions.length) % priorityOptions.length;
          optionRefs.current[next]?.focus();
          return next;
        });
        break;
      case 'Home':
        event.preventDefault();
        setFocusedIndex(0);
        optionRefs.current[0]?.focus();
        break;
      case 'End':
        event.preventDefault();
        setFocusedIndex(priorityOptions.length - 1);
        optionRefs.current[priorityOptions.length - 1]?.focus();
        break;
      case 'Escape':
        event.preventDefault();
        event.stopPropagation();
        setIsOpen(false);
        triggerRef.current?.focus();
        break;
      case 'Tab':
        // Close and let Tab proceed naturally
        setIsOpen(false);
        break;
    }
  }, []);

  const handleOptionKeyDown = useCallback(
    (event: KeyboardEvent<HTMLButtonElement>, option: PriorityOption) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        handleOptionSelect(option.value);
      }
    },
    [handleOptionSelect]
  );

  return (
    <div className={cn('relative inline-block', className)}>
      {/* Trigger button */}
      <button
        ref={triggerRef}
        type="button"
        onClick={handleTriggerClick}
        onKeyDown={handleTriggerKeyDown}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label={`Priority: ${currentOption.label} - ${currentOption.description}. Press Enter to change.`}
        className={cn(
          'flex items-center gap-2 px-3 py-2 rounded-md',
          'border border-surface-tertiary bg-surface-primary',
          'text-sm font-medium text-content-primary',
          'transition-colors duration-150',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2',
          'hover:bg-surface-secondary',
          disabled && 'opacity-50 cursor-not-allowed'
        )}
      >
        <span className={cn('w-2.5 h-2.5 rounded-full shrink-0', currentOption.color)} />
        <span>{currentOption.label}</span>
        <ChevronDown
          className={cn('w-4 h-4 text-content-muted transition-transform', isOpen && 'rotate-180')}
        />
      </button>

      {/* Dropdown menu */}
      {isOpen && (
        <div
          ref={menuRef}
          role="listbox"
          tabIndex={-1}
          aria-label="Select priority"
          aria-activedescendant={`priority-option-${priorityOptions[focusedIndex]?.value ?? 'p1'}`}
          onKeyDown={handleMenuKeyDown}
          className={cn(
            'absolute z-40 mt-1 w-full min-w-[140px]',
            'bg-surface-primary border border-surface-tertiary rounded-md shadow-lg',
            'py-1',
            'motion-safe:animate-in motion-safe:fade-in-0 motion-safe:zoom-in-95',
            'motion-safe:duration-150'
          )}
        >
          {priorityOptions.map((option, index) => (
            <button
              key={option.value}
              ref={(el) => {
                optionRefs.current[index] = el;
              }}
              id={`priority-option-${option.value}`}
              type="button"
              role="option"
              aria-selected={option.value === value}
              onClick={() => handleOptionSelect(option.value)}
              onKeyDown={(e) => handleOptionKeyDown(e, option)}
              className={cn(
                'flex items-center gap-2 w-full px-3 py-2 text-left',
                'text-sm text-content-primary',
                'outline-none',
                'hover:bg-surface-secondary focus:bg-surface-secondary',
                option.value === value && 'bg-surface-secondary'
              )}
            >
              <span className={cn('w-2.5 h-2.5 rounded-full shrink-0', option.color)} />
              <span className="font-medium">{option.label}</span>
              <span className="text-content-muted">- {option.description}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
});

PriorityPicker.displayName = 'PriorityPicker';

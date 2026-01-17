// src/components/views/SearchInput.tsx

import {
  forwardRef,
  useCallback,
  useRef,
  useState,
  useImperativeHandle,
  useEffect,
  type KeyboardEvent,
} from 'react';
import { Search, X, Clock } from 'lucide-react';
import { cn } from '@/lib/cn';
import { Icon } from '@/components/ui/Icon';
import { Button } from '@/components/ui/Button';

export interface SearchInputProps {
  /** Current search query value */
  value: string;
  /** Callback when value changes */
  onChange: (value: string) => void;
  /** Callback when search is submitted (Enter pressed) */
  onSubmit?: (value: string) => void;
  /** Recent searches to show in dropdown */
  recentSearches?: string[];
  /** Callback when a recent search is selected */
  onRecentSelect?: (query: string) => void;
  /** Callback when a recent search is removed */
  onRecentRemove?: (query: string) => void;
  /** Placeholder text */
  placeholder?: string;
  /** Whether the input is disabled */
  disabled?: boolean;
  /** Additional CSS classes */
  className?: string;
  /** Test ID for testing */
  'data-testid'?: string;
}

export interface SearchInputRef {
  /** Focus the input element */
  focus: () => void;
  /** Blur the input element */
  blur: () => void;
  /** Select all text in the input */
  select: () => void;
}

/**
 * SearchInput component with search icon, clear button, and recent searches dropdown.
 *
 * Features:
 * - Search icon and clear button
 * - Recent searches dropdown on focus (when empty)
 * - Keyboard navigation in dropdown (ArrowUp/Down, Enter, Escape)
 * - Forward ref for programmatic focus
 * - Accessible with proper ARIA attributes
 */
export const SearchInput = forwardRef<SearchInputRef, SearchInputProps>(function SearchInput(
  {
    value,
    onChange,
    onSubmit,
    recentSearches = [],
    onRecentSelect,
    onRecentRemove,
    placeholder = 'Search tasks...',
    disabled = false,
    className,
    'data-testid': testId = 'search-input',
  },
  ref
) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const dropdownRef = useRef<HTMLUListElement>(null);

  // Expose imperative methods via ref
  useImperativeHandle(ref, () => ({
    focus: () => inputRef.current?.focus(),
    blur: () => inputRef.current?.blur(),
    select: () => inputRef.current?.select(),
  }));

  // Show dropdown when focused and has recent searches (and value is empty)
  const showDropdown = isDropdownOpen && recentSearches.length > 0 && !value.trim();

  // Handle input change
  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      onChange(e.target.value);
      setSelectedIndex(-1);
    },
    [onChange]
  );

  // Handle clear button click
  const handleClear = useCallback(() => {
    onChange('');
    inputRef.current?.focus();
  }, [onChange]);

  // Handle focus
  const handleFocus = useCallback(() => {
    setIsDropdownOpen(true);
    setSelectedIndex(-1);
  }, []);

  // Handle blur - delay to allow dropdown clicks
  const handleBlur = useCallback((e: React.FocusEvent) => {
    // Check if the related target is within the dropdown
    const relatedTarget = e.relatedTarget as Node | null;
    if (dropdownRef.current?.contains(relatedTarget)) {
      return;
    }
    setIsDropdownOpen(false);
    setSelectedIndex(-1);
  }, []);

  // Handle keyboard navigation
  const handleKeyDown = useCallback(
    (e: KeyboardEvent<HTMLInputElement>) => {
      if (!showDropdown) {
        // Only handle Enter when dropdown is not shown
        if (e.key === 'Enter' && onSubmit) {
          e.preventDefault();
          onSubmit(value);
        }
        return;
      }

      switch (e.key) {
        case 'ArrowDown':
          e.preventDefault();
          setSelectedIndex((prev) => (prev < recentSearches.length - 1 ? prev + 1 : prev));
          break;
        case 'ArrowUp':
          e.preventDefault();
          setSelectedIndex((prev) => (prev > 0 ? prev - 1 : -1));
          break;
        case 'Enter':
          e.preventDefault();
          if (selectedIndex >= 0 && selectedIndex < recentSearches.length) {
            const selected = recentSearches[selectedIndex];
            if (selected !== undefined) {
              onRecentSelect?.(selected);
              setIsDropdownOpen(false);
            }
          } else if (onSubmit) {
            onSubmit(value);
          }
          break;
        case 'Escape':
          e.preventDefault();
          setIsDropdownOpen(false);
          setSelectedIndex(-1);
          break;
      }
    },
    [showDropdown, selectedIndex, recentSearches, onRecentSelect, onSubmit, value]
  );

  // Handle recent search click
  const handleRecentClick = useCallback(
    (query: string) => {
      onRecentSelect?.(query);
      setIsDropdownOpen(false);
      inputRef.current?.focus();
    },
    [onRecentSelect]
  );

  // Handle remove recent search
  const handleRemoveRecent = useCallback(
    (e: React.MouseEvent, query: string) => {
      e.stopPropagation();
      onRecentRemove?.(query);
    },
    [onRecentRemove]
  );

  // Scroll selected item into view
  useEffect(() => {
    if (selectedIndex >= 0 && dropdownRef.current) {
      const item = dropdownRef.current.children[selectedIndex];
      if (item instanceof HTMLElement) {
        item.scrollIntoView({ block: 'nearest' });
      }
    }
  }, [selectedIndex]);

  return (
    <div className={cn('relative', className)} data-testid={testId}>
      {/* Input with icons */}
      <div className="relative">
        {/* Search icon */}
        <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
          <Icon icon={Search} size="sm" className="text-content-muted" aria-hidden="true" />
        </div>

        {/* Input field */}
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          value={value}
          onChange={handleChange}
          onFocus={handleFocus}
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          disabled={disabled}
          aria-label="Search tasks"
          aria-autocomplete="list"
          aria-expanded={showDropdown}
          aria-controls={showDropdown ? 'recent-searches-list' : undefined}
          aria-activedescendant={
            selectedIndex >= 0 ? `recent-search-${String(selectedIndex)}` : undefined
          }
          className={cn(
            'w-full h-10 pl-10 pr-10 rounded-lg',
            'bg-surface-secondary border border-surface-tertiary',
            'text-content-primary placeholder:text-content-muted',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2',
            'disabled:opacity-50 disabled:cursor-not-allowed',
            'transition-colors duration-150'
          )}
          data-testid={`${testId}-field`}
        />

        {/* Clear button */}
        {value && (
          <Button
            variant="ghost"
            size="sm"
            onClick={handleClear}
            className="absolute right-1 top-1/2 -translate-y-1/2 h-8 w-8 p-0"
            aria-label="Clear search"
            data-testid={`${testId}-clear`}
          >
            <Icon icon={X} size="sm" />
          </Button>
        )}
      </div>

      {/* Recent searches dropdown */}
      {showDropdown && (
        <ul
          ref={dropdownRef}
          id="recent-searches-list"
          role="listbox"
          aria-label="Recent searches"
          className={cn(
            'absolute z-50 w-full mt-1 py-1',
            'bg-surface-primary border border-surface-tertiary rounded-lg shadow-lg',
            'max-h-64 overflow-y-auto'
          )}
          data-testid={`${testId}-dropdown`}
        >
          <li className="px-3 py-1.5 text-xs text-content-muted font-medium">Recent searches</li>
          {recentSearches.map((query, index) => (
            <li
              key={query}
              id={`recent-search-${String(index)}`}
              role="option"
              aria-selected={index === selectedIndex}
              onClick={() => handleRecentClick(query)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleRecentClick(query);
                }
              }}
              className={cn(
                'flex items-center gap-2 px-3 py-2 cursor-pointer',
                'transition-colors duration-100',
                index === selectedIndex ? 'bg-surface-secondary' : 'hover:bg-surface-secondary'
              )}
              data-testid={`${testId}-recent-${String(index)}`}
            >
              <Icon
                icon={Clock}
                size="sm"
                className="text-content-muted shrink-0"
                aria-hidden="true"
              />
              <span className="flex-1 truncate text-sm text-content-primary">{query}</span>
              {onRecentRemove && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={(e) => handleRemoveRecent(e, query)}
                  className="h-6 w-6 p-0 shrink-0 opacity-0 group-hover:opacity-100 hover:opacity-100"
                  aria-label={`Remove "${query}" from recent searches`}
                  tabIndex={-1}
                >
                  <Icon icon={X} size="sm" />
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
});

SearchInput.displayName = 'SearchInput';

export default SearchInput;

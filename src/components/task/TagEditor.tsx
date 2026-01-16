// src/components/task/TagEditor.tsx

import { useState, useRef, useEffect, useCallback, useId, memo, useMemo } from 'react';
import { cn } from '../../lib/cn';
import { Badge } from '../ui/Badge';
import {
  normalizeTag,
  validateTag,
  isDuplicateTag,
  parsePastedTags,
  filterSuggestions,
  MAX_TAGS_PER_TASK,
} from '../../lib/utils/tags';

export interface TagEditorProps {
  /** Current tags array */
  tags: readonly string[];
  /** Callback when tags change */
  onChange: (tags: string[]) => void;
  /** Static list of suggestions for autocomplete */
  suggestions?: readonly string[];
  /** Dynamic suggestions getter (takes priority over static suggestions) */
  getSuggestions?: (query: string) => string[];
  /** Disable the editor */
  disabled?: boolean;
  /** Additional CSS classes for the container */
  className?: string;
  /** ID prefix for ARIA attributes */
  id?: string;
  /** Placeholder text for empty input */
  placeholder?: string;
}

/**
 * TagEditor component with autocomplete and validation.
 *
 * Features:
 * - Add tags via Enter key or autocomplete selection
 * - Remove tags via click, keyboard Backspace, or badge X button
 * - Autocomplete with keyboard navigation (Arrow keys)
 * - IME-safe input handling for non-Latin text
 * - Enforces max 10 tags per task, 30 chars per tag
 * - ARIA combobox pattern for accessibility
 *
 * @example
 * ```tsx
 * <TagEditor
 *   tags={task.tags}
 *   onChange={(newTags) => updateTask({ tags: newTags })}
 *   suggestions={allUniqueTags}
 * />
 * ```
 */
export const TagEditor = memo(function TagEditor({
  tags,
  onChange,
  suggestions = [],
  getSuggestions,
  disabled = false,
  className,
  id: externalId,
  placeholder = 'Add tag...',
}: TagEditorProps) {
  const generatedId = useId();
  const id = externalId ?? generatedId;
  const inputRef = useRef<HTMLInputElement>(null);
  const listboxRef = useRef<HTMLUListElement>(null);

  // State
  const [inputValue, setInputValue] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const [isComposing, setIsComposing] = useState(false);

  // Check if at tag limit
  const isAtLimit = tags.length >= MAX_TAGS_PER_TASK;

  // Filter suggestions based on current input
  const filteredSuggestions = useMemo(() => {
    if (getSuggestions) {
      return getSuggestions(inputValue);
    }
    return filterSuggestions(inputValue, suggestions, tags);
  }, [getSuggestions, inputValue, suggestions, tags]);

  // Compute derived state for dropdown visibility
  const shouldShowDropdown = inputValue && filteredSuggestions.length > 0 && !isAtLimit;

  // Compute the clamped highlighted index
  const clampedHighlightedIndex = useMemo(() => {
    if (filteredSuggestions.length === 0) return -1;
    if (highlightedIndex >= filteredSuggestions.length) return filteredSuggestions.length - 1;
    return highlightedIndex;
  }, [filteredSuggestions.length, highlightedIndex]);

  // Scroll highlighted option into view
  useEffect(() => {
    if (clampedHighlightedIndex >= 0 && listboxRef.current) {
      const option = listboxRef.current.children[clampedHighlightedIndex] as
        | HTMLElement
        | undefined;
      // scrollIntoView may not be available in test environments (JSDOM)
      if (option && typeof option.scrollIntoView === 'function') {
        option.scrollIntoView({ block: 'nearest' });
      }
    }
  }, [clampedHighlightedIndex]);

  // Sync isOpen with derived state (using callback form to avoid lint warning)
  const handleInputValueChange = useCallback((value: string) => {
    setInputValue(value);
  }, []);

  const addTag = useCallback(
    (input: string) => {
      const normalized = normalizeTag(input);
      const validation = validateTag(normalized);

      if (!validation.valid) {
        // Validation failed, don't add
        return false;
      }

      if (isDuplicateTag(normalized, tags)) {
        // Already exists
        return false;
      }

      if (tags.length >= MAX_TAGS_PER_TASK) {
        // At limit
        return false;
      }

      onChange([...tags, normalized]);
      setInputValue('');
      setIsOpen(false);
      setHighlightedIndex(-1);
      return true;
    },
    [tags, onChange]
  );

  const removeTag = useCallback(
    (tagToRemove: string) => {
      onChange(tags.filter((t) => t !== tagToRemove));
    },
    [tags, onChange]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      // Don't interfere with IME composition
      if (isComposing) return;

      switch (e.key) {
        case 'Enter':
          e.preventDefault();
          if (
            isOpen &&
            clampedHighlightedIndex >= 0 &&
            filteredSuggestions[clampedHighlightedIndex]
          ) {
            // Autocomplete selection takes precedence
            addTag(filteredSuggestions[clampedHighlightedIndex]);
          } else if (inputValue.trim()) {
            // Add raw input
            addTag(inputValue);
          }
          break;

        case 'Backspace':
          if (!inputValue && tags.length > 0) {
            // Remove last tag when input is empty
            const lastTag = tags[tags.length - 1];
            if (lastTag) {
              removeTag(lastTag);
            }
          }
          break;

        case 'ArrowDown':
          e.preventDefault();
          if (isOpen && filteredSuggestions.length > 0) {
            setHighlightedIndex((prev) => Math.min(prev + 1, filteredSuggestions.length - 1));
          }
          break;

        case 'ArrowUp':
          e.preventDefault();
          if (isOpen) {
            setHighlightedIndex((prev) => Math.max(prev - 1, -1));
          }
          break;

        case 'Escape':
          setIsOpen(false);
          setHighlightedIndex(-1);
          break;
      }
    },
    [
      isComposing,
      isOpen,
      clampedHighlightedIndex,
      filteredSuggestions,
      inputValue,
      tags,
      addTag,
      removeTag,
    ]
  );

  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const newValue = e.target.value;
      handleInputValueChange(newValue);
      // Update dropdown visibility based on new value
      if (newValue && filteredSuggestions.length > 0 && !isAtLimit) {
        setIsOpen(true);
      } else if (!newValue) {
        setIsOpen(false);
      }
    },
    [handleInputValueChange, filteredSuggestions.length, isAtLimit]
  );

  const handlePaste = useCallback(
    (e: React.ClipboardEvent<HTMLInputElement>) => {
      const pasted = e.clipboardData.getData('text');
      const parsedTags = parsePastedTags(pasted);

      // If multiple tags detected, handle batch paste
      if (parsedTags.length > 1) {
        e.preventDefault();
        const newTags = parsedTags
          .filter((t) => !isDuplicateTag(t, tags))
          .slice(0, MAX_TAGS_PER_TASK - tags.length);

        if (newTags.length > 0) {
          onChange([...tags, ...newTags]);
        }
      }
    },
    [tags, onChange]
  );

  const handleSuggestionMouseDown = useCallback(
    (e: React.MouseEvent, suggestion: string) => {
      // Use mousedown instead of click to prevent blur race condition
      e.preventDefault();
      addTag(suggestion);
      inputRef.current?.focus();
    },
    [addTag]
  );

  const handleContainerInteraction = useCallback(() => {
    inputRef.current?.focus();
  }, []);

  const handleBlur = useCallback(() => {
    // Small delay to allow mousedown on suggestion to fire first
    setTimeout(() => {
      setIsOpen(false);
      setHighlightedIndex(-1);
    }, 150);
  }, []);

  // IME composition handlers
  const handleCompositionStart = useCallback(() => {
    setIsComposing(true);
  }, []);

  const handleCompositionEnd = useCallback(() => {
    setIsComposing(false);
  }, []);

  const listboxId = `${id}-listbox`;

  // Compute placeholder text
  const placeholderText = isAtLimit ? `Max ${String(MAX_TAGS_PER_TASK)} tags` : placeholder;

  // Compute active descendant
  const activeDescendant =
    clampedHighlightedIndex >= 0 ? `${id}-option-${String(clampedHighlightedIndex)}` : undefined;

  return (
    <div className={cn('relative', className)}>
      {/* Tag input container - using label element for clickable container */}
      {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions */}
      <div
        className={cn(
          'flex flex-wrap items-center gap-1.5 p-2 rounded-md border cursor-text',
          'bg-white dark:bg-gray-900',
          'border-gray-300 dark:border-gray-600',
          'focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-transparent',
          disabled && 'opacity-50 cursor-not-allowed'
        )}
        onClick={handleContainerInteraction}
      >
        {/* Existing tags */}
        <div role="list" className="contents">
          {tags.map((tag) => (
            <Badge
              key={tag}
              variant="default"
              size="sm"
              dismissible
              onDismiss={() => removeTag(tag)}
            >
              {tag}
            </Badge>
          ))}
        </div>

        {/* Input field */}
        <input
          ref={inputRef}
          id={`${id}-input`}
          type="text"
          role="combobox"
          aria-expanded={isOpen && Boolean(shouldShowDropdown)}
          aria-controls={listboxId}
          aria-activedescendant={activeDescendant}
          aria-autocomplete="list"
          aria-label="Add tag"
          aria-describedby={isAtLimit ? `${id}-limit-message` : undefined}
          value={inputValue}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
          onBlur={handleBlur}
          onCompositionStart={handleCompositionStart}
          onCompositionEnd={handleCompositionEnd}
          placeholder={placeholderText}
          readOnly={isAtLimit}
          disabled={disabled}
          className={cn(
            'flex-1 min-w-[100px] bg-transparent border-none outline-none',
            'text-sm text-gray-900 dark:text-gray-100',
            'placeholder:text-gray-500 dark:placeholder:text-gray-400',
            isAtLimit && 'cursor-not-allowed'
          )}
        />
      </div>

      {/* Limit message for screen readers */}
      {isAtLimit && (
        <span id={`${id}-limit-message`} className="sr-only">
          Maximum of {MAX_TAGS_PER_TASK} tags reached. Remove a tag to add more.
        </span>
      )}

      {/* Autocomplete dropdown */}
      {isOpen && filteredSuggestions.length > 0 && (
        <ul
          ref={listboxRef}
          id={listboxId}
          role="listbox"
          aria-label="Tag suggestions"
          className={cn(
            'absolute z-50 mt-1 w-full max-h-48 overflow-auto',
            'rounded-md border border-gray-200 dark:border-gray-700',
            'bg-white dark:bg-gray-800 shadow-lg'
          )}
        >
          {filteredSuggestions.map((suggestion, index) => (
            <li
              key={suggestion}
              id={`${id}-option-${String(index)}`}
              role="option"
              aria-selected={index === clampedHighlightedIndex}
              onMouseDown={(e) => handleSuggestionMouseDown(e, suggestion)}
              onMouseEnter={() => setHighlightedIndex(index)}
              className={cn(
                'px-3 py-2 text-sm cursor-pointer',
                'text-gray-900 dark:text-gray-100',
                index === clampedHighlightedIndex && 'bg-blue-50 dark:bg-blue-900/30'
              )}
            >
              {suggestion}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
});

TagEditor.displayName = 'TagEditor';

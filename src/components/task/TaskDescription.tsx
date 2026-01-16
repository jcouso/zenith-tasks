import {
  memo,
  useState,
  useCallback,
  useRef,
  useEffect,
  useLayoutEffect,
  useMemo,
  type KeyboardEvent,
  type MouseEvent,
} from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Pencil } from 'lucide-react';
import { cn } from '../../lib/cn';
import { TASK_CONSTRAINTS } from '../../types';

/** Allowed URL protocols to prevent XSS attacks */
const ALLOWED_PROTOCOLS = ['http:', 'https:', 'mailto:'];

/** Warning threshold for character count */
const CHAR_WARN_THRESHOLD = 4500;

export interface TaskDescriptionProps {
  /** Task ID - required for state reset on task change */
  taskId: string;
  /** Description content (markdown) */
  description: string | null | undefined;
  /** Callback when description changes */
  onDescriptionChange: (description: string) => void;
  /** Whether the description is editable (default: true) */
  isEditable?: boolean;
  /** Placeholder text when description is empty */
  placeholder?: string;
}

/**
 * Sanitizes URLs to only allow safe protocols.
 * Blocks javascript:, data:, vbscript:, and other dangerous protocols.
 */
function urlTransform(url: string): string {
  try {
    const parsed = new URL(url, 'http://localhost');
    if (!ALLOWED_PROTOCOLS.includes(parsed.protocol)) {
      return '';
    }
    return url;
  } catch {
    // Relative URLs pass through
    return url;
  }
}

/**
 * TaskDescription displays and allows editing of a task's description with markdown support.
 *
 * Features:
 * - Markdown rendering with GFM support (tables, strikethrough, task lists, autolinks)
 * - Inline editing with auto-resizing textarea
 * - URL sanitization to prevent XSS
 * - Character limit enforcement (5000 chars)
 * - Keyboard shortcuts: Ctrl/Cmd+Enter to save, Escape to cancel
 * - Focus management and keyboard accessibility
 *
 * Design decisions:
 * - Uses explicit edit button (pencil icon) to enter edit mode, preserving link interactivity
 * - Double-click on non-interactive elements also enters edit mode
 * - Blur saves changes (unless cancelled with Escape)
 * - Component is keyed by taskId to reset state on task switch
 */
export const TaskDescription = memo(function TaskDescription({
  taskId,
  description,
  onDescriptionChange,
  isEditable = true,
  placeholder = 'Add a description...',
}: TaskDescriptionProps) {
  // Normalize description to empty string
  const normalizedDescription = description ?? '';

  // Edit state
  const [isEditing, setIsEditing] = useState(false);
  const [localValue, setLocalValue] = useState(normalizedDescription);

  // Ref to track commit type (save/cancel) to prevent double-saves on blur
  const commitTypeRef = useRef<'save' | 'cancel' | null>(null);

  // Refs for focus management
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const editButtonRef = useRef<HTMLButtonElement>(null);

  // Track previous taskId to detect changes
  const prevTaskIdRef = useRef<string>(taskId);

  // Character count state
  const charCount = localValue.length;
  const maxChars = TASK_CONSTRAINTS.DESCRIPTION_MAX_LENGTH;
  const isNearLimit = charCount >= CHAR_WARN_THRESHOLD;
  const isAtLimit = charCount >= maxChars;

  // Reset state when taskId changes
  // Note: This component should be keyed by taskId at the parent level as primary mechanism
  // The effect handles the case where the parent doesn't re-key the component
  useEffect(() => {
    if (taskId !== prevTaskIdRef.current) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- Necessary for task identity changes
      setIsEditing(false);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- Necessary for task identity changes
      setLocalValue(normalizedDescription);
      commitTypeRef.current = null;
      prevTaskIdRef.current = taskId;
    }
  }, [taskId, normalizedDescription]);

  // Sync from props when not editing
  // This is the "derived state from props" pattern - necessary when description updates externally
  useEffect(() => {
    if (!isEditing) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- Sync from props pattern
      setLocalValue(normalizedDescription);
    }
  }, [normalizedDescription, isEditing]);

  // Auto-resize textarea based on content
  useLayoutEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea || !isEditing) return;

    // Reset height to auto to get accurate scrollHeight
    textarea.style.height = 'auto';
    const newHeight = Math.min(Math.max(textarea.scrollHeight, 80), 400);
    textarea.style.height = `${String(newHeight)}px`;
  }, [localValue, isEditing]);

  // Focus textarea when entering edit mode
  useEffect(() => {
    if (isEditing && textareaRef.current) {
      textareaRef.current.focus();
      // Move cursor to end
      textareaRef.current.setSelectionRange(localValue.length, localValue.length);
    }
  }, [isEditing, localValue.length]);

  // Enter edit mode
  const enterEditMode = useCallback(() => {
    if (!isEditable) return;
    setIsEditing(true);
  }, [isEditable]);

  // Save changes
  const handleSave = useCallback(() => {
    if (commitTypeRef.current) return; // Already committing
    commitTypeRef.current = 'save';

    if (localValue !== normalizedDescription) {
      onDescriptionChange(localValue);
    }

    setIsEditing(false);
    // Clear commit type after state update
    setTimeout(() => {
      commitTypeRef.current = null;
    }, 0);
  }, [localValue, normalizedDescription, onDescriptionChange]);

  // Cancel edit and revert
  const handleCancel = useCallback(() => {
    commitTypeRef.current = 'cancel';
    setLocalValue(normalizedDescription);
    setIsEditing(false);

    // Return focus to edit button
    setTimeout(() => {
      editButtonRef.current?.focus();
      commitTypeRef.current = null;
    }, 0);
  }, [normalizedDescription]);

  // Handle blur - save if not already committed
  const handleBlur = useCallback(() => {
    // Skip if we already handled via keyboard
    if (commitTypeRef.current) return;
    handleSave();
  }, [handleSave]);

  // Handle textarea key events
  const handleKeyDown = useCallback(
    (e: KeyboardEvent<HTMLTextAreaElement>) => {
      // Stop propagation to prevent global shortcuts
      e.stopPropagation();

      if (e.key === 'Escape') {
        e.preventDefault();
        handleCancel();
      } else if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        handleSave();
      }
    },
    [handleCancel, handleSave]
  );

  // Handle text input with character limit
  const handleChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    let value = e.target.value;
    // Truncate if exceeds limit
    if (value.length > TASK_CONSTRAINTS.DESCRIPTION_MAX_LENGTH) {
      value = value.slice(0, TASK_CONSTRAINTS.DESCRIPTION_MAX_LENGTH);
    }
    setLocalValue(value);
  }, []);

  // Handle edit button click
  const handleEditButtonClick = useCallback(() => {
    enterEditMode();
  }, [enterEditMode]);

  // Handle double-click on description (enter edit mode if not on interactive element)
  const handleDoubleClick = useCallback(
    (e: MouseEvent<HTMLDivElement>) => {
      if (!isEditable) return;

      const target = e.target as HTMLElement;
      // Don't enter edit mode if clicking interactive elements (but allow the container itself)
      const interactiveElement = target.closest('a, button, input');
      if (interactiveElement && interactiveElement !== e.currentTarget) {
        return;
      }
      enterEditMode();
    },
    [isEditable, enterEditMode]
  );

  // Handle container keydown for Enter to edit
  const handleContainerKeyDown = useCallback(
    (e: KeyboardEvent<HTMLDivElement>) => {
      if (!isEditable || isEditing) return;

      if (e.key === 'Enter') {
        e.preventDefault();
        enterEditMode();
      }
    },
    [isEditable, isEditing, enterEditMode]
  );

  // Memoized markdown rendering
  const renderedMarkdown = useMemo(() => {
    if (!normalizedDescription) return null;

    return (
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        urlTransform={urlTransform}
        components={{
          a: ({ href, children }) => (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="text-accent hover:underline"
            >
              {children}
            </a>
          ),
        }}
      >
        {normalizedDescription}
      </ReactMarkdown>
    );
  }, [normalizedDescription]);

  // Render edit mode
  if (isEditing) {
    return (
      <div className="space-y-2">
        <textarea
          ref={textareaRef}
          value={localValue}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          onBlur={handleBlur}
          placeholder={placeholder}
          aria-label="Task description"
          className={cn(
            'w-full px-3 py-2 rounded-md',
            'bg-surface-primary border border-surface-tertiary',
            'text-sm text-content-primary',
            'placeholder:text-content-muted',
            'resize-none',
            'transition-colors duration-150',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2'
          )}
          style={{ minHeight: '80px', maxHeight: '400px' }}
        />
        <div className="flex justify-between items-center text-xs">
          <span className="text-content-muted">
            <kbd className="px-1 py-0.5 bg-surface-secondary rounded text-[10px]">Ctrl</kbd>
            {' + '}
            <kbd className="px-1 py-0.5 bg-surface-secondary rounded text-[10px]">Enter</kbd>
            {' to save, '}
            <kbd className="px-1 py-0.5 bg-surface-secondary rounded text-[10px]">Esc</kbd>
            {' to cancel'}
          </span>
          <span
            className={cn(
              isAtLimit ? 'text-danger' : isNearLimit ? 'text-warning' : 'text-content-muted'
            )}
          >
            {charCount} / {maxChars}
          </span>
        </div>
      </div>
    );
  }

  // Render view mode
  const hasDescription = !!normalizedDescription;

  return (
    <div
      ref={containerRef}
      onDoubleClick={handleDoubleClick}
      onKeyDown={handleContainerKeyDown}
      tabIndex={isEditable && !hasDescription ? 0 : undefined}
      role={isEditable ? 'button' : undefined}
      aria-label={
        isEditable
          ? hasDescription
            ? 'Task description, double-click or press edit button to modify'
            : `${placeholder}, double-click or press edit button to add`
          : 'Task description'
      }
      className={cn(
        'relative group',
        isEditable && 'cursor-default',
        !hasDescription && isEditable && 'min-h-[40px]'
      )}
    >
      {hasDescription ? (
        <div className="task-markdown">{renderedMarkdown}</div>
      ) : (
        isEditable && (
          <button
            type="button"
            onClick={enterEditMode}
            className={cn(
              'w-full text-left px-3 py-2 rounded-md',
              'text-sm text-content-muted italic',
              'hover:bg-surface-secondary',
              'transition-colors duration-150',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2'
            )}
          >
            {placeholder}
          </button>
        )
      )}

      {isEditable && hasDescription && (
        <button
          ref={editButtonRef}
          type="button"
          onClick={handleEditButtonClick}
          aria-label="Edit description"
          className={cn(
            'absolute top-0 right-0',
            'p-1.5 rounded-md',
            'text-content-muted hover:text-content-primary',
            'hover:bg-surface-secondary',
            'opacity-0 group-hover:opacity-100 focus-visible:opacity-100',
            'transition-all duration-150',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2'
          )}
        >
          <Pencil className="w-4 h-4" />
        </button>
      )}
    </div>
  );
});

TaskDescription.displayName = 'TaskDescription';

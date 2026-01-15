import { cn } from '../../lib/cn';

export interface SkeletonProps {
  /** Shape variant */
  variant?: 'rectangle' | 'circle' | 'text';
  /** Width - can be a number (px) or string (e.g., '100%', '5rem') */
  width?: string | number;
  /** Height - can be a number (px) or string */
  height?: string | number;
  /** Additional CSS classes */
  className?: string;
  /** Test ID for testing */
  'data-testid'?: string;
}

/**
 * Base skeleton component for loading placeholders.
 *
 * Features:
 * - Three shape variants: rectangle, circle, text
 * - Customizable width/height
 * - Pulse animation that respects prefers-reduced-motion
 * - aria-hidden for accessibility
 */
export function Skeleton({
  variant = 'rectangle',
  width,
  height,
  className,
  'data-testid': testId,
}: SkeletonProps) {
  const style: React.CSSProperties = {};

  if (width !== undefined) {
    style.width = typeof width === 'number' ? `${width}px` : width;
  }
  if (height !== undefined) {
    style.height = typeof height === 'number' ? `${height}px` : height;
  }

  return (
    <div
      className={cn(
        'animate-pulse bg-gray-200 dark:bg-gray-700',
        variant === 'circle' && 'rounded-full',
        variant === 'rectangle' && 'rounded-md',
        variant === 'text' && 'h-4 rounded',
        className
      )}
      style={style}
      aria-hidden="true"
      data-testid={testId}
    />
  );
}

Skeleton.displayName = 'Skeleton';

export interface SkeletonTextProps {
  /** Width of the text line */
  width?: string | number;
  /** Additional CSS classes */
  className?: string;
}

/**
 * Skeleton variant for text lines with varying widths.
 */
export function SkeletonText({ width = '100%', className }: SkeletonTextProps) {
  return <Skeleton variant="text" width={width} className={cn('h-4', className)} />;
}

SkeletonText.displayName = 'SkeletonText';

export interface SkeletonTaskItemProps {
  /** Show metadata placeholders (priority badge, due date, tags) */
  showMetadata?: boolean;
  /** Additional CSS classes */
  className?: string;
}

/**
 * Skeleton that mimics a task list item structure.
 *
 * Structure:
 * - Checkbox placeholder (circle)
 * - Title placeholder (text line)
 * - Optional metadata placeholders
 */
export function SkeletonTaskItem({
  showMetadata = false,
  className,
}: SkeletonTaskItemProps) {
  return (
    <div
      className={cn(
        'flex items-start gap-3 px-4 py-3 border-b border-gray-100 dark:border-gray-800',
        className
      )}
      aria-hidden="true"
      data-testid="skeleton-task-item"
    >
      {/* Checkbox placeholder */}
      <Skeleton
        variant="circle"
        width={20}
        height={20}
        className="shrink-0 mt-0.5"
      />

      <div className="flex-1 min-w-0">
        {/* Title placeholder - varying widths for natural look */}
        <Skeleton
          variant="text"
          width={`${60 + Math.random() * 25}%`}
          className="h-5 mb-2"
        />

        {showMetadata && (
          <div className="flex items-center gap-2 mt-2">
            {/* Priority badge placeholder */}
            <Skeleton variant="rectangle" width={24} height={20} className="rounded" />
            {/* Due date placeholder */}
            <Skeleton variant="text" width={80} className="h-4" />
            {/* Tag placeholder */}
            <Skeleton variant="rectangle" width={60} height={22} className="rounded-full" />
          </div>
        )}
      </div>
    </div>
  );
}

SkeletonTaskItem.displayName = 'SkeletonTaskItem';

export interface SkeletonTaskListProps {
  /** Number of skeleton items to render (default: 5, max: 10) */
  count?: number;
  /** Show metadata placeholders in each item */
  showMetadata?: boolean;
  /** Additional CSS classes */
  className?: string;
}

/**
 * Skeleton loader for task lists.
 *
 * Renders multiple SkeletonTaskItem components to match
 * the structure of actual task lists during loading.
 */
export function SkeletonTaskList({
  count = 5,
  showMetadata = false,
  className,
}: SkeletonTaskListProps) {
  // Clamp count between 1 and 10
  const clampedCount = Math.min(Math.max(count, 1), 10);

  return (
    <div
      className={className}
      role="status"
      aria-busy="true"
      aria-label="Loading tasks"
      data-testid="skeleton-task-list"
    >
      {Array.from({ length: clampedCount }).map((_, index) => (
        <SkeletonTaskItem key={index} showMetadata={showMetadata} />
      ))}
    </div>
  );
}

SkeletonTaskList.displayName = 'SkeletonTaskList';

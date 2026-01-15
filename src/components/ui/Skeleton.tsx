import { cn } from '../../lib/cn';

/**
 * Deterministic title widths for SkeletonTaskItem.
 * Using a fixed array ensures consistent renders across mounts,
 * which is important for testing and avoiding visual jank.
 */
const TITLE_WIDTHS = [75, 60, 85, 70, 90] as const;

/**
 * Get deterministic title width based on index.
 * @param index - The index of the skeleton item in a list
 * @returns Width percentage string (e.g., '75%')
 */
const getTitleWidth = (index: number): string =>
  `${String(TITLE_WIDTHS[index % TITLE_WIDTHS.length])}%`;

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
    style.width = typeof width === 'number' ? `${String(width)}px` : width;
  }
  if (height !== undefined) {
    style.height = typeof height === 'number' ? `${String(height)}px` : height;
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
  /** Index for deterministic title width variation (defaults to 0) */
  index?: number;
  /** Show metadata placeholders (priority badge, due date, tags) */
  showMetadata?: boolean;
  /** Additional CSS classes */
  className?: string;
  /** Test ID for testing */
  'data-testid'?: string;
}

/**
 * Skeleton that mimics a task list item structure.
 *
 * Uses deterministic title widths based on index for consistent renders.
 * The width cycles through [75%, 60%, 85%, 70%, 90%] based on index.
 *
 * Structure:
 * - Checkbox placeholder (circle)
 * - Title placeholder (text line with deterministic width)
 * - Optional metadata placeholders
 */
export function SkeletonTaskItem({
  index = 0,
  showMetadata = false,
  className,
  'data-testid': testId = 'skeleton-task-item',
}: SkeletonTaskItemProps) {
  return (
    <div
      className={cn(
        'flex items-start gap-3 px-4 py-3 border-b border-gray-100 dark:border-gray-800',
        className
      )}
      aria-hidden="true"
      data-testid={testId}
    >
      {/* Checkbox placeholder */}
      <Skeleton
        variant="circle"
        width={20}
        height={20}
        className="shrink-0 mt-0.5"
        data-testid="skeleton-checkbox"
      />

      <div className="flex-1 min-w-0">
        {/* Title placeholder - deterministic width based on index */}
        <Skeleton
          variant="text"
          width={getTitleWidth(index)}
          className="h-5 mb-2"
          data-testid="skeleton-title"
        />

        {showMetadata && (
          <div className="flex items-center gap-2 mt-2" data-testid="skeleton-metadata">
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

/** Gap size options for SkeletonTaskList */
export type SkeletonTaskListGap = 'sm' | 'md' | 'lg';

export interface SkeletonTaskListProps {
  /** Number of skeleton items to render (default: 5, max: 10) */
  count?: number;
  /** Show metadata placeholders in each item */
  showMetadata?: boolean;
  /** Gap between skeleton items (default: 'md') */
  gap?: SkeletonTaskListGap;
  /** Additional CSS classes */
  className?: string;
  /** Test ID for testing */
  'data-testid'?: string;
}

/** Gap styles mapping for SkeletonTaskList */
const gapStyles: Record<SkeletonTaskListGap, string> = {
  sm: 'space-y-1',
  md: 'space-y-0', // Items have built-in borders, so no additional gap needed
  lg: 'space-y-2',
};

/**
 * Skeleton loader for task lists.
 *
 * Renders multiple SkeletonTaskItem components to match
 * the structure of actual task lists during loading.
 * Passes index to each item for deterministic title width variation.
 */
export function SkeletonTaskList({
  count = 5,
  showMetadata = false,
  gap = 'md',
  className,
  'data-testid': testId = 'skeleton-task-list',
}: SkeletonTaskListProps) {
  // Clamp count between 1 and 10
  const clampedCount = Math.min(Math.max(count, 1), 10);

  return (
    <div
      className={cn(gapStyles[gap], className)}
      role="status"
      aria-busy="true"
      aria-label="Loading tasks"
      data-testid={testId}
    >
      {Array.from({ length: clampedCount }).map((_, index) => (
        <SkeletonTaskItem key={index} index={index} showMetadata={showMetadata} />
      ))}
    </div>
  );
}

SkeletonTaskList.displayName = 'SkeletonTaskList';

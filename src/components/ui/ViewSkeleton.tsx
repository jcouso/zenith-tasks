// src/components/ui/ViewSkeleton.tsx

import { Skeleton } from './Skeleton';

export interface ViewSkeletonProps {
  /** Test ID for testing */
  'data-testid'?: string;
}

/**
 * Loading skeleton for view components.
 * Displayed as Suspense fallback while views are lazy-loaded.
 *
 * Structure:
 * - View header placeholder (title + badge)
 * - Description placeholder
 * - Multiple task item placeholders
 */
export function ViewSkeleton({ 'data-testid': testId = 'view-skeleton' }: ViewSkeletonProps) {
  return (
    <div className="animate-pulse p-4 space-y-4" data-testid={testId}>
      {/* View header */}
      <div className="flex items-center gap-2 pb-3 border-b border-gray-200 dark:border-gray-700">
        <Skeleton variant="text" width="25%" className="h-7" />
        <Skeleton variant="rectangle" width={32} height={24} className="rounded-full" />
      </div>

      {/* Description */}
      <Skeleton variant="text" width="40%" className="h-4" />

      {/* Task list placeholders */}
      <div className="space-y-3 pt-2">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="flex items-start gap-3 py-2">
            {/* Checkbox */}
            <Skeleton variant="circle" width={20} height={20} className="shrink-0 mt-0.5" />
            {/* Content */}
            <div className="flex-1 space-y-2">
              <Skeleton variant="text" width={`${String(60 + ((i * 15) % 30))}%`} className="h-5" />
              <div className="flex gap-2">
                <Skeleton variant="rectangle" width={24} height={20} className="rounded" />
                <Skeleton variant="text" width={80} className="h-4" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

ViewSkeleton.displayName = 'ViewSkeleton';

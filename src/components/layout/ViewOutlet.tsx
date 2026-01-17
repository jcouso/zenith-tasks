// src/components/layout/ViewOutlet.tsx

import { Suspense, useMemo } from 'react';
import { useViewStore } from '@/stores/viewStore';
import { viewComponentRegistry, isValidViewId } from '@/lib/viewRegistry';
import { ViewSkeleton } from '@/components/ui/ViewSkeleton';

export interface ViewOutletProps {
  /** Test ID for testing */
  'data-testid'?: string;
}

/**
 * ViewOutlet renders the current view based on the view store state.
 *
 * Features:
 * - Lazy loads view components for code splitting
 * - Shows loading skeleton during view transitions
 * - Falls back to inbox for invalid view IDs with console warning
 * - Wraps view in Suspense boundary for async loading
 *
 * The ViewOutlet is the main content area that displays the appropriate
 * view component based on the current view selected in the sidebar.
 */
export function ViewOutlet({ 'data-testid': testId = 'view-outlet' }: ViewOutletProps) {
  const currentView = useViewStore((state) => state.currentView);

  // Get the view component, memoized to prevent recreation
  const ViewComponent = useMemo(() => {
    // Validate view ID and get component (falls back to inbox with warning)
    if (!isValidViewId(currentView)) {
      console.error(`Invalid view ID: ${String(currentView)}, falling back to inbox`);
      return viewComponentRegistry.inbox.component;
    }

    return viewComponentRegistry[currentView].component;
  }, [currentView]);

  return (
    <div className="h-full" data-testid={testId}>
      <Suspense fallback={<ViewSkeleton />}>
        <ViewComponent />
      </Suspense>
    </div>
  );
}

ViewOutlet.displayName = 'ViewOutlet';

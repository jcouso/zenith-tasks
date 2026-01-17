// src/components/layout/MainLayout.tsx

import { cn } from '@/lib/cn';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { QuickCapture } from './QuickCapture';
import { ViewOutlet } from './ViewOutlet';
import { DetailPanel } from './DetailPanel';
import { MobileSidebar } from './SidebarOverlay';
import { useUIStore } from '@/stores/uiStore';
import { useSidebarMode } from '@/hooks/useSidebarMode';

export interface MainLayoutProps {
  /** Additional CSS classes */
  className?: string;
  /** Test ID for testing */
  'data-testid'?: string;
}

/**
 * MainLayout is the primary layout component for the application.
 *
 * Structure:
 * - Sidebar (left, collapsible on desktop, overlay on mobile)
 * - Main content area:
 *   - Header (with mobile menu toggle, search, command palette)
 *   - QuickCapture (fixed at top, always visible)
 *   - ViewOutlet (scrollable content area for current view)
 * - DetailPanel (right, slides in when task is selected)
 *
 * Responsive behavior:
 * - Desktop (>= 1024px): Full three-column layout with collapsible sidebar
 * - Tablet (640px - 1023px): Same as desktop with collapsible sidebar
 * - Mobile (< 640px): Single column with overlay sidebar
 *
 * The layout uses flex containers to ensure proper scroll behavior:
 * - Header and QuickCapture are fixed height (flex-shrink-0)
 * - ViewOutlet fills remaining space and scrolls independently
 * - DetailPanel slides in from the right without affecting main scroll
 */
export function MainLayout({ className, 'data-testid': testId = 'main-layout' }: MainLayoutProps) {
  const selectedTaskId = useUIStore((state) => state.selectedTaskId);
  const detailPanelOpen = useUIStore((state) => state.detailPanelOpen);
  const { isMobile } = useSidebarMode();

  // Show detail panel when a task is selected AND panel is explicitly open
  const showDetailPanel = selectedTaskId !== null && detailPanelOpen;

  return (
    <div className={cn('flex h-screen overflow-hidden', className)} data-testid={testId}>
      {/* Sidebar - hidden on mobile (uses MobileSidebar overlay instead) */}
      <Sidebar />

      {/* Mobile sidebar overlay */}
      {isMobile && <MobileSidebar />}

      {/* Main content area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <Header />

        {/* QuickCapture - fixed at top of main area, outside scroll */}
        <div className="flex-shrink-0 border-b border-border">
          <QuickCapture />
        </div>

        {/* Main content with optional detail panel */}
        <div className="flex-1 flex min-h-0">
          {/* Scrollable view content */}
          <main
            className={cn(
              'flex-1 overflow-auto min-w-0',
              // Reduce width when detail panel is open on larger screens
              showDetailPanel && 'sm:flex-1'
            )}
          >
            <ViewOutlet />
          </main>

          {/* Detail panel - slides in when task is selected */}
          {showDetailPanel && <DetailPanel taskId={selectedTaskId} />}
        </div>
      </div>
    </div>
  );
}

MainLayout.displayName = 'MainLayout';

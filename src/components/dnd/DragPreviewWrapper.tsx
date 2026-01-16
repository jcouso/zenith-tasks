import type { ReactNode } from 'react';

interface DragPreviewWrapperProps {
  children: ReactNode;
}

/**
 * Inner wrapper for drag overlay content that applies visual effects.
 *
 * Design decisions:
 * - Transform effects (rotate/scale) applied here, NOT on DragOverlay container
 *   since @dnd-kit controls the outer transform for positioning
 * - Uses Tailwind's motion-safe: variant to respect prefers-reduced-motion
 * - pointer-events-none prevents interaction with the preview
 */
export function DragPreviewWrapper({ children }: DragPreviewWrapperProps) {
  return (
    <div
      className="motion-safe:rotate-[2deg] motion-safe:scale-105 opacity-90 shadow-lg dark:shadow-gray-900/50 rounded-lg bg-white dark:bg-gray-800 pointer-events-none"
      data-testid="drag-preview-wrapper"
    >
      {children}
    </div>
  );
}

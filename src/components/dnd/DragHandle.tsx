import { GripVertical } from 'lucide-react';
import { cn } from '@/lib/cn';
import type { useDragHandle } from './useDragHandle';

type DragHandleProps = ReturnType<typeof useDragHandle>['dragHandleProps'];

interface DragHandleComponentProps {
  /** Props from useDragHandle hook */
  dragHandleProps: DragHandleProps;
  /** Additional CSS classes */
  className?: string;
}

/**
 * Accessible drag handle component with grip icon.
 *
 * Design decisions:
 * - 44x44px minimum touch target per accessibility guidelines
 * - Keyboard drag only activates when this handle has focus
 * - Visual focus ring for accessibility
 */
export function DragHandle({ dragHandleProps, className }: DragHandleComponentProps) {
  return (
    <button
      type="button"
      {...dragHandleProps}
      aria-label="Drag handle"
      className={cn(
        // Base styles
        'flex items-center justify-center',
        'text-gray-400 hover:text-gray-600 dark:hover:text-gray-300',
        // 44x44 minimum touch target
        'min-h-[44px] min-w-[44px]',
        // Cursor states
        'cursor-grab active:cursor-grabbing',
        // Focus styles
        'focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2',
        // Rounded for focus ring
        'rounded',
        className
      )}
    >
      <GripVertical className="h-4 w-4" aria-hidden="true" />
    </button>
  );
}

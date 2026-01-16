// src/components/ui/KeyboardShortcutsModal/ShortcutCategory.tsx

import { memo } from 'react';
import { cn } from '@/lib/cn';
import {
  type ShortcutDefinition,
  type ShortcutCategory as CategoryType,
  CATEGORY_LABELS,
} from '@/lib/keyboard';
import { ShortcutItem } from './ShortcutItem';

export interface ShortcutCategoryProps {
  /** The category to display */
  category: CategoryType;
  /** Shortcuts in this category */
  shortcuts: ShortcutDefinition[];
  /** Optional additional class name */
  className?: string;
}

/**
 * Renders a category section with header and list of shortcuts.
 * Returns null if no shortcuts are in this category.
 */
export const ShortcutCategory = memo(function ShortcutCategory({
  category,
  shortcuts,
  className,
}: ShortcutCategoryProps) {
  // Don't render anything if there are no shortcuts in this category
  if (shortcuts.length === 0) {
    return null;
  }

  return (
    <div className={cn('space-y-2', className)}>
      <h3 className="text-sm font-semibold text-content-primary uppercase tracking-wide">
        {CATEGORY_LABELS[category]}
      </h3>
      <div className="space-y-0.5">
        {shortcuts.map((shortcut) => (
          <ShortcutItem key={shortcut.id} shortcut={shortcut} />
        ))}
      </div>
    </div>
  );
});

ShortcutCategory.displayName = 'ShortcutCategory';

// src/components/ui/KeyboardShortcutsModal/ShortcutItem.tsx

import { memo } from 'react';
import { cn } from '@/lib/cn';
import {
  type ShortcutDefinition,
  type KeyCombo,
  formatKeyForDisplay,
  getDisplayCombo,
  detectPlatform,
} from '@/lib/keyboard';

export interface ShortcutItemProps {
  /** The shortcut definition to display */
  shortcut: ShortcutDefinition;
  /** Optional additional class name */
  className?: string;
}

/**
 * Renders a single keyboard key badge.
 */
function KeyBadge({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <kbd
      className={cn(
        'inline-flex items-center justify-center',
        'min-w-[1.5rem] h-6 px-1.5',
        'text-xs font-medium font-mono',
        'rounded border',
        'bg-surface-secondary text-content-primary',
        'border-surface-tertiary',
        'shadow-sm',
        className
      )}
    >
      {children}
    </kbd>
  );
}

/**
 * Renders a chord (multiple keys pressed together, like Cmd+K).
 */
function KeyChord({ keys, platform }: { keys: string[]; platform: 'mac' | 'other' }) {
  return (
    <span className="inline-flex items-center gap-0.5">
      {keys.map((key, index) => (
        <span key={index} className="inline-flex items-center">
          {index > 0 && <span className="text-content-muted mx-0.5 text-xs">+</span>}
          <KeyBadge>{formatKeyForDisplay(key, platform)}</KeyBadge>
        </span>
      ))}
    </span>
  );
}

/**
 * Renders multiple alternative key combos (like Delete / Backspace).
 */
function KeyAlternatives({
  combos,
  platform,
  range,
}: {
  combos: KeyCombo[];
  platform: 'mac' | 'other';
  range?: string;
}) {
  // If there's a range specified, display it specially (e.g., 1-4 for priority)
  if (range) {
    const [start, end] = range.split('-');
    return (
      <span className="inline-flex items-center gap-0.5">
        <KeyBadge>{start}</KeyBadge>
        <span className="text-content-muted mx-0.5 text-xs">-</span>
        <KeyBadge>{end}</KeyBadge>
      </span>
    );
  }

  // Filter out duplicate combos for display (e.g., Cmd+K and Ctrl+K should show platform-appropriate one)
  const displayCombos = filterPlatformCombos(combos, platform);

  return (
    <span className="inline-flex items-center flex-wrap gap-1">
      {displayCombos.map((combo, index) => {
        const displayKeys = getDisplayCombo(combo, platform);
        return (
          <span key={index} className="inline-flex items-center">
            {index > 0 && <span className="text-content-muted mx-1 text-xs">/</span>}
            <KeyChord keys={displayKeys} platform={platform} />
          </span>
        );
      })}
    </span>
  );
}

/**
 * Filter combos to show platform-appropriate ones.
 * For Cmd/Ctrl combos, only show the one appropriate for the platform.
 */
function filterPlatformCombos(combos: KeyCombo[], platform: 'mac' | 'other'): KeyCombo[] {
  // Check if we have both Cmd and Ctrl variants
  const hasCmdCombo = combos.some((c) => c.keys.includes('Cmd'));
  const hasCtrlCombo = combos.some((c) => c.keys.includes('Ctrl'));

  if (hasCmdCombo && hasCtrlCombo) {
    // Only show the platform-appropriate one
    if (platform === 'mac') {
      return combos.filter((c) => !c.keys.includes('Ctrl') || c.keys.includes('Cmd'));
    } else {
      return combos.filter((c) => !c.keys.includes('Cmd') || c.keys.includes('Ctrl'));
    }
  }

  return combos;
}

/**
 * Renders a single shortcut row with key combination and description.
 */
export const ShortcutItem = memo(function ShortcutItem({ shortcut, className }: ShortcutItemProps) {
  const platform = detectPlatform();

  return (
    <div className={cn('flex items-center justify-between gap-4 py-1.5', className)}>
      <span className="text-sm text-content-secondary flex-1 min-w-0 truncate">
        {shortcut.description}
      </span>
      <div className="flex-shrink-0">
        <KeyAlternatives
          combos={shortcut.combos}
          platform={platform}
          {...(shortcut.range !== undefined && { range: shortcut.range })}
        />
      </div>
    </div>
  );
});

ShortcutItem.displayName = 'ShortcutItem';

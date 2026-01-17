// src/components/ui/Highlight.tsx

import { memo, useMemo } from 'react';
import { cn } from '@/lib/cn';
import { highlightField } from '@/lib/utils/search';

export interface HighlightProps {
  /** Text to highlight */
  text: string;
  /** Search tokens to highlight */
  tokens: string[];
  /** Additional CSS classes for the container span */
  className?: string;
  /** CSS classes for highlighted matches */
  matchClassName?: string;
  /** Test ID for testing */
  'data-testid'?: string;
}

/**
 * Highlight component renders text with search matches highlighted.
 *
 * Features:
 * - Lazy computation of highlight segments
 * - Memoized for performance in lists
 * - Accessible highlighting via <mark> element
 * - Customizable styling for container and matches
 * - Safe rendering without dangerouslySetInnerHTML
 *
 * @example
 * ```tsx
 * <Highlight
 *   text="Buy groceries for dinner"
 *   tokens={['grocery', 'dinner']}
 * />
 * // Renders: Buy <mark>grocer</mark>ies for <mark>dinner</mark>
 * ```
 */
export const Highlight = memo(function Highlight({
  text,
  tokens,
  className,
  matchClassName,
  'data-testid': testId,
}: HighlightProps) {
  // Compute highlight segments lazily
  const segments = useMemo(() => highlightField(text, tokens), [text, tokens]);

  // No tokens or no text - render plain text
  if (tokens.length === 0 || !text) {
    return (
      <span className={className} data-testid={testId}>
        {text}
      </span>
    );
  }

  return (
    <span className={className} data-testid={testId}>
      {segments.map((segment, index) =>
        segment.isMatch ? (
          <mark
            key={index}
            className={cn(
              // Default highlight styles - yellow background with good contrast
              'bg-yellow-200 dark:bg-yellow-700/50 text-inherit rounded-sm px-0.5',
              matchClassName
            )}
          >
            {segment.text}
          </mark>
        ) : (
          <span key={index}>{segment.text}</span>
        )
      )}
    </span>
  );
});

Highlight.displayName = 'Highlight';

export default Highlight;

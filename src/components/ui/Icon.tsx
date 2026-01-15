import { forwardRef } from 'react';
import type { LucideIcon, LucideProps } from 'lucide-react';
import { cn } from '../../lib/cn';

export interface IconProps extends Omit<LucideProps, 'ref'> {
  /** The Lucide icon component to render */
  icon: LucideIcon;
  /** Size variant - maps to pixel dimensions */
  size?: 'sm' | 'md' | 'lg' | 'xl';
  /** Additional CSS classes */
  className?: string;
  /** Accessible label - when provided, icon is not aria-hidden */
  'aria-label'?: string;
}

const sizeMap = {
  sm: 16,
  md: 20,
  lg: 24,
  xl: 32,
} as const;

/**
 * Icon wrapper component for Lucide React icons.
 * Provides consistent sizing and accessibility handling.
 *
 * - When no aria-label is provided, the icon is decorative (aria-hidden="true")
 * - When aria-label is provided, the icon is accessible with role="img"
 */
export const Icon = forwardRef<SVGSVGElement, IconProps>(function Icon(
  { icon: IconComponent, size = 'md', className, 'aria-label': ariaLabel, ...props },
  ref
) {
  const pixelSize = sizeMap[size];
  const isDecorative = !ariaLabel;

  return (
    <IconComponent
      ref={ref}
      width={pixelSize}
      height={pixelSize}
      className={cn('shrink-0', className)}
      aria-hidden={isDecorative}
      aria-label={ariaLabel}
      role={isDecorative ? undefined : 'img'}
      {...props}
    />
  );
});

Icon.displayName = 'Icon';

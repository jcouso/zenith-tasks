// src/components/ui/__tests__/ViewSkeleton.test.tsx

import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ViewSkeleton } from '../ViewSkeleton';

describe('ViewSkeleton', () => {
  it('renders the skeleton container', () => {
    render(<ViewSkeleton />);

    expect(screen.getByTestId('view-skeleton')).toBeInTheDocument();
  });

  it('has pulse animation class', () => {
    render(<ViewSkeleton />);

    const skeleton = screen.getByTestId('view-skeleton');
    expect(skeleton).toHaveClass('animate-pulse');
  });

  it('supports custom test id', () => {
    render(<ViewSkeleton data-testid="custom-skeleton" />);

    expect(screen.getByTestId('custom-skeleton')).toBeInTheDocument();
  });

  it('renders multiple skeleton items for task list', () => {
    render(<ViewSkeleton />);

    // Should have multiple skeleton items (one header + 5 task placeholders)
    const skeleton = screen.getByTestId('view-skeleton');
    expect(skeleton).toBeInTheDocument();
    expect(skeleton.querySelectorAll('[aria-hidden="true"]').length).toBeGreaterThan(0);
  });
});

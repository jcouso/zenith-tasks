import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import {
  Skeleton,
  SkeletonText,
  SkeletonTaskItem,
  SkeletonTaskList,
} from '../Skeleton';

describe('Skeleton Component', () => {
  describe('base Skeleton', () => {
    it('renders rectangle variant by default', () => {
      const { container } = render(<Skeleton data-testid="skeleton" />);

      const skeleton = screen.getByTestId('skeleton');
      expect(skeleton).toBeInTheDocument();
      expect(skeleton.className).toContain('rounded-md');
    });

    it('renders circle variant for checkbox placeholders', () => {
      render(<Skeleton variant="circle" data-testid="skeleton" />);

      const skeleton = screen.getByTestId('skeleton');
      expect(skeleton.className).toContain('rounded-full');
    });

    it('renders text variant with appropriate styles', () => {
      render(<Skeleton variant="text" data-testid="skeleton" />);

      const skeleton = screen.getByTestId('skeleton');
      expect(skeleton.className).toContain('h-4');
      expect(skeleton.className).toContain('rounded');
    });

    it('accepts custom width as number (pixels)', () => {
      render(<Skeleton width={100} data-testid="skeleton" />);

      const skeleton = screen.getByTestId('skeleton');
      expect(skeleton).toHaveStyle({ width: '100px' });
    });

    it('accepts custom width as string', () => {
      render(<Skeleton width="50%" data-testid="skeleton" />);

      const skeleton = screen.getByTestId('skeleton');
      expect(skeleton).toHaveStyle({ width: '50%' });
    });

    it('accepts custom height as number (pixels)', () => {
      render(<Skeleton height={24} data-testid="skeleton" />);

      const skeleton = screen.getByTestId('skeleton');
      expect(skeleton).toHaveStyle({ height: '24px' });
    });

    it('accepts custom height as string', () => {
      render(<Skeleton height="2rem" data-testid="skeleton" />);

      const skeleton = screen.getByTestId('skeleton');
      expect(skeleton).toHaveStyle({ height: '2rem' });
    });

    it('has pulse animation class', () => {
      render(<Skeleton data-testid="skeleton" />);

      const skeleton = screen.getByTestId('skeleton');
      expect(skeleton.className).toContain('animate-pulse');
    });

    it('has aria-hidden for accessibility', () => {
      render(<Skeleton data-testid="skeleton" />);

      const skeleton = screen.getByTestId('skeleton');
      expect(skeleton).toHaveAttribute('aria-hidden', 'true');
    });

    it('accepts custom className', () => {
      render(<Skeleton className="custom-skeleton" data-testid="skeleton" />);

      const skeleton = screen.getByTestId('skeleton');
      expect(skeleton.className).toContain('custom-skeleton');
    });

    it('has background color classes for light and dark mode', () => {
      render(<Skeleton data-testid="skeleton" />);

      const skeleton = screen.getByTestId('skeleton');
      expect(skeleton.className).toContain('bg-gray-200');
      expect(skeleton.className).toContain('dark:bg-gray-700');
    });
  });

  describe('SkeletonText', () => {
    it('renders with default 100% width', () => {
      const { container } = render(<SkeletonText />);

      const skeleton = container.firstChild as HTMLElement;
      expect(skeleton).toHaveStyle({ width: '100%' });
    });

    it('renders with custom width', () => {
      const { container } = render(<SkeletonText width="80%" />);

      const skeleton = container.firstChild as HTMLElement;
      expect(skeleton).toHaveStyle({ width: '80%' });
    });

    it('has h-4 height class', () => {
      const { container } = render(<SkeletonText />);

      const skeleton = container.firstChild as HTMLElement;
      expect(skeleton.className).toContain('h-4');
    });

    it('accepts custom className', () => {
      const { container } = render(<SkeletonText className="my-text" />);

      const skeleton = container.firstChild as HTMLElement;
      expect(skeleton.className).toContain('my-text');
    });
  });

  describe('SkeletonTaskItem', () => {
    it('renders task item structure with checkbox and title', () => {
      render(<SkeletonTaskItem />);

      const taskItem = screen.getByTestId('skeleton-task-item');
      expect(taskItem).toBeInTheDocument();
    });

    it('has aria-hidden for accessibility', () => {
      render(<SkeletonTaskItem />);

      const taskItem = screen.getByTestId('skeleton-task-item');
      expect(taskItem).toHaveAttribute('aria-hidden', 'true');
    });

    it('does not show metadata by default', () => {
      const { container } = render(<SkeletonTaskItem />);

      // Should have checkbox and title skeletons, but limited content
      const skeletons = container.querySelectorAll('[aria-hidden="true"]');
      // Main container (1) + checkbox (1) + title (1) = 3
      expect(skeletons.length).toBeLessThanOrEqual(4);
    });

    it('shows metadata when showMetadata is true', () => {
      const { container } = render(<SkeletonTaskItem showMetadata />);

      // Should have more skeleton elements for metadata
      const skeletons = container.querySelectorAll('[aria-hidden="true"]');
      // Main container + checkbox + title + priority badge + date + tag = 6+
      expect(skeletons.length).toBeGreaterThan(4);
    });

    it('accepts custom className', () => {
      render(<SkeletonTaskItem className="custom-item" />);

      const taskItem = screen.getByTestId('skeleton-task-item');
      expect(taskItem.className).toContain('custom-item');
    });
  });

  describe('SkeletonTaskList', () => {
    it('renders correct count of items (default 5)', () => {
      render(<SkeletonTaskList />);

      const taskItems = screen.getAllByTestId('skeleton-task-item');
      expect(taskItems).toHaveLength(5);
    });

    it('renders custom count of items', () => {
      render(<SkeletonTaskList count={3} />);

      const taskItems = screen.getAllByTestId('skeleton-task-item');
      expect(taskItems).toHaveLength(3);
    });

    it('clamps count to minimum of 1', () => {
      render(<SkeletonTaskList count={0} />);

      const taskItems = screen.getAllByTestId('skeleton-task-item');
      expect(taskItems).toHaveLength(1);
    });

    it('clamps count to maximum of 10', () => {
      render(<SkeletonTaskList count={15} />);

      const taskItems = screen.getAllByTestId('skeleton-task-item');
      expect(taskItems).toHaveLength(10);
    });

    it('clamps negative count to 1', () => {
      render(<SkeletonTaskList count={-5} />);

      const taskItems = screen.getAllByTestId('skeleton-task-item');
      expect(taskItems).toHaveLength(1);
    });

    it('passes showMetadata to child items', () => {
      const { container } = render(
        <SkeletonTaskList count={2} showMetadata />
      );

      // Each item should have metadata skeletons
      const taskItems = screen.getAllByTestId('skeleton-task-item');
      taskItems.forEach((item) => {
        // Each item with metadata should have more than basic skeleton elements
        const itemSkeletons = item.querySelectorAll('[aria-hidden="true"]');
        expect(itemSkeletons.length).toBeGreaterThan(1);
      });
    });

    it('has role="status" on container', () => {
      render(<SkeletonTaskList />);

      const list = screen.getByTestId('skeleton-task-list');
      expect(list).toHaveAttribute('role', 'status');
    });

    it('has aria-busy="true" on container', () => {
      render(<SkeletonTaskList />);

      const list = screen.getByTestId('skeleton-task-list');
      expect(list).toHaveAttribute('aria-busy', 'true');
    });

    it('has aria-label for accessibility', () => {
      render(<SkeletonTaskList />);

      const list = screen.getByTestId('skeleton-task-list');
      expect(list).toHaveAttribute('aria-label', 'Loading tasks');
    });

    it('accepts custom className', () => {
      render(<SkeletonTaskList className="custom-list" />);

      const list = screen.getByTestId('skeleton-task-list');
      expect(list.className).toContain('custom-list');
    });
  });

  describe('reduced motion', () => {
    it('skeleton elements use animate-pulse which is handled by globals.css', () => {
      // Note: The actual reduced motion handling is done via globals.css
      // which applies animation-duration: 0.01ms to all elements when
      // prefers-reduced-motion is set.
      render(<Skeleton data-testid="skeleton" />);

      const skeleton = screen.getByTestId('skeleton');
      expect(skeleton.className).toContain('animate-pulse');
    });
  });
});

import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Skeleton, SkeletonText, SkeletonTaskItem, SkeletonTaskList } from '../Skeleton';

describe('Skeleton Component', () => {
  describe('base Skeleton', () => {
    it('renders rectangle variant by default', () => {
      render(<Skeleton data-testid="skeleton" />);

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

      // Verify checkbox placeholder exists
      const checkbox = screen.getByTestId('skeleton-checkbox');
      expect(checkbox).toBeInTheDocument();

      // Verify title placeholder exists
      const title = screen.getByTestId('skeleton-title');
      expect(title).toBeInTheDocument();
    });

    it('has aria-hidden for accessibility', () => {
      render(<SkeletonTaskItem />);

      const taskItem = screen.getByTestId('skeleton-task-item');
      expect(taskItem).toHaveAttribute('aria-hidden', 'true');
    });

    it('does not show metadata by default', () => {
      render(<SkeletonTaskItem />);

      // Metadata container should not exist
      expect(screen.queryByTestId('skeleton-metadata')).not.toBeInTheDocument();
    });

    it('shows metadata when showMetadata is true', () => {
      render(<SkeletonTaskItem showMetadata />);

      // Metadata container should exist
      expect(screen.getByTestId('skeleton-metadata')).toBeInTheDocument();
    });

    it('uses deterministic title width based on index (index 0 = 75%)', () => {
      render(<SkeletonTaskItem index={0} />);

      const title = screen.getByTestId('skeleton-title');
      expect(title).toHaveStyle({ width: '75%' });
    });

    it('uses deterministic title width based on index (index 1 = 60%)', () => {
      render(<SkeletonTaskItem index={1} />);

      const title = screen.getByTestId('skeleton-title');
      expect(title).toHaveStyle({ width: '60%' });
    });

    it('uses deterministic title width based on index (index 2 = 85%)', () => {
      render(<SkeletonTaskItem index={2} />);

      const title = screen.getByTestId('skeleton-title');
      expect(title).toHaveStyle({ width: '85%' });
    });

    it('uses deterministic title width based on index (index 3 = 70%)', () => {
      render(<SkeletonTaskItem index={3} />);

      const title = screen.getByTestId('skeleton-title');
      expect(title).toHaveStyle({ width: '70%' });
    });

    it('uses deterministic title width based on index (index 4 = 90%)', () => {
      render(<SkeletonTaskItem index={4} />);

      const title = screen.getByTestId('skeleton-title');
      expect(title).toHaveStyle({ width: '90%' });
    });

    it('cycles through widths for indices beyond 4', () => {
      render(<SkeletonTaskItem index={5} />);

      const title = screen.getByTestId('skeleton-title');
      // Index 5 should cycle back to index 0's width (75%)
      expect(title).toHaveStyle({ width: '75%' });
    });

    it('accepts custom className', () => {
      render(<SkeletonTaskItem className="custom-item" />);

      const taskItem = screen.getByTestId('skeleton-task-item');
      expect(taskItem.className).toContain('custom-item');
    });

    it('accepts custom data-testid', () => {
      render(<SkeletonTaskItem data-testid="my-skeleton-item" />);

      expect(screen.getByTestId('my-skeleton-item')).toBeInTheDocument();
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
      render(<SkeletonTaskList count={2} showMetadata />);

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

    it('accepts custom data-testid', () => {
      render(<SkeletonTaskList data-testid="my-skeleton-list" />);

      expect(screen.getByTestId('my-skeleton-list')).toBeInTheDocument();
    });

    it('passes correct index to each SkeletonTaskItem for deterministic widths', () => {
      render(<SkeletonTaskList count={5} />);

      // Verify each item has a different width based on its index
      const titles = screen.getAllByTestId('skeleton-title');
      expect(titles[0]).toHaveStyle({ width: '75%' });
      expect(titles[1]).toHaveStyle({ width: '60%' });
      expect(titles[2]).toHaveStyle({ width: '85%' });
      expect(titles[3]).toHaveStyle({ width: '70%' });
      expect(titles[4]).toHaveStyle({ width: '90%' });
    });

    describe('gap prop', () => {
      it('applies small gap with space-y-1 class', () => {
        render(<SkeletonTaskList gap="sm" />);

        const list = screen.getByTestId('skeleton-task-list');
        expect(list.className).toContain('space-y-1');
      });

      it('applies medium gap with space-y-0 class (default)', () => {
        render(<SkeletonTaskList gap="md" />);

        const list = screen.getByTestId('skeleton-task-list');
        expect(list.className).toContain('space-y-0');
      });

      it('applies large gap with space-y-2 class', () => {
        render(<SkeletonTaskList gap="lg" />);

        const list = screen.getByTestId('skeleton-task-list');
        expect(list.className).toContain('space-y-2');
      });

      it('defaults to medium gap when gap prop not provided', () => {
        render(<SkeletonTaskList />);

        const list = screen.getByTestId('skeleton-task-list');
        expect(list.className).toContain('space-y-0');
      });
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

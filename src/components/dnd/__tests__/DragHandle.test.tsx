import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { DragHandle } from '../DragHandle';

// Mock drag handle props matching useDragHandle return type
function createMockDragHandleProps(overrides = {}) {
  return {
    ref: vi.fn(),
    role: 'button',
    tabIndex: 0,
    'aria-describedby': 'dnd-description',
    'aria-disabled': false,
    'aria-pressed': false,
    'aria-roledescription': 'sortable',
    ...overrides,
  };
}

describe('DragHandle', () => {
  describe('rendering', () => {
    it('renders as a button element', () => {
      render(<DragHandle dragHandleProps={createMockDragHandleProps()} />);

      expect(screen.getByRole('button')).toBeInTheDocument();
    });

    it('renders grip icon', () => {
      render(<DragHandle dragHandleProps={createMockDragHandleProps()} />);

      const button = screen.getByRole('button');
      const svg = button.querySelector('svg');
      expect(svg).toBeInTheDocument();
    });

    it('has button type to prevent form submission', () => {
      render(<DragHandle dragHandleProps={createMockDragHandleProps()} />);

      const button = screen.getByRole('button');
      expect(button).toHaveAttribute('type', 'button');
    });
  });

  describe('accessibility', () => {
    it('has accessible aria-label', () => {
      render(<DragHandle dragHandleProps={createMockDragHandleProps()} />);

      const button = screen.getByRole('button');
      expect(button).toHaveAttribute('aria-label', 'Drag handle');
    });

    it('icon is hidden from screen readers', () => {
      render(<DragHandle dragHandleProps={createMockDragHandleProps()} />);

      const button = screen.getByRole('button');
      const svg = button.querySelector('svg');
      expect(svg).toHaveAttribute('aria-hidden', 'true');
    });

    it('meets 44x44 minimum touch target size', () => {
      render(<DragHandle dragHandleProps={createMockDragHandleProps()} />);

      const button = screen.getByRole('button');
      // Using Tailwind classes for minimum dimensions
      expect(button).toHaveClass('min-h-[44px]');
      expect(button).toHaveClass('min-w-[44px]');
    });

    it('has focus visible styles', () => {
      render(<DragHandle dragHandleProps={createMockDragHandleProps()} />);

      const button = screen.getByRole('button');
      expect(button).toHaveClass('focus:outline-none');
      expect(button).toHaveClass('focus-visible:ring-2');
      expect(button).toHaveClass('focus-visible:ring-blue-500');
      expect(button).toHaveClass('focus-visible:ring-offset-2');
    });

    it('spreads dragHandleProps onto button', () => {
      const mockRef = vi.fn();
      const props = createMockDragHandleProps({
        ref: mockRef,
        'data-custom': 'test',
      });

      render(<DragHandle dragHandleProps={props} />);

      const button = screen.getByRole('button');
      expect(button).toHaveAttribute('data-custom', 'test');
    });
  });

  describe('cursor styles', () => {
    it('has grab cursor by default', () => {
      render(<DragHandle dragHandleProps={createMockDragHandleProps()} />);

      const button = screen.getByRole('button');
      expect(button).toHaveClass('cursor-grab');
    });

    it('has grabbing cursor when active', () => {
      render(<DragHandle dragHandleProps={createMockDragHandleProps()} />);

      const button = screen.getByRole('button');
      expect(button).toHaveClass('active:cursor-grabbing');
    });
  });

  describe('visual styles', () => {
    it('has subtle color by default', () => {
      render(<DragHandle dragHandleProps={createMockDragHandleProps()} />);

      const button = screen.getByRole('button');
      expect(button).toHaveClass('text-gray-400');
    });

    it('has darker color on hover', () => {
      render(<DragHandle dragHandleProps={createMockDragHandleProps()} />);

      const button = screen.getByRole('button');
      expect(button).toHaveClass('hover:text-gray-600');
    });

    it('supports dark mode hover', () => {
      render(<DragHandle dragHandleProps={createMockDragHandleProps()} />);

      const button = screen.getByRole('button');
      expect(button).toHaveClass('dark:hover:text-gray-300');
    });

    it('is rounded for focus ring', () => {
      render(<DragHandle dragHandleProps={createMockDragHandleProps()} />);

      const button = screen.getByRole('button');
      expect(button).toHaveClass('rounded');
    });
  });

  describe('className prop', () => {
    it('accepts additional className', () => {
      render(<DragHandle dragHandleProps={createMockDragHandleProps()} className="custom-class" />);

      const button = screen.getByRole('button');
      expect(button).toHaveClass('custom-class');
    });

    it('merges custom className with default classes', () => {
      render(<DragHandle dragHandleProps={createMockDragHandleProps()} className="mr-2" />);

      const button = screen.getByRole('button');
      expect(button).toHaveClass('mr-2');
      expect(button).toHaveClass('cursor-grab');
    });
  });

  describe('interaction', () => {
    it('can be focused', () => {
      render(<DragHandle dragHandleProps={createMockDragHandleProps()} />);

      const button = screen.getByRole('button');
      button.focus();

      expect(document.activeElement).toBe(button);
    });

    it('calls event handlers from props', () => {
      const onPointerDown = vi.fn();
      const props = createMockDragHandleProps({
        onPointerDown,
      });

      render(<DragHandle dragHandleProps={props} />);

      const button = screen.getByRole('button');
      fireEvent.pointerDown(button);

      expect(onPointerDown).toHaveBeenCalledTimes(1);
    });

    it('calls keyboard handlers from props', () => {
      const onKeyDown = vi.fn();
      const props = createMockDragHandleProps({
        onKeyDown,
      });

      render(<DragHandle dragHandleProps={props} />);

      const button = screen.getByRole('button');
      fireEvent.keyDown(button, { key: 'Enter' });

      expect(onKeyDown).toHaveBeenCalledTimes(1);
    });
  });

  describe('icon sizing', () => {
    it('renders icon at 4x4 size', () => {
      render(<DragHandle dragHandleProps={createMockDragHandleProps()} />);

      const button = screen.getByRole('button');
      const svg = button.querySelector('svg');

      expect(svg).toHaveClass('h-4');
      expect(svg).toHaveClass('w-4');
    });
  });
});

import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { DragPreviewWrapper } from '../DragPreviewWrapper';

describe('DragPreviewWrapper', () => {
  describe('rendering', () => {
    it('renders children', () => {
      render(
        <DragPreviewWrapper>
          <span>Preview Content</span>
        </DragPreviewWrapper>
      );

      expect(screen.getByText('Preview Content')).toBeInTheDocument();
    });

    it('renders multiple children', () => {
      render(
        <DragPreviewWrapper>
          <span>First</span>
          <span>Second</span>
        </DragPreviewWrapper>
      );

      expect(screen.getByText('First')).toBeInTheDocument();
      expect(screen.getByText('Second')).toBeInTheDocument();
    });

    it('has correct test id', () => {
      render(
        <DragPreviewWrapper>
          <span>Content</span>
        </DragPreviewWrapper>
      );

      expect(screen.getByTestId('drag-preview-wrapper')).toBeInTheDocument();
    });
  });

  describe('styling', () => {
    it('applies shadow class for depth effect', () => {
      render(
        <DragPreviewWrapper>
          <span>Content</span>
        </DragPreviewWrapper>
      );

      const wrapper = screen.getByTestId('drag-preview-wrapper');
      expect(wrapper).toHaveClass('shadow-lg');
    });

    it('applies motion-safe transform classes', () => {
      render(
        <DragPreviewWrapper>
          <span>Content</span>
        </DragPreviewWrapper>
      );

      const wrapper = screen.getByTestId('drag-preview-wrapper');
      // Uses motion-safe: prefix for accessibility
      expect(wrapper).toHaveClass('motion-safe:rotate-[2deg]');
      expect(wrapper).toHaveClass('motion-safe:scale-105');
    });

    it('applies opacity for visual feedback', () => {
      render(
        <DragPreviewWrapper>
          <span>Content</span>
        </DragPreviewWrapper>
      );

      const wrapper = screen.getByTestId('drag-preview-wrapper');
      expect(wrapper).toHaveClass('opacity-90');
    });

    it('applies pointer-events-none to prevent interaction', () => {
      render(
        <DragPreviewWrapper>
          <span>Content</span>
        </DragPreviewWrapper>
      );

      const wrapper = screen.getByTestId('drag-preview-wrapper');
      expect(wrapper).toHaveClass('pointer-events-none');
    });

    it('applies background color classes', () => {
      render(
        <DragPreviewWrapper>
          <span>Content</span>
        </DragPreviewWrapper>
      );

      const wrapper = screen.getByTestId('drag-preview-wrapper');
      expect(wrapper).toHaveClass('bg-white');
      expect(wrapper).toHaveClass('dark:bg-gray-800');
    });

    it('applies rounded border class', () => {
      render(
        <DragPreviewWrapper>
          <span>Content</span>
        </DragPreviewWrapper>
      );

      const wrapper = screen.getByTestId('drag-preview-wrapper');
      expect(wrapper).toHaveClass('rounded-lg');
    });

    it('applies dark mode shadow classes', () => {
      render(
        <DragPreviewWrapper>
          <span>Content</span>
        </DragPreviewWrapper>
      );

      const wrapper = screen.getByTestId('drag-preview-wrapper');
      expect(wrapper).toHaveClass('dark:shadow-gray-900/50');
    });
  });

  describe('reduced motion support', () => {
    it('uses motion-safe prefix for transform properties', () => {
      // This ensures transforms are disabled when prefers-reduced-motion is set
      render(
        <DragPreviewWrapper>
          <span>Content</span>
        </DragPreviewWrapper>
      );

      const wrapper = screen.getByTestId('drag-preview-wrapper');

      // Verify motion-safe prefix is used (not raw transform)
      const classList = Array.from(wrapper.classList);
      const rotateClass = classList.find((c) => c.includes('rotate'));
      const scaleClass = classList.find((c) => c.includes('scale'));

      expect(rotateClass).toBe('motion-safe:rotate-[2deg]');
      expect(scaleClass).toBe('motion-safe:scale-105');
    });
  });

  describe('nested elements', () => {
    it('renders complex children correctly', () => {
      render(
        <DragPreviewWrapper>
          <div className="task-preview">
            <span className="title">Task Title</span>
            <span className="priority">P1</span>
          </div>
        </DragPreviewWrapper>
      );

      expect(screen.getByText('Task Title')).toBeInTheDocument();
      expect(screen.getByText('P1')).toBeInTheDocument();
    });
  });
});

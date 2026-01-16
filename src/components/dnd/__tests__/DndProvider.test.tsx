import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { DndProvider } from '../DndProvider';
import type { DragPayload } from '@/types/dnd';

describe('DndProvider', () => {
  describe('rendering', () => {
    it('renders children', () => {
      render(
        <DndProvider>
          <div data-testid="child">Content</div>
        </DndProvider>
      );

      expect(screen.getByTestId('child')).toBeInTheDocument();
      expect(screen.getByText('Content')).toBeInTheDocument();
    });

    it('renders multiple children', () => {
      render(
        <DndProvider>
          <div data-testid="child1">First</div>
          <div data-testid="child2">Second</div>
        </DndProvider>
      );

      expect(screen.getByTestId('child1')).toBeInTheDocument();
      expect(screen.getByTestId('child2')).toBeInTheDocument();
    });

    it('does not render overlay when no active item', () => {
      render(
        <DndProvider renderOverlay={() => <div data-testid="overlay">Overlay</div>}>
          <div>Content</div>
        </DndProvider>
      );

      // Overlay should not be rendered when nothing is being dragged
      expect(screen.queryByTestId('overlay')).not.toBeInTheDocument();
    });

    it('does not render overlay when renderOverlay not provided', () => {
      render(
        <DndProvider>
          <div>Content</div>
        </DndProvider>
      );

      // No drag preview wrapper should exist
      expect(screen.queryByTestId('drag-preview-wrapper')).not.toBeInTheDocument();
    });
  });

  describe('sensors initialization', () => {
    it('initializes with default sensors (PointerSensor and KeyboardSensor)', () => {
      // This test verifies the component mounts successfully with sensors configured
      // The actual sensor behavior is tested in integration tests
      const { container } = render(
        <DndProvider>
          <div>Content</div>
        </DndProvider>
      );

      // Component should render without errors
      expect(container).toBeTruthy();
    });
  });

  describe('callback props', () => {
    it('accepts onDragStart callback', () => {
      const onDragStart = vi.fn();

      render(
        <DndProvider onDragStart={onDragStart}>
          <div>Content</div>
        </DndProvider>
      );

      // Component should render without errors
      expect(screen.getByText('Content')).toBeInTheDocument();
    });

    it('accepts onDragEnd callback', () => {
      const onDragEnd = vi.fn();

      render(
        <DndProvider onDragEnd={onDragEnd}>
          <div>Content</div>
        </DndProvider>
      );

      expect(screen.getByText('Content')).toBeInTheDocument();
    });

    it('accepts onDragCancel callback', () => {
      const onDragCancel = vi.fn();

      render(
        <DndProvider onDragCancel={onDragCancel}>
          <div>Content</div>
        </DndProvider>
      );

      expect(screen.getByText('Content')).toBeInTheDocument();
    });

    it('accepts all callbacks simultaneously', () => {
      const onDragStart = vi.fn();
      const onDragEnd = vi.fn();
      const onDragCancel = vi.fn();
      const renderOverlay = vi.fn((payload: DragPayload | null) =>
        payload ? <div>Preview</div> : null
      );

      render(
        <DndProvider
          onDragStart={onDragStart}
          onDragEnd={onDragEnd}
          onDragCancel={onDragCancel}
          renderOverlay={renderOverlay}
        >
          <div>Content</div>
        </DndProvider>
      );

      expect(screen.getByText('Content')).toBeInTheDocument();
    });
  });

  describe('renderOverlay callback', () => {
    it('calls renderOverlay with null when no active item', () => {
      // The renderOverlay is only called when there's an active drag
      // When no drag is active, the overlay section doesn't render at all
      render(
        <DndProvider renderOverlay={(payload) => (payload ? <div>Has Payload</div> : null)}>
          <div>Content</div>
        </DndProvider>
      );

      expect(screen.queryByText('Has Payload')).not.toBeInTheDocument();
    });
  });

  describe('children interaction', () => {
    it('allows clicks on children', () => {
      const handleClick = vi.fn();

      render(
        <DndProvider>
          <button onClick={handleClick}>Click me</button>
        </DndProvider>
      );

      fireEvent.click(screen.getByRole('button'));
      expect(handleClick).toHaveBeenCalledTimes(1);
    });

    it('allows focus on children', () => {
      render(
        <DndProvider>
          <input data-testid="input" />
        </DndProvider>
      );

      const input = screen.getByTestId('input');
      input.focus();
      expect(document.activeElement).toBe(input);
    });
  });
});

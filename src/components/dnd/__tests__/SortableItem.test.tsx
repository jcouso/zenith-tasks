import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { DndContext } from '@dnd-kit/core';
import { SortableContext } from '@dnd-kit/sortable';
import { SortableItem } from '../SortableItem';

// Mock for media query
type MediaQueryListener = (event: MediaQueryListEvent) => void;
const listenerMap = new Map<string, Set<MediaQueryListener>>();

function createMockMediaQueryList(query: string, matches: boolean): MediaQueryList {
  if (!listenerMap.has(query)) {
    listenerMap.set(query, new Set());
  }

  const listeners = listenerMap.get(query)!;

  return {
    matches,
    media: query,
    onchange: null,
    addListener: vi.fn((listener: MediaQueryListener) => {
      listeners.add(listener);
    }),
    removeListener: vi.fn((listener: MediaQueryListener) => {
      listeners.delete(listener);
    }),
    addEventListener: vi.fn((type: string, listener: MediaQueryListener) => {
      if (type === 'change') {
        listeners.add(listener);
      }
    }),
    removeEventListener: vi.fn((type: string, listener: MediaQueryListener) => {
      if (type === 'change') {
        listeners.delete(listener);
      }
    }),
    dispatchEvent: vi.fn(),
  } as unknown as MediaQueryList;
}

// Wrapper to provide required DnD context
function TestWrapper({ children }: { children: React.ReactNode }) {
  return (
    <DndContext>
      <SortableContext items={['item-1', 'item-2', 'item-3']}>{children}</SortableContext>
    </DndContext>
  );
}

describe('SortableItem', () => {
  let originalMatchMedia: typeof window.matchMedia;

  beforeEach(() => {
    originalMatchMedia = window.matchMedia;
    listenerMap.clear();
  });

  afterEach(() => {
    window.matchMedia = originalMatchMedia;
    listenerMap.clear();
  });

  it('renders children with render props', () => {
    window.matchMedia = vi.fn((query: string) => createMockMediaQueryList(query, false));

    render(
      <TestWrapper>
        <SortableItem id="item-1">
          {({ setNodeRef, style }) => (
            <div ref={setNodeRef} style={style} data-testid="sortable-item">
              Test Content
            </div>
          )}
        </SortableItem>
      </TestWrapper>
    );

    expect(screen.getByTestId('sortable-item')).toBeInTheDocument();
    expect(screen.getByText('Test Content')).toBeInTheDocument();
  });

  it('provides attributes to render function', () => {
    window.matchMedia = vi.fn((query: string) => createMockMediaQueryList(query, false));

    render(
      <TestWrapper>
        <SortableItem id="item-1">
          {({ setNodeRef, style, attributes }) => (
            <div ref={setNodeRef} style={style} data-testid="sortable-item" {...attributes}>
              Test Content
            </div>
          )}
        </SortableItem>
      </TestWrapper>
    );

    const item = screen.getByTestId('sortable-item');
    // useSortable provides role and tabIndex attributes
    expect(item).toHaveAttribute('role', 'button');
    expect(item).toHaveAttribute('tabindex', '0');
  });

  it('provides style object with transform property', () => {
    window.matchMedia = vi.fn((query: string) => createMockMediaQueryList(query, false));

    let capturedStyle: React.CSSProperties | null = null;

    render(
      <TestWrapper>
        <SortableItem id="item-1">
          {({ setNodeRef, style }) => {
            capturedStyle = style;
            return (
              <div ref={setNodeRef} style={style} data-testid="sortable-item">
                Test
              </div>
            );
          }}
        </SortableItem>
      </TestWrapper>
    );

    // Style object should include transform (even if null when not dragging)
    expect(capturedStyle).toHaveProperty('transform');
    expect(capturedStyle).toHaveProperty('transition');
    expect(capturedStyle).toHaveProperty('opacity');
  });

  it('sets transition to none when reduced motion is preferred', () => {
    window.matchMedia = vi.fn((query: string) => {
      const matches = query === '(prefers-reduced-motion: reduce)';
      return createMockMediaQueryList(query, matches);
    });

    const capturedStyle: { value: React.CSSProperties | null } = { value: null };

    render(
      <TestWrapper>
        <SortableItem id="item-1">
          {({ setNodeRef, style }) => {
            capturedStyle.value = style;
            return (
              <div ref={setNodeRef} style={style} data-testid="sortable-item">
                Test
              </div>
            );
          }}
        </SortableItem>
      </TestWrapper>
    );

    expect(capturedStyle.value?.transition).toBe('none');
  });

  it('provides isDragging and isOver state', () => {
    window.matchMedia = vi.fn((query: string) => createMockMediaQueryList(query, false));

    let capturedIsDragging = true; // Set to true to verify it changes
    let capturedIsOver = true;

    render(
      <TestWrapper>
        <SortableItem id="item-1">
          {({ setNodeRef, style, isDragging, isOver }) => {
            capturedIsDragging = isDragging;
            capturedIsOver = isOver;
            return (
              <div ref={setNodeRef} style={style}>
                Test
              </div>
            );
          }}
        </SortableItem>
      </TestWrapper>
    );

    // When not actively dragging, these should be false
    expect(capturedIsDragging).toBe(false);
    expect(capturedIsOver).toBe(false);
  });

  it('respects disabled prop', () => {
    window.matchMedia = vi.fn((query: string) => createMockMediaQueryList(query, false));

    render(
      <TestWrapper>
        <SortableItem id="item-1" disabled>
          {({ setNodeRef, style, attributes }) => (
            <div ref={setNodeRef} style={style} {...attributes} data-testid="sortable-item">
              Disabled Item
            </div>
          )}
        </SortableItem>
      </TestWrapper>
    );

    const item = screen.getByTestId('sortable-item');
    expect(item).toBeInTheDocument();
    // When disabled, the item should still render but not be draggable
    // The disabled state is handled internally by useSortable
  });

  it('applies opacity 1 when not dragging', () => {
    window.matchMedia = vi.fn((query: string) => createMockMediaQueryList(query, false));

    const capturedStyle: { value: React.CSSProperties | null } = { value: null };

    render(
      <TestWrapper>
        <SortableItem id="item-1">
          {({ setNodeRef, style }) => {
            capturedStyle.value = style;
            return (
              <div ref={setNodeRef} style={style}>
                Test
              </div>
            );
          }}
        </SortableItem>
      </TestWrapper>
    );

    expect(capturedStyle.value?.opacity).toBe(1);
  });

  it('renders multiple sortable items', () => {
    window.matchMedia = vi.fn((query: string) => createMockMediaQueryList(query, false));

    render(
      <TestWrapper>
        <SortableItem id="item-1">
          {({ setNodeRef, style }) => (
            <div ref={setNodeRef} style={style}>
              First
            </div>
          )}
        </SortableItem>
        <SortableItem id="item-2">
          {({ setNodeRef, style }) => (
            <div ref={setNodeRef} style={style}>
              Second
            </div>
          )}
        </SortableItem>
      </TestWrapper>
    );

    expect(screen.getByText('First')).toBeInTheDocument();
    expect(screen.getByText('Second')).toBeInTheDocument();
  });
});

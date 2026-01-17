// src/components/views/__tests__/SearchView.test.tsx

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SearchView } from '../SearchView';
import { useUIStore } from '@/stores/uiStore';
import { useTaskStore } from '@/stores/taskStore';
import { useSearchStore } from '@/stores/searchStore';
import type { Task, TaskStatus } from '@/types';

/**
 * SearchView tests focus on:
 * - Header rendering with search input
 * - Empty state and initial state rendering
 * - No results state rendering
 * - Recent searches display and interaction
 * - Search results display
 *
 * Note: VirtualTaskList may not render individual items in jsdom
 * due to AutoSizer requiring DOM measurements.
 */

// Helper to create a mock task
function createMockTask(overrides: Partial<Task> = {}): Task {
  const id = overrides.id ?? `task-${Math.random().toString(36).slice(2)}`;
  return {
    id,
    title: `Task ${id}`,
    description: null,
    status: 'inbox' as TaskStatus,
    priority: 'p3',
    dueDate: null,
    dueTime: null,
    tags: [],
    project: null,
    recurrence: null,
    subtasks: [],
    notes: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    completedAt: null,
    order: 0,
    ...overrides,
  };
}

// Mock localStorage
const localStorageMock = {
  getItem: vi.fn(() => null),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn(),
};

Object.defineProperty(window, 'localStorage', {
  value: localStorageMock,
  writable: true,
});

// Reset stores between tests
function resetStores() {
  useUIStore.setState({
    sidebarCollapsed: false,
    mobileSidebarOpen: false,
    detailPanelOpen: false,
    selectedTaskId: null,
    currentSelectionIndex: -1,
    isShortcutsModalOpen: false,
    isCommandPaletteOpen: false,
    themePreference: 'system',
    systemTheme: 'light',
    activeOverlay: null,
    justCreatedTaskId: null,
  });

  useTaskStore.setState({
    tasks: {},
    taskIds: [],
    isLoading: false,
    isHydrated: true,
    hydrateError: null,
  });

  useSearchStore.setState({
    query: '',
    debouncedQuery: '',
    results: [],
    totalMatches: 0,
    isSearching: false,
    recentSearches: [],
  });

  localStorageMock.clear();
  localStorageMock.getItem.mockReturnValue(null);
}

describe('SearchView', () => {
  beforeEach(() => {
    resetStores();
    vi.useFakeTimers({ shouldAdvanceTime: true });
    Element.prototype.scrollIntoView = vi.fn();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  describe('header rendering', () => {
    it('renders the search header with correct title', () => {
      render(<SearchView />);

      const heading = screen.getByRole('heading', { level: 1 });
      expect(heading).toHaveTextContent('Search');
    });

    it('renders the search input', () => {
      render(<SearchView />);

      expect(screen.getByRole('combobox')).toBeInTheDocument();
    });

    it('renders placeholder text in search input', () => {
      render(<SearchView />);

      expect(
        screen.getByPlaceholderText(/search tasks by title, description, or notes/i)
      ).toBeInTheDocument();
    });
  });

  describe('initial state (no query, no history)', () => {
    it('renders initial state message', () => {
      render(<SearchView />);

      expect(screen.getByText(/search your tasks/i)).toBeInTheDocument();
    });

    it('shows keyboard shortcut hint', () => {
      render(<SearchView />);

      expect(screen.getByText(/\//)).toBeInTheDocument();
      expect(screen.getByText(/to focus search/i)).toBeInTheDocument();
    });
  });

  describe('empty state with recent searches', () => {
    it('renders recent searches as chips', () => {
      useSearchStore.setState({
        recentSearches: ['grocery', 'meeting', 'project'],
      });

      render(<SearchView />);

      // Use testids to avoid conflict with dropdown items
      expect(screen.getByTestId('search-view-recent-chip-grocery')).toBeInTheDocument();
      expect(screen.getByTestId('search-view-recent-chip-meeting')).toBeInTheDocument();
      expect(screen.getByTestId('search-view-recent-chip-project')).toBeInTheDocument();
    });

    it('clicking a recent search chip selects it', () => {
      useSearchStore.setState({
        recentSearches: ['test query'],
      });

      render(<SearchView />);

      // Use the chip testid to avoid conflict with dropdown
      const chip = screen.getByTestId('search-view-recent-chip-test query');
      fireEvent.click(chip);

      // Query should be updated
      expect(useSearchStore.getState().query).toBe('test query');
    });
  });

  describe('no results state', () => {
    it('shows no results message when search returns empty', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      // Set up tasks that won't match
      useTaskStore.setState({
        tasks: {
          '1': createMockTask({ id: '1', title: 'Unrelated task' }),
        },
        taskIds: ['1'],
      });

      render(<SearchView />);

      const input = screen.getByRole('combobox');
      await user.type(input, 'nonexistent');

      // Advance past debounce
      vi.advanceTimersByTime(250);

      await waitFor(() => {
        expect(screen.getByText(/no results found/i)).toBeInTheDocument();
      });
    });

    it('shows the searched query in no results message', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      render(<SearchView />);

      const input = screen.getByRole('combobox');
      await user.type(input, 'foobar');

      vi.advanceTimersByTime(250);

      await waitFor(() => {
        expect(screen.getByText(/foobar/)).toBeInTheDocument();
      });
    });
  });

  describe('search results', () => {
    it('displays result count when results exist', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      useTaskStore.setState({
        tasks: {
          '1': createMockTask({ id: '1', title: 'Test task one' }),
          '2': createMockTask({ id: '2', title: 'Test task two' }),
        },
        taskIds: ['1', '2'],
      });

      render(<SearchView />);

      const input = screen.getByRole('combobox');
      await user.type(input, 'Test');

      vi.advanceTimersByTime(250);

      await waitFor(() => {
        // Should show count badge
        expect(screen.getByText('2')).toBeInTheDocument();
      });
    });

    it('displays "50+ of X" when there are more than 50 results', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      // Create 75 matching tasks
      const tasks: Record<string, Task> = {};
      const taskIds: string[] = [];
      for (let i = 0; i < 75; i++) {
        const id = `task-${String(i)}`;
        tasks[id] = createMockTask({ id, title: `Matching task ${String(i)}` });
        taskIds.push(id);
      }

      useTaskStore.setState({ tasks, taskIds });

      render(<SearchView />);

      const input = screen.getByRole('combobox');
      await user.type(input, 'Matching');

      vi.advanceTimersByTime(250);

      await waitFor(() => {
        expect(screen.getByText(/50\+ of 75/)).toBeInTheDocument();
      });
    });
  });

  describe('search input interaction', () => {
    it('updates query on input change', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      render(<SearchView />);

      const input = screen.getByRole('combobox');
      await user.type(input, 'hello');

      expect(useSearchStore.getState().query).toBe('hello');
    });

    it('clears search when clear button is clicked', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      render(<SearchView />);

      const input = screen.getByRole('combobox');
      await user.type(input, 'test');

      // Clear button should appear
      const clearButton = screen.getByLabelText(/clear search/i);
      await user.click(clearButton);

      expect((input as HTMLInputElement).value).toBe('');
    });

    it('adds to history on Enter', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      render(<SearchView />);

      const input = screen.getByRole('combobox');
      await user.type(input, 'test query{enter}');

      expect(useSearchStore.getState().recentSearches).toContain('test query');
    });
  });

  describe('auto-focus behavior', () => {
    it('focuses input on mount', async () => {
      render(<SearchView />);

      await waitFor(() => {
        expect(screen.getByRole('combobox')).toHaveFocus();
      });
    });
  });

  describe('data-testid attributes', () => {
    it('has correct test ids', () => {
      render(<SearchView data-testid="search-view" />);

      expect(screen.getByTestId('search-view')).toBeInTheDocument();
      expect(screen.getByTestId('search-view-input')).toBeInTheDocument();
    });

    it('has initial state test id when no query and no history', () => {
      render(<SearchView />);

      expect(screen.getByTestId('search-view-initial-state')).toBeInTheDocument();
    });

    it('has empty state test id when no query but has history', () => {
      useSearchStore.setState({ recentSearches: ['test'] });

      render(<SearchView />);

      expect(screen.getByTestId('search-view-empty-state')).toBeInTheDocument();
    });
  });

  describe('excludes archived tasks', () => {
    it('does not show archived tasks in results', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      useTaskStore.setState({
        tasks: {
          '1': createMockTask({ id: '1', title: 'Active match', status: 'inbox' }),
          '2': createMockTask({ id: '2', title: 'Archived match', status: 'archived' }),
        },
        taskIds: ['1', '2'],
      });

      render(<SearchView />);

      const input = screen.getByRole('combobox');
      await user.type(input, 'match');

      vi.advanceTimersByTime(250);

      await waitFor(() => {
        // Only 1 result (active task)
        expect(screen.getByText('1')).toBeInTheDocument();
      });
    });
  });

  describe('includes completed tasks', () => {
    it('shows completed tasks in results', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      useTaskStore.setState({
        tasks: {
          '1': createMockTask({
            id: '1',
            title: 'Completed match',
            status: 'done',
            completedAt: '2024-01-01T00:00:00Z',
          }),
        },
        taskIds: ['1'],
      });

      render(<SearchView />);

      const input = screen.getByRole('combobox');
      await user.type(input, 'Completed');

      vi.advanceTimersByTime(250);

      await waitFor(() => {
        expect(screen.getByText('1')).toBeInTheDocument();
      });
    });
  });
});

// src/hooks/useCommandPalette.ts

import { useState, useCallback, useEffect, useMemo, useId } from 'react';
import { useUIStore, selectIsCommandPaletteOpen, selectSelectedTaskId } from '@/stores/uiStore';
import { useViewStore } from '@/stores/viewStore';
import { commandRegistry } from '@/lib/commands/commandRegistry';
import { getRecentCommandIds, addRecentCommandId } from '@/lib/commands/recentCommands';
import { fuzzySearch, type FuzzySearchResult } from '@/lib/utils/fuzzySearch';
import type { Command, CommandContext, CommandCategory } from '@/types/command';

/**
 * Search result for a command, extended with fuzzy match data.
 */
export interface CommandSearchResult {
  command: Command;
  score: number;
  matches: number[];
}

/**
 * Return type for the useCommandPalette hook.
 */
export interface UseCommandPaletteReturn {
  /** Whether the command palette is open */
  isOpen: boolean;
  /** Current search query */
  query: string;
  /** Set the search query */
  setQuery: (q: string) => void;
  /** Search results (filtered and scored commands) */
  results: CommandSearchResult[];
  /** Currently selected index in results */
  selectedIndex: number;
  /** Set the selected index */
  setSelectedIndex: (i: number) => void;
  /** Open the command palette */
  open: () => void;
  /** Close the command palette */
  close: () => void;
  /** Execute the currently selected command */
  executeSelected: () => Promise<void>;
  /** Execute a specific command by index */
  executeCommand: (index: number) => Promise<void>;
  /** Recent commands (resolved from IDs, filtered for availability) */
  recentCommands: Command[];
  /** ID for the listbox element (for aria-controls) */
  listId: string;
  /** Current command context */
  context: CommandContext;
  /** All available commands (for display when query is empty) */
  availableCommands: Command[];
  /** Group commands by category */
  groupedResults: Map<CommandCategory, CommandSearchResult[]>;
}

/**
 * Hook for managing the command palette state and behavior.
 *
 * Features:
 * - Fuzzy search through registered commands
 * - Recent commands tracking
 * - Keyboard navigation support
 * - Context-aware command filtering
 */
export function useCommandPalette(): UseCommandPaletteReturn {
  const listId = useId();

  // Store state
  const isOpen = useUIStore(selectIsCommandPaletteOpen);
  const selectedTaskId = useUIStore(selectSelectedTaskId);
  const currentView = useViewStore((s) => s.currentView);
  const openCommandPalette = useUIStore((s) => s.openCommandPalette);
  const closeCommandPalette = useUIStore((s) => s.closeCommandPalette);

  // Local state
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [commands, setCommands] = useState<Command[]>(() => commandRegistry.getAll());

  // Command context
  const context: CommandContext = useMemo(
    () => ({
      selectedTaskId: selectedTaskId ?? undefined,
      currentView,
    }),
    [selectedTaskId, currentView]
  );

  // Subscribe to registry changes
  useEffect(() => {
    const unsubscribe = commandRegistry.subscribe(() => {
      setCommands(commandRegistry.getAll());
    });
    return unsubscribe;
  }, []);

  // Reset state when palette opens/closes
  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
    }
  }, [isOpen]);

  // Filter available commands based on context
  const availableCommands = useMemo(() => {
    return commands.filter((cmd) => {
      if (cmd.isAvailable) {
        return cmd.isAvailable(context);
      }
      return true;
    });
  }, [commands, context]);

  // Get recent commands (resolved from IDs, filtered for availability)
  const recentCommands = useMemo(() => {
    const recentIds = getRecentCommandIds();
    const recent: Command[] = [];
    // Build a map from commands for efficient lookup
    const commandMap = new Map(commands.map((cmd) => [cmd.id, cmd]));

    for (const id of recentIds) {
      const cmd = commandMap.get(id);
      if (cmd && (!cmd.isAvailable || cmd.isAvailable(context))) {
        recent.push(cmd);
      }
    }

    return recent;
  }, [context, commands]);

  // Fuzzy search results
  const results = useMemo((): CommandSearchResult[] => {
    if (query.trim() === '') {
      // When query is empty, return recent commands as results (for display consistency)
      return recentCommands.map((cmd) => ({
        command: cmd,
        score: 0,
        matches: [],
      }));
    }

    // Build searchable text: label + keywords
    const getSearchText = (cmd: Command): string => {
      const parts = [cmd.label];
      if (cmd.keywords) {
        parts.push(...cmd.keywords);
      }
      if (cmd.description) {
        parts.push(cmd.description);
      }
      return parts.join(' ');
    };

    const searchResults: FuzzySearchResult<Command>[] = fuzzySearch(
      query,
      availableCommands,
      getSearchText
    );

    return searchResults.map((r) => ({
      command: r.item,
      score: r.score,
      matches: r.matches,
    }));
  }, [query, availableCommands, recentCommands]);

  // Group results by category
  const groupedResults = useMemo(() => {
    const groups = new Map<CommandCategory, CommandSearchResult[]>();

    for (const result of results) {
      const category = result.command.category;
      const existing = groups.get(category);
      if (existing) {
        existing.push(result);
      } else {
        groups.set(category, [result]);
      }
    }

    return groups;
  }, [results]);

  // Clamp selectedIndex when results change
  useEffect(() => {
    if (results.length === 0) {
      setSelectedIndex(-1);
    } else if (selectedIndex >= results.length) {
      setSelectedIndex(results.length - 1);
    } else if (selectedIndex < 0 && results.length > 0) {
      setSelectedIndex(0);
    }
  }, [results.length, selectedIndex]);

  // Execute a command by index
  const executeCommand = useCallback(
    async (index: number): Promise<void> => {
      if (index < 0 || index >= results.length) {
        return;
      }

      const result = results[index];
      if (!result) {
        return;
      }

      const { command } = result;

      try {
        // Add to recent commands
        addRecentCommandId(command.id);

        // Execute the command
        await command.execute(context);
      } catch (error) {
        console.error(`[CommandPalette] Error executing command "${command.id}":`, error);
      } finally {
        // Always close the palette
        closeCommandPalette();
      }
    },
    [results, context, closeCommandPalette]
  );

  // Execute the currently selected command
  const executeSelected = useCallback(async (): Promise<void> => {
    await executeCommand(selectedIndex);
  }, [executeCommand, selectedIndex]);

  // Open handler
  const open = useCallback(() => {
    openCommandPalette();
  }, [openCommandPalette]);

  // Close handler
  const close = useCallback(() => {
    closeCommandPalette();
  }, [closeCommandPalette]);

  return {
    isOpen,
    query,
    setQuery,
    results,
    selectedIndex,
    setSelectedIndex,
    open,
    close,
    executeSelected,
    executeCommand,
    recentCommands,
    listId,
    context,
    availableCommands,
    groupedResults,
  };
}

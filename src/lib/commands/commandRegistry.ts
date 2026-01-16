// src/lib/commands/commandRegistry.ts

import type { Command, CommandContext } from '@/types/command';

/**
 * Singleton command registry for managing application commands.
 * Provides registration, lookup, subscription, and execution capabilities.
 */

/** Internal command storage */
const commands = new Map<string, Command>();

/** Listeners for registry changes */
const listeners = new Set<() => void>();

/**
 * Notify all listeners of registry changes.
 */
function notifyListeners(): void {
  listeners.forEach((listener) => {
    try {
      listener();
    } catch (error) {
      console.error('[CommandRegistry] Listener error:', error);
    }
  });
}

/**
 * Command registry singleton.
 * Use this to register, unregister, and access commands.
 */
export const commandRegistry = {
  /**
   * Register a command. Idempotent - overwrites if ID exists.
   * @param command - The command to register
   */
  register(command: Command): void {
    commands.set(command.id, command);
    notifyListeners();
  },

  /**
   * Unregister a command by ID.
   * @param id - The command ID to unregister
   */
  unregister(id: string): void {
    if (commands.has(id)) {
      commands.delete(id);
      notifyListeners();
    }
  },

  /**
   * Get a command by ID.
   * @param id - The command ID
   * @returns The command or undefined if not found
   */
  get(id: string): Command | undefined {
    return commands.get(id);
  },

  /**
   * Get all registered commands.
   * @returns Array of all commands
   */
  getAll(): Command[] {
    return Array.from(commands.values());
  },

  /**
   * Get the number of registered commands.
   * @returns Count of registered commands
   */
  size(): number {
    return commands.size;
  },

  /**
   * Subscribe to registry changes.
   * @param listener - Callback invoked when commands are registered/unregistered
   * @returns Unsubscribe function
   */
  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },

  /**
   * Execute a command by ID.
   * Handles async commands and catches errors.
   * @param id - The command ID to execute
   * @param ctx - The command context
   */
  async executeById(id: string, ctx: CommandContext): Promise<void> {
    const command = commands.get(id);
    if (!command) {
      console.warn(`[CommandRegistry] Command not found: ${id}`);
      return;
    }

    try {
      await command.execute(ctx);
    } catch (error) {
      console.error(`[CommandRegistry] Error executing command "${id}":`, error);
    }
  },

  /**
   * Check if a command is available given the current context.
   * @param id - The command ID
   * @param ctx - The command context
   * @returns true if command exists and is available (or has no isAvailable check)
   */
  isAvailable(id: string, ctx: CommandContext): boolean {
    const command = commands.get(id);
    if (!command) {
      return false;
    }
    if (command.isAvailable) {
      return command.isAvailable(ctx);
    }
    return true;
  },

  /**
   * Clear all registered commands. Primarily for testing.
   */
  clear(): void {
    commands.clear();
    notifyListeners();
  },
};

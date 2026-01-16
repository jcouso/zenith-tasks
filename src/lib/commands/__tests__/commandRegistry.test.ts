// src/lib/commands/__tests__/commandRegistry.test.ts

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { commandRegistry } from '../commandRegistry';
import type { Command, CommandContext } from '@/types/command';

describe('commandRegistry', () => {
  // Reset registry before each test
  beforeEach(() => {
    commandRegistry.clear();
  });

  afterEach(() => {
    commandRegistry.clear();
  });

  const createMockCommand = (overrides: Partial<Command> = {}): Command => ({
    id: 'test-command',
    label: 'Test Command',
    category: 'general',
    execute: vi.fn(),
    ...overrides,
  });

  describe('register', () => {
    it('adds command to registry', () => {
      const command = createMockCommand();
      commandRegistry.register(command);

      expect(commandRegistry.get('test-command')).toBe(command);
      expect(commandRegistry.size()).toBe(1);
    });

    it('overwrites existing command with same ID (idempotent)', () => {
      const command1 = createMockCommand({ label: 'First' });
      const command2 = createMockCommand({ label: 'Second' });

      commandRegistry.register(command1);
      commandRegistry.register(command2);

      expect(commandRegistry.get('test-command')?.label).toBe('Second');
      expect(commandRegistry.size()).toBe(1);
    });

    it('notifies listeners on register', () => {
      const listener = vi.fn();
      commandRegistry.subscribe(listener);

      const command = createMockCommand();
      commandRegistry.register(command);

      expect(listener).toHaveBeenCalledTimes(1);
    });
  });

  describe('unregister', () => {
    it('removes command from registry', () => {
      const command = createMockCommand();
      commandRegistry.register(command);
      commandRegistry.unregister('test-command');

      expect(commandRegistry.get('test-command')).toBeUndefined();
      expect(commandRegistry.size()).toBe(0);
    });

    it('does nothing for non-existent command', () => {
      expect(() => commandRegistry.unregister('non-existent')).not.toThrow();
    });

    it('notifies listeners on unregister', () => {
      const command = createMockCommand();
      commandRegistry.register(command);

      const listener = vi.fn();
      commandRegistry.subscribe(listener);

      commandRegistry.unregister('test-command');

      expect(listener).toHaveBeenCalledTimes(1);
    });

    it('does not notify listeners when unregistering non-existent command', () => {
      const listener = vi.fn();
      commandRegistry.subscribe(listener);

      commandRegistry.unregister('non-existent');

      expect(listener).not.toHaveBeenCalled();
    });
  });

  describe('get', () => {
    it('returns command by ID', () => {
      const command = createMockCommand();
      commandRegistry.register(command);

      expect(commandRegistry.get('test-command')).toBe(command);
    });

    it('returns undefined for non-existent ID', () => {
      expect(commandRegistry.get('non-existent')).toBeUndefined();
    });
  });

  describe('getAll', () => {
    it('returns all registered commands', () => {
      const command1 = createMockCommand({ id: 'cmd-1', label: 'Command 1' });
      const command2 = createMockCommand({ id: 'cmd-2', label: 'Command 2' });

      commandRegistry.register(command1);
      commandRegistry.register(command2);

      const all = commandRegistry.getAll();

      expect(all).toHaveLength(2);
      expect(all).toContain(command1);
      expect(all).toContain(command2);
    });

    it('returns empty array when no commands registered', () => {
      expect(commandRegistry.getAll()).toEqual([]);
    });
  });

  describe('subscribe', () => {
    it('notifies on register/unregister', () => {
      const listener = vi.fn();
      commandRegistry.subscribe(listener);

      const command = createMockCommand();
      commandRegistry.register(command);
      commandRegistry.unregister('test-command');

      expect(listener).toHaveBeenCalledTimes(2);
    });

    it('returns unsubscribe function', () => {
      const listener = vi.fn();
      const unsubscribe = commandRegistry.subscribe(listener);

      unsubscribe();

      const command = createMockCommand();
      commandRegistry.register(command);

      expect(listener).not.toHaveBeenCalled();
    });

    it('handles listener errors gracefully', () => {
      const errorListener = vi.fn(() => {
        throw new Error('Listener error');
      });
      const normalListener = vi.fn();

      // Mock console.error to suppress error output in tests
      // eslint-disable-next-line @typescript-eslint/no-empty-function
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      commandRegistry.subscribe(errorListener);
      commandRegistry.subscribe(normalListener);

      const command = createMockCommand();

      // Should not throw
      expect(() => commandRegistry.register(command)).not.toThrow();

      // Normal listener should still be called
      expect(normalListener).toHaveBeenCalled();

      consoleSpy.mockRestore();
    });
  });

  describe('executeById', () => {
    it('calls command execute function', async () => {
      const execute = vi.fn();
      const command = createMockCommand({ execute });
      commandRegistry.register(command);

      const ctx: CommandContext = { currentView: 'inbox' };
      await commandRegistry.executeById('test-command', ctx);

      expect(execute).toHaveBeenCalledWith(ctx);
    });

    it('handles async execute functions', async () => {
      const execute = vi.fn().mockResolvedValue(undefined);
      const command = createMockCommand({ execute });
      commandRegistry.register(command);

      const ctx: CommandContext = {};
      await commandRegistry.executeById('test-command', ctx);

      expect(execute).toHaveBeenCalled();
    });

    it('handles execute rejection without throwing', async () => {
      const execute = vi.fn().mockRejectedValue(new Error('Execute error'));
      const command = createMockCommand({ execute });
      commandRegistry.register(command);

      // Mock console.error
      // eslint-disable-next-line @typescript-eslint/no-empty-function
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      const ctx: CommandContext = {};

      // Should not throw
      await expect(commandRegistry.executeById('test-command', ctx)).resolves.toBeUndefined();

      consoleSpy.mockRestore();
    });

    it('does nothing for unknown command ID', async () => {
      // eslint-disable-next-line @typescript-eslint/no-empty-function
      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

      const ctx: CommandContext = {};
      await commandRegistry.executeById('non-existent', ctx);

      expect(consoleSpy).toHaveBeenCalled();
      consoleSpy.mockRestore();
    });
  });

  describe('isAvailable', () => {
    it('returns true when command exists and has no isAvailable check', () => {
      const command = createMockCommand();
      commandRegistry.register(command);

      const ctx: CommandContext = {};
      expect(commandRegistry.isAvailable('test-command', ctx)).toBe(true);
    });

    it('returns false for non-existent command', () => {
      const ctx: CommandContext = {};
      expect(commandRegistry.isAvailable('non-existent', ctx)).toBe(false);
    });

    it('respects isAvailable check returning true', () => {
      const command = createMockCommand({
        isAvailable: () => true,
      });
      commandRegistry.register(command);

      const ctx: CommandContext = {};
      expect(commandRegistry.isAvailable('test-command', ctx)).toBe(true);
    });

    it('respects isAvailable check returning false', () => {
      const command = createMockCommand({
        isAvailable: () => false,
      });
      commandRegistry.register(command);

      const ctx: CommandContext = {};
      expect(commandRegistry.isAvailable('test-command', ctx)).toBe(false);
    });

    it('passes context to isAvailable check', () => {
      const isAvailable = vi.fn().mockReturnValue(true);
      const command = createMockCommand({ isAvailable });
      commandRegistry.register(command);

      const ctx: CommandContext = { selectedTaskId: 'task-123' };
      commandRegistry.isAvailable('test-command', ctx);

      expect(isAvailable).toHaveBeenCalledWith(ctx);
    });
  });

  describe('clear', () => {
    it('removes all commands', () => {
      commandRegistry.register(createMockCommand({ id: 'cmd-1' }));
      commandRegistry.register(createMockCommand({ id: 'cmd-2' }));

      commandRegistry.clear();

      expect(commandRegistry.size()).toBe(0);
      expect(commandRegistry.getAll()).toEqual([]);
    });

    it('notifies listeners', () => {
      const listener = vi.fn();
      commandRegistry.register(createMockCommand());
      commandRegistry.subscribe(listener);

      commandRegistry.clear();

      expect(listener).toHaveBeenCalled();
    });
  });
});

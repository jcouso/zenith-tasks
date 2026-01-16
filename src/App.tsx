import { useEffect } from 'react';
import { useSystemThemeListener } from '@/hooks/useSystemThemeListener';
import { useCommandPaletteShortcut } from '@/hooks/useCommandPaletteShortcut';
import { ToastProvider } from '@/hooks/useToast';
import { ToastContainer } from '@/components/ui/ToastContainer';
import { CommandPalette } from '@/components/ui/CommandPalette';
import { registerAllCommands } from '@/lib/commands';

function AppContent() {
  // Listen for system theme changes and update the UI store
  useSystemThemeListener();

  // Register global Cmd+K shortcut for command palette
  useCommandPaletteShortcut();

  // Register all commands on mount
  useEffect(() => {
    registerAllCommands();
  }, []);

  return (
    <div className="min-h-screen bg-surface-primary text-content-primary">
      <header className="bg-surface-secondary p-4 shadow-sm">
        <h1 className="text-xl font-bold">TaskFlow Pro</h1>
      </header>
      <main className="p-6">
        <p className="text-content-secondary mb-4">Welcome to TaskFlow Pro</p>
        <p className="text-content-muted text-sm mb-4">
          Press{' '}
          <kbd className="px-2 py-1 bg-surface-secondary rounded border border-surface-tertiary text-xs">
            ⌘K
          </kbd>{' '}
          or{' '}
          <kbd className="px-2 py-1 bg-surface-secondary rounded border border-surface-tertiary text-xs">
            Ctrl+K
          </kbd>{' '}
          to open the command palette
        </p>
        <div className="flex gap-2">
          <span className="priority-p1 font-medium">P1</span>
          <span className="priority-p2 font-medium">P2</span>
          <span className="priority-p3 font-medium">P3</span>
          <span className="priority-p4 font-medium">P4</span>
        </div>
      </main>
      <ToastContainer />
      <CommandPalette />
    </div>
  );
}

function App() {
  return (
    <ToastProvider>
      <AppContent />
    </ToastProvider>
  );
}

export default App;

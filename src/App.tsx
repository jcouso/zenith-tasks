import { useEffect } from 'react';
import { useSystemThemeListener } from '@/hooks/useSystemThemeListener';
import { useCommandPaletteShortcut } from '@/hooks/useCommandPaletteShortcut';
import { useGlobalShortcuts } from '@/hooks/useGlobalShortcuts';
import { ToastProvider } from '@/hooks/useToast';
import { ToastContainer } from '@/components/ui/ToastContainer';
import { CommandPalette } from '@/components/ui/CommandPalette';
import { KeyboardShortcutsModal } from '@/components/ui/KeyboardShortcutsModal';
import { MainLayout } from '@/components/layout/MainLayout';
import { KeyboardProvider } from '@/contexts/KeyboardManager';
import { CrossViewDndProvider } from '@/components/dnd';
import { registerAllCommands } from '@/lib/commands';
import { useTaskStore } from '@/stores/taskStore';
import { useUIStore } from '@/stores/uiStore';

/**
 * Guard to prevent duplicate command registration.
 */
let commandsRegistered = false;

function AppContent() {
  // Listen for system theme changes and update the UI store
  useSystemThemeListener();

  // Register global Cmd+K shortcut for command palette
  useCommandPaletteShortcut();

  // Register global shortcuts (?, /, etc.)
  useGlobalShortcuts();

  // Hydrate task store from IndexedDB on mount
  const hydrate = useTaskStore((state) => state.hydrate);
  const isHydrated = useTaskStore((state) => state.isHydrated);

  // Shortcuts modal state
  const isShortcutsModalOpen = useUIStore((state) => state.isShortcutsModalOpen);
  const closeShortcutsModal = useUIStore((state) => state.closeShortcutsModal);

  // Register all commands on mount (guarded against duplicates)
  useEffect(() => {
    if (!commandsRegistered) {
      registerAllCommands();
      commandsRegistered = true;
    }
  }, []);

  // Hydrate task store on mount
  useEffect(() => {
    if (!isHydrated) {
      void hydrate();
    }
  }, [hydrate, isHydrated]);

  return (
    <div className="h-screen bg-surface-primary text-content-primary overflow-hidden">
      <MainLayout />
      <ToastContainer />
      <CommandPalette />
      <KeyboardShortcutsModal isOpen={isShortcutsModalOpen} onClose={closeShortcutsModal} />
    </div>
  );
}

function App() {
  return (
    <ToastProvider>
      <KeyboardProvider>
        <CrossViewDndProvider>
          <AppContent />
        </CrossViewDndProvider>
      </KeyboardProvider>
    </ToastProvider>
  );
}

export default App;

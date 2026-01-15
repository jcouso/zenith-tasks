import { useSystemThemeListener } from '@/hooks/useSystemThemeListener';
import { ToastProvider } from '@/hooks/useToast';
import { ToastContainer } from '@/components/ui/ToastContainer';

function AppContent() {
  // Listen for system theme changes and update the UI store
  useSystemThemeListener();

  return (
    <div className="min-h-screen bg-surface-primary text-content-primary">
      <header className="bg-surface-secondary p-4 shadow-sm">
        <h1 className="text-xl font-bold">TaskFlow Pro</h1>
      </header>
      <main className="p-6">
        <p className="text-content-secondary mb-4">Welcome to TaskFlow Pro</p>
        <div className="flex gap-2">
          <span className="priority-p1 font-medium">P1</span>
          <span className="priority-p2 font-medium">P2</span>
          <span className="priority-p3 font-medium">P3</span>
          <span className="priority-p4 font-medium">P4</span>
        </div>
      </main>
      <ToastContainer />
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

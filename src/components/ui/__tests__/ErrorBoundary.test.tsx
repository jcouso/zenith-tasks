import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import type { ErrorInfo, ReactNode } from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ErrorBoundary, withErrorBoundary } from '../ErrorBoundary';
import { clearCrashReports, getCrashReports } from '@/utils/crashReporter';

// Component that throws an error when shouldThrow is true
function ThrowingComponent({ shouldThrow }: { shouldThrow: boolean }) {
  if (shouldThrow) {
    throw new Error('Test error message');
  }
  return <div data-testid="child-content">Child rendered successfully</div>;
}

// Component that throws immediately
function AlwaysThrowsComponent(): ReactNode {
  throw new Error('Always throws error');
}

describe('ErrorBoundary', () => {
  // Suppress console.error for expected errors during tests
  const originalError = console.error;
  const originalWarn = console.warn;

  beforeEach(() => {
    console.error = vi.fn();
    console.warn = vi.fn();
    clearCrashReports();
  });

  afterEach(() => {
    console.error = originalError;
    console.warn = originalWarn;
    clearCrashReports();
  });

  describe('normal rendering', () => {
    it('renders children when no error occurs', () => {
      render(
        <ErrorBoundary>
          <ThrowingComponent shouldThrow={false} />
        </ErrorBoundary>
      );

      expect(screen.getByTestId('child-content')).toBeInTheDocument();
      expect(screen.getByText('Child rendered successfully')).toBeInTheDocument();
    });

    it('does not show fallback when no error', () => {
      render(
        <ErrorBoundary>
          <div>Normal content</div>
        </ErrorBoundary>
      );

      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
      expect(screen.queryByText('Something went wrong')).not.toBeInTheDocument();
    });

    it('renders multiple children', () => {
      render(
        <ErrorBoundary>
          <div data-testid="child-1">First</div>
          <div data-testid="child-2">Second</div>
        </ErrorBoundary>
      );

      expect(screen.getByTestId('child-1')).toBeInTheDocument();
      expect(screen.getByTestId('child-2')).toBeInTheDocument();
    });
  });

  describe('error catching', () => {
    it('catches errors and shows fallback UI', () => {
      render(
        <ErrorBoundary>
          <AlwaysThrowsComponent />
        </ErrorBoundary>
      );

      expect(screen.getByRole('alert')).toBeInTheDocument();
      expect(screen.getByText('Something went wrong')).toBeInTheDocument();
      expect(screen.getByText('Always throws error')).toBeInTheDocument();
    });

    it('displays error message in fallback UI', () => {
      render(
        <ErrorBoundary>
          <AlwaysThrowsComponent />
        </ErrorBoundary>
      );

      expect(screen.getByText('Always throws error')).toBeInTheDocument();
    });

    it('shows Try Again button in fallback', () => {
      render(
        <ErrorBoundary>
          <AlwaysThrowsComponent />
        </ErrorBoundary>
      );

      expect(screen.getByRole('button', { name: /try again/i })).toBeInTheDocument();
    });

    it('shows Reload Page button in fallback', () => {
      render(
        <ErrorBoundary>
          <AlwaysThrowsComponent />
        </ErrorBoundary>
      );

      expect(screen.getByRole('button', { name: /reload page/i })).toBeInTheDocument();
    });
  });

  describe('onError callback', () => {
    it('calls onError callback when error occurs', () => {
      const onError = vi.fn();

      render(
        <ErrorBoundary onError={onError}>
          <AlwaysThrowsComponent />
        </ErrorBoundary>
      );

      expect(onError).toHaveBeenCalledTimes(1);
    });

    it('passes error object to onError callback', () => {
      const onError: (error: Error, errorInfo: ErrorInfo) => void = vi.fn();

      render(
        <ErrorBoundary onError={onError}>
          <AlwaysThrowsComponent />
        </ErrorBoundary>
      );

      expect(onError).toHaveBeenCalledWith(
        expect.objectContaining({ message: 'Always throws error' }),
        // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
        expect.objectContaining({ componentStack: expect.any(String) })
      );
    });

    it('passes errorInfo with componentStack to onError callback', () => {
      let capturedErrorInfo: ErrorInfo | undefined;
      const onError: (error: Error, errorInfo: ErrorInfo) => void = (_error, errorInfo) => {
        capturedErrorInfo = errorInfo;
      };

      render(
        <ErrorBoundary onError={onError}>
          <AlwaysThrowsComponent />
        </ErrorBoundary>
      );

      expect(capturedErrorInfo).toHaveProperty('componentStack');
      expect(typeof capturedErrorInfo?.componentStack).toBe('string');
    });
  });

  describe('error boundary reset', () => {
    it('reset restores normal rendering when error is fixed', () => {
      const { rerender } = render(
        <ErrorBoundary>
          <ThrowingComponent shouldThrow={true} />
        </ErrorBoundary>
      );

      // Verify error state
      expect(screen.getByRole('alert')).toBeInTheDocument();
      expect(screen.getByText('Test error message')).toBeInTheDocument();

      // Click "Try Again" button to reset error state
      const tryAgainButton = screen.getByRole('button', { name: /try again/i });
      fireEvent.click(tryAgainButton);

      // After reset, rerender with a non-throwing component
      // Using a key forces a new instance which will render successfully
      rerender(
        <ErrorBoundary key="new-key">
          <ThrowingComponent shouldThrow={false} />
        </ErrorBoundary>
      );

      // Should show child content again
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
      expect(screen.getByTestId('child-content')).toBeInTheDocument();
    });

    it('calls onReset callback when reset is triggered', async () => {
      const user = userEvent.setup();
      const onReset = vi.fn();

      render(
        <ErrorBoundary onReset={onReset}>
          <AlwaysThrowsComponent />
        </ErrorBoundary>
      );

      const tryAgainButton = screen.getByRole('button', { name: /try again/i });
      await user.click(tryAgainButton);

      expect(onReset).toHaveBeenCalledTimes(1);
    });
  });

  describe('custom fallback', () => {
    it('supports custom fallback render prop', () => {
      render(
        <ErrorBoundary
          fallback={(error, reset) => (
            <div data-testid="custom-fallback">
              <span>Custom error: {error.message}</span>
              <button onClick={reset}>Custom Reset</button>
            </div>
          )}
        >
          <AlwaysThrowsComponent />
        </ErrorBoundary>
      );

      expect(screen.getByTestId('custom-fallback')).toBeInTheDocument();
      expect(screen.getByText('Custom error: Always throws error')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Custom Reset' })).toBeInTheDocument();
    });

    it('custom fallback receives error object', () => {
      const fallbackSpy = vi.fn().mockReturnValue(<div>Fallback</div>);

      render(
        <ErrorBoundary fallback={fallbackSpy}>
          <AlwaysThrowsComponent />
        </ErrorBoundary>
      );

      expect(fallbackSpy).toHaveBeenCalledWith(
        expect.objectContaining({ message: 'Always throws error' }),
        expect.any(Function)
      );
    });

    it('custom fallback receives resetErrorBoundary function', async () => {
      const user = userEvent.setup();
      const onReset = vi.fn();

      render(
        <ErrorBoundary
          onReset={onReset}
          fallback={(_error, reset) => (
            <button onClick={reset} data-testid="custom-reset">
              Reset
            </button>
          )}
        >
          <AlwaysThrowsComponent />
        </ErrorBoundary>
      );

      await user.click(screen.getByTestId('custom-reset'));

      expect(onReset).toHaveBeenCalledTimes(1);
    });
  });

  describe('resetKeys prop', () => {
    it('does not reset when resetKeys stay the same', () => {
      const onReset = vi.fn();

      const { rerender } = render(
        <ErrorBoundary resetKeys={[1, 'a']} onReset={onReset}>
          <AlwaysThrowsComponent />
        </ErrorBoundary>
      );

      expect(screen.getByRole('alert')).toBeInTheDocument();

      // Rerender with same resetKeys
      rerender(
        <ErrorBoundary resetKeys={[1, 'a']} onReset={onReset}>
          <AlwaysThrowsComponent />
        </ErrorBoundary>
      );

      expect(onReset).not.toHaveBeenCalled();
      expect(screen.getByRole('alert')).toBeInTheDocument();
    });

    it('automatically resets when resetKeys change', () => {
      const onReset = vi.fn();

      const { rerender } = render(
        <ErrorBoundary resetKeys={[1]} onReset={onReset}>
          <ThrowingComponent shouldThrow={true} />
        </ErrorBoundary>
      );

      expect(screen.getByRole('alert')).toBeInTheDocument();

      // Rerender with different resetKeys and fixed component
      rerender(
        <ErrorBoundary resetKeys={[2]} onReset={onReset}>
          <ThrowingComponent shouldThrow={false} />
        </ErrorBoundary>
      );

      expect(onReset).toHaveBeenCalledTimes(1);
    });

    it('resetKeys change triggers reset even with multiple values', () => {
      const onReset = vi.fn();

      const { rerender } = render(
        <ErrorBoundary resetKeys={['user-1', 'tab-a']} onReset={onReset}>
          <ThrowingComponent shouldThrow={true} />
        </ErrorBoundary>
      );

      expect(screen.getByRole('alert')).toBeInTheDocument();

      // Change one of the keys
      rerender(
        <ErrorBoundary resetKeys={['user-1', 'tab-b']} onReset={onReset}>
          <ThrowingComponent shouldThrow={false} />
        </ErrorBoundary>
      );

      expect(onReset).toHaveBeenCalled();
    });
  });

  describe('boundaryId prop', () => {
    it('includes boundaryId in crash reports', () => {
      render(
        <ErrorBoundary boundaryId="test-boundary">
          <AlwaysThrowsComponent />
        </ErrorBoundary>
      );

      const reports = getCrashReports();
      expect(reports).toHaveLength(1);
      expect(reports[0]?.boundaryId).toBe('test-boundary');
    });

    it('crash report without boundaryId has undefined boundaryId', () => {
      render(
        <ErrorBoundary>
          <AlwaysThrowsComponent />
        </ErrorBoundary>
      );

      const reports = getCrashReports();
      expect(reports).toHaveLength(1);
      expect(reports[0]?.boundaryId).toBeUndefined();
    });
  });

  describe('crash reporting integration', () => {
    it('stores crash report when error is caught', () => {
      render(
        <ErrorBoundary>
          <AlwaysThrowsComponent />
        </ErrorBoundary>
      );

      const reports = getCrashReports();
      expect(reports).toHaveLength(1);
      expect(reports[0]?.message).toBe('Always throws error');
    });

    it('crash report includes error message', () => {
      render(
        <ErrorBoundary>
          <AlwaysThrowsComponent />
        </ErrorBoundary>
      );

      const reports = getCrashReports();
      expect(reports[0]).toHaveProperty('message', 'Always throws error');
    });

    it('crash report includes timestamp', () => {
      render(
        <ErrorBoundary>
          <AlwaysThrowsComponent />
        </ErrorBoundary>
      );

      const reports = getCrashReports();
      expect(reports[0]).toHaveProperty('timestamp');
      expect(new Date(reports[0]!.timestamp).getTime()).toBeLessThanOrEqual(Date.now());
    });
  });

  describe('accessibility', () => {
    it('fallback has role="alert"', () => {
      render(
        <ErrorBoundary>
          <AlwaysThrowsComponent />
        </ErrorBoundary>
      );

      expect(screen.getByRole('alert')).toBeInTheDocument();
    });

    it('fallback has aria-live="assertive"', () => {
      render(
        <ErrorBoundary>
          <AlwaysThrowsComponent />
        </ErrorBoundary>
      );

      const alert = screen.getByRole('alert');
      expect(alert).toHaveAttribute('aria-live', 'assertive');
    });

    it('recovery buttons are keyboard accessible', async () => {
      const user = userEvent.setup();
      const onReset = vi.fn();

      render(
        <ErrorBoundary onReset={onReset}>
          <AlwaysThrowsComponent />
        </ErrorBoundary>
      );

      const tryAgainButton = screen.getByRole('button', { name: /try again/i });

      // Tab to the button
      await user.tab();

      // Button should be focusable
      expect(tryAgainButton).toBeInTheDocument();

      // Enter/Space should trigger
      tryAgainButton.focus();
      await user.keyboard('{Enter}');
      expect(onReset).toHaveBeenCalled();
    });

    it('retry button is focusable when error occurs', () => {
      render(
        <ErrorBoundary>
          <AlwaysThrowsComponent />
        </ErrorBoundary>
      );

      const tryAgainButton = screen.getByRole('button', { name: /try again/i });

      // Verify the button is present and can receive focus
      expect(tryAgainButton).toBeInTheDocument();
      expect(tryAgainButton).not.toHaveAttribute('tabindex', '-1');

      // Manually focus and verify it can receive focus
      tryAgainButton.focus();
      expect(document.activeElement).toBe(tryAgainButton);
    });
  });

  describe('nested error boundaries', () => {
    it('inner boundary catches error, outer unaffected', () => {
      render(
        <ErrorBoundary boundaryId="outer">
          <div data-testid="outer-content">Outer content</div>
          <ErrorBoundary boundaryId="inner">
            <AlwaysThrowsComponent />
          </ErrorBoundary>
        </ErrorBoundary>
      );

      // Outer content should still be visible
      expect(screen.getByTestId('outer-content')).toBeInTheDocument();
      expect(screen.getByText('Outer content')).toBeInTheDocument();

      // Inner boundary should show error fallback (role="alert")
      expect(screen.getAllByRole('alert')).toHaveLength(1);
      expect(screen.getByText('Something went wrong')).toBeInTheDocument();
    });

    it('only inner boundary reports to crash reporter', () => {
      render(
        <ErrorBoundary boundaryId="outer">
          <ErrorBoundary boundaryId="inner">
            <AlwaysThrowsComponent />
          </ErrorBoundary>
        </ErrorBoundary>
      );

      const reports = getCrashReports();
      expect(reports).toHaveLength(1);
      expect(reports[0]?.boundaryId).toBe('inner');
    });
  });
});

describe('withErrorBoundary HOC', () => {
  const originalError = console.error;
  const originalWarn = console.warn;

  beforeEach(() => {
    console.error = vi.fn();
    console.warn = vi.fn();
    clearCrashReports();
  });

  afterEach(() => {
    console.error = originalError;
    console.warn = originalWarn;
    clearCrashReports();
  });

  it('wraps component correctly', () => {
    function TestComponent() {
      return <div data-testid="wrapped">Wrapped Component</div>;
    }

    const WrappedComponent = withErrorBoundary(TestComponent);
    render(<WrappedComponent />);

    expect(screen.getByTestId('wrapped')).toBeInTheDocument();
    expect(screen.getByText('Wrapped Component')).toBeInTheDocument();
  });

  it('wrapped component renders normally when no error', () => {
    function MyComponent({ message }: { message: string }) {
      return <div>{message}</div>;
    }

    const SafeMyComponent = withErrorBoundary(MyComponent);
    render(<SafeMyComponent message="Hello World" />);

    expect(screen.getByText('Hello World')).toBeInTheDocument();
  });

  it('catches errors in wrapped component', () => {
    const WrappedComponent = withErrorBoundary(AlwaysThrowsComponent);
    render(<WrappedComponent />);

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText('Always throws error')).toBeInTheDocument();
  });

  it('passes error boundary props correctly', () => {
    const onError = vi.fn();

    function TestComponent(): ReactNode {
      throw new Error('HOC error');
    }

    const WrappedComponent = withErrorBoundary(TestComponent, {
      onError,
      boundaryId: 'hoc-boundary',
    });

    render(<WrappedComponent />);

    expect(onError).toHaveBeenCalled();

    const reports = getCrashReports();
    expect(reports[0]?.boundaryId).toBe('hoc-boundary');
  });

  it('passes custom fallback through HOC', () => {
    function TestComponent(): ReactNode {
      throw new Error('Test');
    }

    const WrappedComponent = withErrorBoundary(TestComponent, {
      fallback: () => <div data-testid="hoc-fallback">HOC Custom Fallback</div>,
    });

    render(<WrappedComponent />);

    expect(screen.getByTestId('hoc-fallback')).toBeInTheDocument();
  });

  it('wrapped component has correct displayName', () => {
    function MyNamedComponent() {
      return <div>Test</div>;
    }

    const WrappedComponent = withErrorBoundary(MyNamedComponent);

    expect(WrappedComponent.displayName).toBe('withErrorBoundary(MyNamedComponent)');
  });

  it('wrapped component handles anonymous component', () => {
    const WrappedComponent = withErrorBoundary(() => <div>Anonymous</div>);

    // Anonymous functions have empty name, so falls back to 'Component'
    expect(WrappedComponent.displayName).toBe('withErrorBoundary(Component)');
  });

  it('passes props through to wrapped component', () => {
    interface Props {
      title: string;
      count: number;
    }

    function PropsComponent({ title, count }: Props) {
      return (
        <div>
          <span data-testid="title">{title}</span>
          <span data-testid="count">{count}</span>
        </div>
      );
    }

    const WrappedComponent = withErrorBoundary(PropsComponent);
    render(<WrappedComponent title="Test Title" count={42} />);

    expect(screen.getByTestId('title')).toHaveTextContent('Test Title');
    expect(screen.getByTestId('count')).toHaveTextContent('42');
  });
});

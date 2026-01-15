import { describe, it, expect } from 'vitest';

describe('Path Alias Resolution', () => {
  it('resolves @/ path alias correctly', async () => {
    // This test verifies that the @/ alias resolves correctly
    // If the alias doesn't work, this import would fail
    const App = await import('@/App');
    expect(App.default).toBeDefined();
    expect(typeof App.default).toBe('function');
  });
});

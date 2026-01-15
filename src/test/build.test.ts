import { describe, it, expect } from 'vitest';

describe('Build Configuration', () => {
  it('has correct package.json scripts defined', async () => {
    // Import package.json to verify scripts exist
    const pkg = await import('../../package.json');

    expect(pkg.scripts.build).toBe('tsc -b && vite build');
    expect(pkg.scripts.dev).toBe('vite');
    expect(pkg.scripts.preview).toBe('vite preview');
  });

  it('has vite as a dependency', async () => {
    const pkg = await import('../../package.json');

    expect(pkg.devDependencies.vite).toBeDefined();
  });

  it('has TypeScript configured', async () => {
    const pkg = await import('../../package.json');

    expect(pkg.devDependencies.typescript).toBeDefined();
  });
});

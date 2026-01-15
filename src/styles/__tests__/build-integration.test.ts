import { describe, it, expect, beforeAll } from 'vitest';
import { execSync } from 'child_process';
import { existsSync, readdirSync, readFileSync } from 'fs';
import { resolve, join } from 'path';

describe('Build Integration', () => {
  // Use process.cwd() which is set to project root by vitest
  const projectRoot = process.cwd();
  const distDir = resolve(projectRoot, 'dist');

  beforeAll(() => {
    // Run the build
    execSync('npm run build', { cwd: projectRoot, stdio: 'pipe' });
  }, 60000); // 60 second timeout for build

  it('should produce dist directory', () => {
    expect(existsSync(distDir)).toBe(true);
  });

  it('should produce CSS output without errors', () => {
    const assetsDir = join(distDir, 'assets');
    expect(existsSync(assetsDir)).toBe(true);

    const files = readdirSync(assetsDir);
    const cssFile = files.find((f: string) => f.endsWith('.css'));
    expect(cssFile).toBeDefined();
  });

  it('should include CSS custom properties in built CSS', () => {
    const assetsDir = join(distDir, 'assets');
    const files = readdirSync(assetsDir);
    const cssFile = files.find((f: string) => f.endsWith('.css'))!;
    const cssPath = join(assetsDir, cssFile);
    const cssContent = readFileSync(cssPath, 'utf-8');

    // Check for CSS custom properties
    expect(cssContent).toContain('--color-bg-primary');
    expect(cssContent).toContain('--color-text-primary');
  });

  it('should include dark mode styles in built CSS', () => {
    const assetsDir = join(distDir, 'assets');
    const files = readdirSync(assetsDir);
    const cssFile = files.find((f: string) => f.endsWith('.css'))!;
    const cssPath = join(assetsDir, cssFile);
    const cssContent = readFileSync(cssPath, 'utf-8');

    expect(cssContent).toContain('.dark');
  });

  it('should include reduced motion styles', () => {
    const assetsDir = join(distDir, 'assets');
    const files = readdirSync(assetsDir);
    const cssFile = files.find((f: string) => f.endsWith('.css'))!;
    const cssPath = join(assetsDir, cssFile);
    const cssContent = readFileSync(cssPath, 'utf-8');

    expect(cssContent).toContain('prefers-reduced-motion');
  });

  it('should include focus-visible styles', () => {
    const assetsDir = join(distDir, 'assets');
    const files = readdirSync(assetsDir);
    const cssFile = files.find((f: string) => f.endsWith('.css'))!;
    const cssPath = join(assetsDir, cssFile);
    const cssContent = readFileSync(cssPath, 'utf-8');

    expect(cssContent).toContain('focus-visible');
  });
});

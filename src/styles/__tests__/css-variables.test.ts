import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'fs';
import { resolve } from 'path';

describe('CSS Variables', () => {
  // Use process.cwd() which is set to project root by vitest
  const cssPath = resolve(process.cwd(), 'src/styles/globals.css');

  it('should have globals.css file', () => {
    expect(existsSync(cssPath)).toBe(true);
  });

  describe('Light Mode CSS Variables', () => {
    const cssContent = readFileSync(cssPath, 'utf-8');

    it('should define background color variables', () => {
      expect(cssContent).toContain('--color-bg-primary: #ffffff');
      expect(cssContent).toContain('--color-bg-secondary: #f8fafc');
      expect(cssContent).toContain('--color-bg-tertiary: #f1f5f9');
    });

    it('should define text color variables', () => {
      expect(cssContent).toContain('--color-text-primary: #0f172a');
      expect(cssContent).toContain('--color-text-secondary: #475569');
      expect(cssContent).toContain('--color-text-muted: #94a3b8');
    });

    it('should define accent color variables', () => {
      expect(cssContent).toContain('--color-accent-value: #3b82f6');
      expect(cssContent).toContain('--color-accent-hover-value: #2563eb');
    });

    it('should define semantic color variables', () => {
      expect(cssContent).toContain('--color-danger-value: #ef4444');
      expect(cssContent).toContain('--color-warning-value: #f59e0b');
      expect(cssContent).toContain('--color-success-value: #22c55e');
    });

    it('should define animation timing variables', () => {
      expect(cssContent).toContain('--duration-fast: 150ms');
      expect(cssContent).toContain('--duration-normal: 200ms');
    });
  });

  describe('Dark Mode CSS Variables', () => {
    const cssContent = readFileSync(cssPath, 'utf-8');

    it('should have .dark selector', () => {
      expect(cssContent).toContain('.dark {');
    });

    it('should override background colors in dark mode', () => {
      // Extract dark mode block
      const darkModeMatch = cssContent.match(/\.dark\s*\{([^}]+)\}/);
      expect(darkModeMatch).not.toBeNull();
      const darkModeContent = darkModeMatch![1];

      expect(darkModeContent).toContain('--color-bg-primary: #0f172a');
      expect(darkModeContent).toContain('--color-bg-secondary: #1e293b');
      expect(darkModeContent).toContain('--color-bg-tertiary: #334155');
    });

    it('should override text colors in dark mode', () => {
      const darkModeMatch = cssContent.match(/\.dark\s*\{([^}]+)\}/);
      expect(darkModeMatch).not.toBeNull();
      const darkModeContent = darkModeMatch![1];

      expect(darkModeContent).toContain('--color-text-primary: #f8fafc');
      expect(darkModeContent).toContain('--color-text-secondary: #cbd5e1');
      expect(darkModeContent).toContain('--color-text-muted: #64748b');
    });
  });

  describe('Priority Colors', () => {
    const cssContent = readFileSync(cssPath, 'utf-8');

    it('should define all four priority color variables', () => {
      expect(cssContent).toContain('--color-p1: #ef4444');
      expect(cssContent).toContain('--color-p2: #f59e0b');
      expect(cssContent).toContain('--color-p3: #3b82f6');
      expect(cssContent).toContain('--color-p4: #94a3b8');
    });
  });

  describe('Accessibility Features', () => {
    const cssContent = readFileSync(cssPath, 'utf-8');

    it('should have focus-visible styles', () => {
      expect(cssContent).toMatch(/focus-visible/);
      expect(cssContent).toContain('outline: 2px solid var(--color-accent-value, #3b82f6)');
    });

    it('should have reduced motion media query', () => {
      expect(cssContent).toContain('prefers-reduced-motion: reduce');
      expect(cssContent).toContain('animation-duration: 0.01ms');
      expect(cssContent).toContain('transition-duration: 0.01ms');
    });
  });

  describe('Priority Component Classes', () => {
    const cssContent = readFileSync(cssPath, 'utf-8');

    it('should define priority component classes', () => {
      expect(cssContent).toContain('.priority-p1');
      expect(cssContent).toContain('.priority-p2');
      expect(cssContent).toContain('.priority-p3');
      expect(cssContent).toContain('.priority-p4');
    });
  });
});

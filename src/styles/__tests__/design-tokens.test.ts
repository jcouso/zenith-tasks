import { describe, it, expect } from 'vitest';
import { colors, spacing, borderRadius, shadows, durations, layoutWidths } from '../tokens';

describe('Design Tokens', () => {
  describe('Color Tokens - Light Mode', () => {
    it('should define all light mode background colors', () => {
      expect(colors.light.bgPrimary).toBe('#ffffff');
      expect(colors.light.bgSecondary).toBe('#f8fafc');
      expect(colors.light.bgTertiary).toBe('#f1f5f9');
    });

    it('should define all light mode text colors', () => {
      expect(colors.light.textPrimary).toBe('#0f172a');
      expect(colors.light.textSecondary).toBe('#475569');
      expect(colors.light.textMuted).toBe('#94a3b8');
    });

    it('should define accent colors', () => {
      expect(colors.light.accent).toBe('#3b82f6');
      expect(colors.light.accentHover).toBe('#2563eb');
    });

    it('should define semantic colors', () => {
      expect(colors.light.danger).toBe('#ef4444');
      expect(colors.light.warning).toBe('#f59e0b');
      expect(colors.light.success).toBe('#22c55e');
    });
  });

  describe('Color Tokens - Dark Mode', () => {
    it('should define all dark mode background colors', () => {
      expect(colors.dark.bgPrimary).toBe('#0f172a');
      expect(colors.dark.bgSecondary).toBe('#1e293b');
      expect(colors.dark.bgTertiary).toBe('#334155');
    });

    it('should define all dark mode text colors', () => {
      expect(colors.dark.textPrimary).toBe('#f8fafc');
      expect(colors.dark.textSecondary).toBe('#cbd5e1');
      expect(colors.dark.textMuted).toBe('#64748b');
    });

    it('should define accent colors same as light mode', () => {
      expect(colors.dark.accent).toBe('#3b82f6');
      expect(colors.dark.accentHover).toBe('#2563eb');
    });

    it('should define semantic colors same as light mode', () => {
      expect(colors.dark.danger).toBe('#ef4444');
      expect(colors.dark.warning).toBe('#f59e0b');
      expect(colors.dark.success).toBe('#22c55e');
    });
  });

  describe('Priority Colors', () => {
    it('should define all four priority colors in light mode', () => {
      expect(colors.light.p1).toBe('#ef4444');
      expect(colors.light.p2).toBe('#f59e0b');
      expect(colors.light.p3).toBe('#3b82f6');
      expect(colors.light.p4).toBe('#94a3b8');
    });

    it('should define all four priority colors in dark mode', () => {
      expect(colors.dark.p1).toBe('#ef4444');
      expect(colors.dark.p2).toBe('#f59e0b');
      expect(colors.dark.p3).toBe('#3b82f6');
      expect(colors.dark.p4).toBe('#94a3b8');
    });

    it('should have consistent priority colors between themes', () => {
      expect(colors.light.p1).toBe(colors.dark.p1);
      expect(colors.light.p2).toBe(colors.dark.p2);
      expect(colors.light.p3).toBe(colors.dark.p3);
      expect(colors.light.p4).toBe(colors.dark.p4);
    });
  });

  describe('Light/Dark API Consistency', () => {
    it('should have consistent API between light and dark themes', () => {
      const lightKeys = Object.keys(colors.light).sort();
      const darkKeys = Object.keys(colors.dark).sort();
      expect(lightKeys).toEqual(darkKeys);
    });
  });

  describe('Spacing Tokens', () => {
    it('should define spec spacing values', () => {
      expect(spacing[1]).toBe('4px');
      expect(spacing[2]).toBe('8px');
      expect(spacing[3]).toBe('12px');
      expect(spacing[4]).toBe('16px');
      expect(spacing[6]).toBe('24px');
      expect(spacing[8]).toBe('32px');
    });
  });

  describe('Border Radius Tokens', () => {
    it('should define spec border radius values', () => {
      expect(borderRadius.sm).toBe('4px');
      expect(borderRadius.md).toBe('8px');
      expect(borderRadius.lg).toBe('12px');
    });
  });

  describe('Shadow Tokens', () => {
    it('should define all shadow values', () => {
      expect(shadows.sm).toBe('0 1px 2px rgba(0,0,0,0.05)');
      expect(shadows.md).toBe('0 4px 6px rgba(0,0,0,0.07)');
      expect(shadows.lg).toBe('0 10px 15px rgba(0,0,0,0.1)');
    });
  });

  describe('Duration Tokens', () => {
    it('should define animation duration values', () => {
      expect(durations.fast).toBe('150ms');
      expect(durations.normal).toBe('200ms');
    });
  });

  describe('Layout Width Tokens', () => {
    it('should define layout width values', () => {
      expect(layoutWidths.sidebar).toBe('240px');
      expect(layoutWidths.sidebarCollapsed).toBe('60px');
      expect(layoutWidths.detailPanel).toBe('400px');
      expect(layoutWidths.mainListMin).toBe('400px');
    });
  });
});

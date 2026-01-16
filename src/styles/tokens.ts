export const colors = {
  light: {
    bgPrimary: '#ffffff',
    bgSecondary: '#f8fafc',
    bgTertiary: '#f1f5f9',
    textPrimary: '#0f172a',
    textSecondary: '#475569',
    textMuted: '#94a3b8',
    accent: '#3b82f6',
    accentHover: '#2563eb',
    danger: '#ef4444',
    warning: '#f59e0b',
    success: '#22c55e',
    p1: '#ef4444',
    p2: '#f59e0b',
    p3: '#3b82f6',
    p4: '#94a3b8',
  },
  dark: {
    bgPrimary: '#0f172a',
    bgSecondary: '#1e293b',
    bgTertiary: '#334155',
    textPrimary: '#f8fafc',
    textSecondary: '#cbd5e1',
    textMuted: '#64748b',
    // Same as light mode for consistency
    accent: '#3b82f6',
    accentHover: '#2563eb',
    danger: '#ef4444',
    warning: '#f59e0b',
    success: '#22c55e',
    p1: '#ef4444',
    p2: '#f59e0b',
    p3: '#3b82f6',
    p4: '#94a3b8',
  },
} as const;

export const spacing = {
  1: '4px',
  2: '8px',
  3: '12px',
  4: '16px',
  6: '24px',
  8: '32px',
} as const;

export const borderRadius = {
  sm: '4px',
  md: '8px',
  lg: '12px',
} as const;

export const shadows = {
  sm: '0 1px 2px rgba(0,0,0,0.05)',
  md: '0 4px 6px rgba(0,0,0,0.07)',
  lg: '0 10px 15px rgba(0,0,0,0.1)',
} as const;

export const durations = {
  fast: '150ms',
  normal: '200ms',
} as const;

export const layoutWidths = {
  sidebar: '240px',
  sidebarCollapsed: '60px',
  detailPanel: '400px',
  mainListMin: '400px',
} as const;

/**
 * Z-index scale for layered components.
 * Use these values to ensure consistent stacking across the application.
 *
 * Scale:
 * - sidebar: 30 - Fixed sidebar (desktop)
 * - dropdown: 40 - Dropdowns and popovers
 * - sidebarOverlay: 45 - Mobile sidebar overlay backdrop
 * - sidebarContent: 46 - Mobile sidebar overlay content
 * - modalBackdrop: 50 - Modal overlay/backdrop
 * - modalContent: 51 - Modal content (above backdrop)
 * - commandPalette: 55 - Command palette (above modals)
 * - modalNested: 60 - Nested modals (if needed)
 * - toast: 70 - Toast notifications (always visible)
 * - tooltip: 80 - Tooltips (highest priority UI)
 */
export const zIndex = {
  sidebar: 30,
  dropdown: 40,
  sidebarOverlay: 45,
  sidebarContent: 46,
  modalBackdrop: 50,
  modalContent: 51,
  commandPalette: 55,
  modalNested: 60,
  toast: 70,
  tooltip: 80,
} as const;

export type Theme = 'light' | 'dark';

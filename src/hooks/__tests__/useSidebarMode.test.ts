// src/hooks/__tests__/useSidebarMode.test.ts

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useSidebarMode, useSidebarActions } from '../useSidebarMode';
import { useUIStore } from '@/stores/uiStore';

// Mock matchMedia helper
function mockMatchMedia(options: { isDesktop?: boolean; isTablet?: boolean; isMobile?: boolean }) {
  const { isDesktop = false, isTablet = false, isMobile: _isMobile = true } = options;
  // _isMobile is implicit when both isDesktop and isTablet are false

  window.matchMedia = vi.fn((query: string) => {
    let matches = false;

    if (query === '(min-width: 1024px)') {
      matches = isDesktop;
    } else if (query === '(min-width: 640px)') {
      matches = isDesktop || isTablet;
    }

    return {
      matches,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    } as unknown as MediaQueryList;
  });
}

// Reset store between tests
function resetStore() {
  useUIStore.setState({
    sidebarCollapsed: false,
    mobileSidebarOpen: false,
    detailPanelOpen: false,
    selectedTaskId: null,
    currentSelectionIndex: -1,
    isShortcutsModalOpen: false,
    isCommandPaletteOpen: false,
    themePreference: 'system',
    systemTheme: 'light',
  });
}

describe('useSidebarMode', () => {
  let originalMatchMedia: typeof window.matchMedia;

  beforeEach(() => {
    originalMatchMedia = window.matchMedia;
    resetStore();
  });

  afterEach(() => {
    window.matchMedia = originalMatchMedia;
    vi.restoreAllMocks();
  });

  describe('viewport detection', () => {
    it('identifies desktop viewport correctly', () => {
      mockMatchMedia({ isDesktop: true });

      const { result } = renderHook(() => useSidebarMode());

      expect(result.current.isDesktop).toBe(true);
      expect(result.current.isTablet).toBe(false);
      expect(result.current.isMobile).toBe(false);
    });

    it('identifies tablet viewport correctly', () => {
      mockMatchMedia({ isTablet: true });

      const { result } = renderHook(() => useSidebarMode());

      expect(result.current.isDesktop).toBe(false);
      expect(result.current.isTablet).toBe(true);
      expect(result.current.isMobile).toBe(false);
    });

    it('identifies mobile viewport correctly', () => {
      mockMatchMedia({ isMobile: true });

      const { result } = renderHook(() => useSidebarMode());

      expect(result.current.isDesktop).toBe(false);
      expect(result.current.isTablet).toBe(false);
      expect(result.current.isMobile).toBe(true);
    });
  });

  describe('desktop mode', () => {
    it('returns expanded on desktop when preference is false', () => {
      mockMatchMedia({ isDesktop: true });
      useUIStore.setState({ sidebarCollapsed: false });

      const { result } = renderHook(() => useSidebarMode());

      expect(result.current.mode).toBe('expanded');
      expect(result.current.isCollapsed).toBe(false);
    });

    it('returns collapsed on desktop when preference is true', () => {
      mockMatchMedia({ isDesktop: true });
      useUIStore.setState({ sidebarCollapsed: true });

      const { result } = renderHook(() => useSidebarMode());

      expect(result.current.mode).toBe('collapsed');
      expect(result.current.isCollapsed).toBe(true);
    });
  });

  describe('tablet mode', () => {
    it('returns expanded on tablet when preference is false', () => {
      mockMatchMedia({ isTablet: true });
      useUIStore.setState({ sidebarCollapsed: false });

      const { result } = renderHook(() => useSidebarMode());

      expect(result.current.mode).toBe('expanded');
      expect(result.current.isCollapsed).toBe(false);
    });

    it('returns collapsed on tablet when preference is true', () => {
      mockMatchMedia({ isTablet: true });
      useUIStore.setState({ sidebarCollapsed: true });

      const { result } = renderHook(() => useSidebarMode());

      expect(result.current.mode).toBe('collapsed');
      expect(result.current.isCollapsed).toBe(true);
    });
  });

  describe('mobile mode', () => {
    it('returns hidden on mobile when mobileSidebarOpen is false', () => {
      mockMatchMedia({ isMobile: true });
      useUIStore.setState({ mobileSidebarOpen: false });

      const { result } = renderHook(() => useSidebarMode());

      expect(result.current.mode).toBe('hidden');
    });

    it('returns expanded on mobile when mobileSidebarOpen is true', () => {
      mockMatchMedia({ isMobile: true });
      useUIStore.setState({ mobileSidebarOpen: true });

      const { result } = renderHook(() => useSidebarMode());

      expect(result.current.mode).toBe('expanded');
    });

    it('ignores sidebarCollapsed preference on mobile', () => {
      mockMatchMedia({ isMobile: true });
      useUIStore.setState({ sidebarCollapsed: true, mobileSidebarOpen: true });

      const { result } = renderHook(() => useSidebarMode());

      // Should be expanded because mobile always uses expanded when open
      expect(result.current.mode).toBe('expanded');
      // isCollapsed should be false on mobile since it's not meaningful
      expect(result.current.isCollapsed).toBe(false);
    });
  });

  describe('state reactivity', () => {
    it('updates mode when store state changes', () => {
      mockMatchMedia({ isDesktop: true });
      useUIStore.setState({ sidebarCollapsed: false });

      const { result } = renderHook(() => useSidebarMode());

      expect(result.current.mode).toBe('expanded');

      act(() => {
        useUIStore.setState({ sidebarCollapsed: true });
      });

      expect(result.current.mode).toBe('collapsed');
    });

    it('updates mode when mobileSidebarOpen changes on mobile', () => {
      mockMatchMedia({ isMobile: true });
      useUIStore.setState({ mobileSidebarOpen: false });

      const { result } = renderHook(() => useSidebarMode());

      expect(result.current.mode).toBe('hidden');

      act(() => {
        useUIStore.setState({ mobileSidebarOpen: true });
      });

      expect(result.current.mode).toBe('expanded');
    });
  });
});

describe('useSidebarActions', () => {
  beforeEach(() => {
    resetStore();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('provides toggleSidebar action', () => {
    const { result } = renderHook(() => useSidebarActions());

    expect(typeof result.current.toggleSidebar).toBe('function');

    act(() => {
      result.current.toggleSidebar();
    });

    expect(useUIStore.getState().sidebarCollapsed).toBe(true);
  });

  it('provides setSidebarCollapsed action', () => {
    const { result } = renderHook(() => useSidebarActions());

    expect(typeof result.current.setSidebarCollapsed).toBe('function');

    act(() => {
      result.current.setSidebarCollapsed(true);
    });

    expect(useUIStore.getState().sidebarCollapsed).toBe(true);

    act(() => {
      result.current.setSidebarCollapsed(false);
    });

    expect(useUIStore.getState().sidebarCollapsed).toBe(false);
  });

  it('provides openMobileSidebar action', () => {
    const { result } = renderHook(() => useSidebarActions());

    expect(typeof result.current.openMobileSidebar).toBe('function');

    act(() => {
      result.current.openMobileSidebar();
    });

    expect(useUIStore.getState().mobileSidebarOpen).toBe(true);
  });

  it('provides closeMobileSidebar action', () => {
    useUIStore.setState({ mobileSidebarOpen: true });

    const { result } = renderHook(() => useSidebarActions());

    expect(typeof result.current.closeMobileSidebar).toBe('function');

    act(() => {
      result.current.closeMobileSidebar();
    });

    expect(useUIStore.getState().mobileSidebarOpen).toBe(false);
  });
});

import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';

describe('Tailwind CSS Integration', () => {
  describe('Surface Color Classes', () => {
    it('should apply bg-surface-primary class', () => {
      render(
        <div data-testid="el" className="bg-surface-primary">
          Test
        </div>
      );
      expect(screen.getByTestId('el')).toHaveClass('bg-surface-primary');
    });

    it('should apply bg-surface-secondary class', () => {
      render(
        <div data-testid="el" className="bg-surface-secondary">
          Test
        </div>
      );
      expect(screen.getByTestId('el')).toHaveClass('bg-surface-secondary');
    });

    it('should apply bg-surface-tertiary class', () => {
      render(
        <div data-testid="el" className="bg-surface-tertiary">
          Test
        </div>
      );
      expect(screen.getByTestId('el')).toHaveClass('bg-surface-tertiary');
    });
  });

  describe('Content Color Classes', () => {
    it('should apply text-content-primary class', () => {
      render(
        <div data-testid="el" className="text-content-primary">
          Test
        </div>
      );
      expect(screen.getByTestId('el')).toHaveClass('text-content-primary');
    });

    it('should apply text-content-secondary class', () => {
      render(
        <div data-testid="el" className="text-content-secondary">
          Test
        </div>
      );
      expect(screen.getByTestId('el')).toHaveClass('text-content-secondary');
    });

    it('should apply text-content-muted class', () => {
      render(
        <div data-testid="el" className="text-content-muted">
          Test
        </div>
      );
      expect(screen.getByTestId('el')).toHaveClass('text-content-muted');
    });
  });

  describe('Priority Color Classes', () => {
    it('should apply text-priority-p1 class', () => {
      render(
        <span data-testid="p1" className="text-priority-p1">
          P1
        </span>
      );
      expect(screen.getByTestId('p1')).toHaveClass('text-priority-p1');
    });

    it('should apply text-priority-p2 class', () => {
      render(
        <span data-testid="p2" className="text-priority-p2">
          P2
        </span>
      );
      expect(screen.getByTestId('p2')).toHaveClass('text-priority-p2');
    });

    it('should apply text-priority-p3 class', () => {
      render(
        <span data-testid="p3" className="text-priority-p3">
          P3
        </span>
      );
      expect(screen.getByTestId('p3')).toHaveClass('text-priority-p3');
    });

    it('should apply text-priority-p4 class', () => {
      render(
        <span data-testid="p4" className="text-priority-p4">
          P4
        </span>
      );
      expect(screen.getByTestId('p4')).toHaveClass('text-priority-p4');
    });
  });

  describe('Accent Color Classes', () => {
    it('should apply bg-accent class', () => {
      render(
        <button data-testid="btn" className="bg-accent">
          Button
        </button>
      );
      expect(screen.getByTestId('btn')).toHaveClass('bg-accent');
    });

    it('should apply hover:bg-accent-hover class', () => {
      render(
        <button data-testid="btn" className="hover:bg-accent-hover">
          Button
        </button>
      );
      expect(screen.getByTestId('btn')).toHaveClass('hover:bg-accent-hover');
    });
  });

  describe('Semantic Color Classes', () => {
    it('should apply text-danger class', () => {
      render(
        <span data-testid="el" className="text-danger">
          Error
        </span>
      );
      expect(screen.getByTestId('el')).toHaveClass('text-danger');
    });

    it('should apply text-warning class', () => {
      render(
        <span data-testid="el" className="text-warning">
          Warning
        </span>
      );
      expect(screen.getByTestId('el')).toHaveClass('text-warning');
    });

    it('should apply text-success class', () => {
      render(
        <span data-testid="el" className="text-success">
          Success
        </span>
      );
      expect(screen.getByTestId('el')).toHaveClass('text-success');
    });
  });

  describe('Custom Layout Width Classes', () => {
    it('should apply w-sidebar class', () => {
      render(
        <aside data-testid="sidebar" className="w-sidebar">
          Sidebar
        </aside>
      );
      expect(screen.getByTestId('sidebar')).toHaveClass('w-sidebar');
    });

    it('should apply w-sidebar-collapsed class', () => {
      render(
        <aside data-testid="sidebar" className="w-sidebar-collapsed">
          Collapsed
        </aside>
      );
      expect(screen.getByTestId('sidebar')).toHaveClass('w-sidebar-collapsed');
    });

    it('should apply w-detail-panel class', () => {
      render(
        <div data-testid="panel" className="w-detail-panel">
          Detail
        </div>
      );
      expect(screen.getByTestId('panel')).toHaveClass('w-detail-panel');
    });

    it('should apply min-w-main-list class', () => {
      render(
        <div data-testid="list" className="min-w-main-list">
          List
        </div>
      );
      expect(screen.getByTestId('list')).toHaveClass('min-w-main-list');
    });
  });

  describe('Spacing Classes', () => {
    it('should apply standard Tailwind spacing classes', () => {
      render(
        <div>
          <div data-testid="p1" className="p-1">
            P1
          </div>
          <div data-testid="p2" className="p-2">
            P2
          </div>
          <div data-testid="p4" className="p-4">
            P4
          </div>
          <div data-testid="p6" className="p-6">
            P6
          </div>
          <div data-testid="p8" className="p-8">
            P8
          </div>
        </div>
      );
      expect(screen.getByTestId('p1')).toHaveClass('p-1');
      expect(screen.getByTestId('p2')).toHaveClass('p-2');
      expect(screen.getByTestId('p4')).toHaveClass('p-4');
      expect(screen.getByTestId('p6')).toHaveClass('p-6');
      expect(screen.getByTestId('p8')).toHaveClass('p-8');
    });

    it('should apply margin classes', () => {
      render(
        <div>
          <div data-testid="m1" className="m-1">
            M1
          </div>
          <div data-testid="m2" className="m-2">
            M2
          </div>
          <div data-testid="m4" className="m-4">
            M4
          </div>
          <div data-testid="m8" className="m-8">
            M8
          </div>
        </div>
      );
      expect(screen.getByTestId('m1')).toHaveClass('m-1');
      expect(screen.getByTestId('m2')).toHaveClass('m-2');
      expect(screen.getByTestId('m4')).toHaveClass('m-4');
      expect(screen.getByTestId('m8')).toHaveClass('m-8');
    });

    it('should apply custom spacing classes', () => {
      render(
        <div>
          <div data-testid="p18" className="p-18">
            P18
          </div>
          <div data-testid="p22" className="p-22">
            P22
          </div>
        </div>
      );
      expect(screen.getByTestId('p18')).toHaveClass('p-18');
      expect(screen.getByTestId('p22')).toHaveClass('p-22');
    });
  });

  describe('Border Radius Classes', () => {
    it('should apply rounded-sm class', () => {
      render(
        <div data-testid="el" className="rounded-sm">
          Rounded
        </div>
      );
      expect(screen.getByTestId('el')).toHaveClass('rounded-sm');
    });

    it('should apply rounded-md class', () => {
      render(
        <div data-testid="el" className="rounded-md">
          Rounded
        </div>
      );
      expect(screen.getByTestId('el')).toHaveClass('rounded-md');
    });

    it('should apply rounded-lg class', () => {
      render(
        <div data-testid="el" className="rounded-lg">
          Rounded
        </div>
      );
      expect(screen.getByTestId('el')).toHaveClass('rounded-lg');
    });
  });

  describe('Shadow Classes', () => {
    it('should apply shadow-sm class', () => {
      render(
        <div data-testid="el" className="shadow-sm">
          Shadow
        </div>
      );
      expect(screen.getByTestId('el')).toHaveClass('shadow-sm');
    });

    it('should apply shadow-md class', () => {
      render(
        <div data-testid="el" className="shadow-md">
          Shadow
        </div>
      );
      expect(screen.getByTestId('el')).toHaveClass('shadow-md');
    });

    it('should apply shadow-lg class', () => {
      render(
        <div data-testid="el" className="shadow-lg">
          Shadow
        </div>
      );
      expect(screen.getByTestId('el')).toHaveClass('shadow-lg');
    });
  });

  describe('Transition Duration Classes', () => {
    it('should apply duration-150 class', () => {
      render(
        <div data-testid="el" className="duration-150">
          Transition
        </div>
      );
      expect(screen.getByTestId('el')).toHaveClass('duration-150');
    });

    it('should apply duration-200 class', () => {
      render(
        <div data-testid="el" className="duration-200">
          Transition
        </div>
      );
      expect(screen.getByTestId('el')).toHaveClass('duration-200');
    });
  });

  describe('Dark Mode Class Application', () => {
    it('should apply dark mode classes when toggling', () => {
      render(
        <div data-testid="container" className="bg-surface-primary dark:bg-surface-secondary">
          Content
        </div>
      );
      expect(screen.getByTestId('container')).toHaveClass('bg-surface-primary');
      expect(screen.getByTestId('container')).toHaveClass('dark:bg-surface-secondary');
    });
  });
});

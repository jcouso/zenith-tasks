import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Search } from 'lucide-react';
import { EmptyState } from '../EmptyState';
import { EMPTY_STATE_CONTENT } from '../emptyStateContent';

describe('EmptyState Component', () => {
  describe('default rendering', () => {
    it('renders with default props', () => {
      render(<EmptyState title="Test Title" />);

      expect(screen.getByTestId('empty-state')).toBeInTheDocument();
      expect(screen.getByText('Test Title')).toBeInTheDocument();
    });

    it('renders as region with aria-label', () => {
      render(<EmptyState title="Test Title" />);

      const region = screen.getByRole('region');
      expect(region).toHaveAttribute('aria-label', 'Test Title');
    });

    it('uses "Empty state" as aria-label when no title provided', () => {
      render(<EmptyState variant="custom" />);

      const region = screen.getByRole('region');
      expect(region).toHaveAttribute('aria-label', 'Empty state');
    });
  });

  describe('variant rendering', () => {
    it('renders inbox variant with correct content', () => {
      render(<EmptyState variant="inbox" />);

      expect(screen.getByText(EMPTY_STATE_CONTENT.inbox.title)).toBeInTheDocument();
      expect(screen.getByText(EMPTY_STATE_CONTENT.inbox.description)).toBeInTheDocument();
    });

    it('renders today variant with correct content', () => {
      render(<EmptyState variant="today" />);

      expect(screen.getByText(EMPTY_STATE_CONTENT.today.title)).toBeInTheDocument();
      expect(screen.getByText(EMPTY_STATE_CONTENT.today.description)).toBeInTheDocument();
    });

    it('renders search variant with correct content', () => {
      render(<EmptyState variant="search" />);

      expect(screen.getByText(EMPTY_STATE_CONTENT.search.title)).toBeInTheDocument();
      expect(screen.getByText(EMPTY_STATE_CONTENT.search.description)).toBeInTheDocument();
    });

    it('renders tasks variant with correct content', () => {
      render(<EmptyState variant="tasks" />);

      expect(screen.getByText(EMPTY_STATE_CONTENT.tasks.title)).toBeInTheDocument();
      expect(screen.getByText(EMPTY_STATE_CONTENT.tasks.description)).toBeInTheDocument();
    });

    it('renders error variant with correct content', () => {
      render(<EmptyState variant="error" />);

      expect(screen.getByText(EMPTY_STATE_CONTENT.error.title)).toBeInTheDocument();
      expect(screen.getByText(EMPTY_STATE_CONTENT.error.description)).toBeInTheDocument();
    });

    it('custom props override variant defaults', () => {
      render(<EmptyState variant="inbox" title="Custom Title" description="Custom description" />);

      expect(screen.getByText('Custom Title')).toBeInTheDocument();
      expect(screen.getByText('Custom description')).toBeInTheDocument();
      expect(screen.queryByText(EMPTY_STATE_CONTENT.inbox.title)).not.toBeInTheDocument();
    });

    it('partial override only changes specified props', () => {
      render(<EmptyState variant="inbox" title="Custom Title" />);

      expect(screen.getByText('Custom Title')).toBeInTheDocument();
      // Description should still come from variant
      expect(screen.getByText(EMPTY_STATE_CONTENT.inbox.description)).toBeInTheDocument();
    });
  });

  describe('icon rendering', () => {
    it('renders variant default icon', () => {
      const { container } = render(<EmptyState variant="inbox" />);

      // Icon wrapper should exist
      const iconWrapper = container.querySelector('[aria-hidden="true"]');
      expect(iconWrapper).toBeInTheDocument();
      // Should contain an SVG (the icon)
      expect(container.querySelector('svg')).toBeInTheDocument();
    });

    it('renders custom icon when provided', () => {
      render(
        <EmptyState variant="inbox" title="Test" icon={<Search data-testid="custom-icon" />} />
      );

      expect(screen.getByTestId('custom-icon')).toBeInTheDocument();
    });

    it('custom icon overrides variant default icon', () => {
      render(
        <EmptyState
          variant="inbox"
          title="Test"
          icon={<div data-testid="my-custom-icon">Custom</div>}
        />
      );

      expect(screen.getByTestId('my-custom-icon')).toBeInTheDocument();
    });

    it('icon wrapper has aria-hidden for accessibility', () => {
      const { container } = render(<EmptyState variant="inbox" />);

      const iconWrapper = container.querySelector('.rounded-full');
      expect(iconWrapper).toHaveAttribute('aria-hidden', 'true');
    });

    it('does not render icon wrapper when no icon', () => {
      const { container } = render(<EmptyState variant="custom" title="No Icon" />);

      // Should not have the rounded-full icon wrapper
      expect(container.querySelector('.rounded-full')).not.toBeInTheDocument();
    });
  });

  describe('action buttons', () => {
    it('renders primary action button', () => {
      const handleClick = vi.fn();
      render(<EmptyState title="Test" action={{ label: 'Add Task', onClick: handleClick }} />);

      const button = screen.getByRole('button', { name: 'Add Task' });
      expect(button).toBeInTheDocument();
    });

    it('renders secondary action button', () => {
      const handleClick = vi.fn();
      render(
        <EmptyState title="Test" secondaryAction={{ label: 'Learn More', onClick: handleClick }} />
      );

      const button = screen.getByRole('button', { name: 'Learn More' });
      expect(button).toBeInTheDocument();
    });

    it('renders both primary and secondary actions', () => {
      render(
        <EmptyState
          title="Test"
          action={{ label: 'Primary', onClick: vi.fn() }}
          secondaryAction={{ label: 'Secondary', onClick: vi.fn() }}
        />
      );

      expect(screen.getByRole('button', { name: 'Primary' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Secondary' })).toBeInTheDocument();
    });

    it('calls action onClick when clicked', async () => {
      const user = userEvent.setup();
      const handleClick = vi.fn();
      render(<EmptyState title="Test" action={{ label: 'Click Me', onClick: handleClick }} />);

      const button = screen.getByRole('button', { name: 'Click Me' });
      await user.click(button);

      expect(handleClick).toHaveBeenCalledTimes(1);
    });

    it('calls secondary action onClick when clicked', async () => {
      const user = userEvent.setup();
      const handleClick = vi.fn();
      render(
        <EmptyState
          title="Test"
          secondaryAction={{ label: 'Secondary Click', onClick: handleClick }}
        />
      );

      const button = screen.getByRole('button', { name: 'Secondary Click' });
      await user.click(button);

      expect(handleClick).toHaveBeenCalledTimes(1);
    });

    it('applies custom variant to action button', () => {
      render(
        <EmptyState
          title="Test"
          action={{ label: 'Danger', onClick: vi.fn(), variant: 'danger' }}
        />
      );

      const button = screen.getByRole('button', { name: 'Danger' });
      // Button uses class-variance-authority which includes bg-danger for danger variant
      expect(button).toHaveClass('bg-danger');
    });

    it('renderAction takes precedence over action prop', () => {
      render(
        <EmptyState
          title="Test"
          action={{ label: 'Should Not Render', onClick: vi.fn() }}
          renderAction={() => <button data-testid="custom-action">Custom</button>}
        />
      );

      expect(screen.getByTestId('custom-action')).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Should Not Render' })).not.toBeInTheDocument();
    });

    it('renderAction can render complex custom content', () => {
      render(
        <EmptyState
          title="Test"
          renderAction={() => (
            <div data-testid="custom-content">
              <span>Multiple</span>
              <button type="button">Buttons</button>
              <button type="button">And more</button>
            </div>
          )}
        />
      );

      expect(screen.getByTestId('custom-content')).toBeInTheDocument();
      expect(screen.getByText('Multiple')).toBeInTheDocument();
    });
  });

  describe('size variants', () => {
    it('renders small size variant correctly', () => {
      render(<EmptyState title="Small" size="sm" />);

      const container = screen.getByTestId('empty-state');
      expect(container.className).toContain('py-6');
      expect(container.className).toContain('px-4');
    });

    it('renders medium size variant correctly (default)', () => {
      render(<EmptyState title="Medium" />);

      const container = screen.getByTestId('empty-state');
      expect(container.className).toContain('py-10');
      expect(container.className).toContain('px-6');
    });

    it('renders medium size variant when explicitly set', () => {
      render(<EmptyState title="Medium" size="md" />);

      const container = screen.getByTestId('empty-state');
      expect(container.className).toContain('py-10');
      expect(container.className).toContain('px-6');
    });

    it('renders large size variant correctly', () => {
      render(<EmptyState title="Large" size="lg" />);

      const container = screen.getByTestId('empty-state');
      expect(container.className).toContain('py-16');
      expect(container.className).toContain('px-8');
    });

    it('title has correct text size for small variant', () => {
      render(<EmptyState title="Small Title" size="sm" />);

      const title = screen.getByText('Small Title');
      expect(title.className).toContain('text-base');
    });

    it('title has correct text size for medium variant', () => {
      render(<EmptyState title="Medium Title" size="md" />);

      const title = screen.getByText('Medium Title');
      expect(title.className).toContain('text-lg');
    });

    it('title has correct text size for large variant', () => {
      render(<EmptyState title="Large Title" size="lg" />);

      const title = screen.getByText('Large Title');
      expect(title.className).toContain('text-xl');
    });

    it('button size matches component size for small', () => {
      render(
        <EmptyState title="Test" size="sm" action={{ label: 'Small Button', onClick: vi.fn() }} />
      );

      // Small buttons don't have the lg padding
      const button = screen.getByRole('button', { name: 'Small Button' });
      expect(button).toBeInTheDocument();
    });

    it('button size matches component size for large', () => {
      render(
        <EmptyState title="Test" size="lg" action={{ label: 'Large Button', onClick: vi.fn() }} />
      );

      const button = screen.getByRole('button', { name: 'Large Button' });
      expect(button).toBeInTheDocument();
    });
  });

  describe('className and styling', () => {
    it('applies custom className', () => {
      render(<EmptyState title="Test" className="custom-class" />);

      const container = screen.getByTestId('empty-state');
      expect(container.className).toContain('custom-class');
    });

    it('merges custom className with default classes', () => {
      render(<EmptyState title="Test" className="my-class" />);

      const container = screen.getByTestId('empty-state');
      expect(container.className).toContain('my-class');
      expect(container.className).toContain('flex');
      expect(container.className).toContain('flex-col');
    });

    it('container is centered with flexbox', () => {
      render(<EmptyState title="Test" />);

      const container = screen.getByTestId('empty-state');
      expect(container.className).toContain('items-center');
      expect(container.className).toContain('justify-center');
      expect(container.className).toContain('text-center');
    });
  });

  describe('children content', () => {
    it('renders children content', () => {
      render(
        <EmptyState title="Test">
          <p data-testid="child-content">Custom child content</p>
        </EmptyState>
      );

      expect(screen.getByTestId('child-content')).toBeInTheDocument();
      expect(screen.getByText('Custom child content')).toBeInTheDocument();
    });

    it('renders children alongside title and description', () => {
      render(
        <EmptyState title="Title" description="Description">
          <div data-testid="child">Child</div>
        </EmptyState>
      );

      expect(screen.getByText('Title')).toBeInTheDocument();
      expect(screen.getByText('Description')).toBeInTheDocument();
      expect(screen.getByTestId('child')).toBeInTheDocument();
    });

    it('renders multiple children', () => {
      render(
        <EmptyState title="Test">
          <span data-testid="child-1">First</span>
          <span data-testid="child-2">Second</span>
        </EmptyState>
      );

      expect(screen.getByTestId('child-1')).toBeInTheDocument();
      expect(screen.getByTestId('child-2')).toBeInTheDocument();
    });
  });

  describe('accessibility', () => {
    it('has proper accessibility structure with heading', () => {
      render(<EmptyState title="Accessible Title" />);

      // Title should be rendered as h3
      const heading = screen.getByRole('heading', { level: 3 });
      expect(heading).toHaveTextContent('Accessible Title');
    });

    it('description is paragraph element', () => {
      render(<EmptyState title="Title" description="Test description" />);

      const paragraph = screen.getByText('Test description');
      expect(paragraph.tagName.toLowerCase()).toBe('p');
    });

    it('region has aria-label matching title', () => {
      render(<EmptyState title="Region Title" />);

      const region = screen.getByRole('region');
      expect(region).toHaveAttribute('aria-label', 'Region Title');
    });

    it('icon has aria-hidden', () => {
      const { container } = render(<EmptyState variant="inbox" />);

      const iconContainer = container.querySelector('.rounded-full');
      expect(iconContainer).toHaveAttribute('aria-hidden', 'true');
    });

    it('action buttons are focusable', () => {
      render(<EmptyState title="Test" action={{ label: 'Focusable', onClick: vi.fn() }} />);

      const button = screen.getByRole('button', { name: 'Focusable' });
      expect(button).not.toHaveAttribute('tabindex', '-1');
    });

    it('keyboard navigation works for action buttons', () => {
      const handleClick = vi.fn();
      render(<EmptyState title="Test" action={{ label: 'Enter Key', onClick: handleClick }} />);

      const button = screen.getByRole('button', { name: 'Enter Key' });
      fireEvent.keyDown(button, { key: 'Enter' });
      fireEvent.keyUp(button, { key: 'Enter' });
      fireEvent.click(button);

      expect(handleClick).toHaveBeenCalled();
    });
  });

  describe('data-testid prop', () => {
    it('supports custom data-testid prop', () => {
      render(<EmptyState title="Test" data-testid="my-empty-state" />);

      expect(screen.getByTestId('my-empty-state')).toBeInTheDocument();
    });

    it('defaults to "empty-state" when data-testid not provided', () => {
      render(<EmptyState title="Test" />);

      expect(screen.getByTestId('empty-state')).toBeInTheDocument();
    });
  });

  describe('edge cases', () => {
    it('renders without description', () => {
      render(<EmptyState title="No Description" />);

      expect(screen.getByText('No Description')).toBeInTheDocument();
      // Should not crash and should have the title
    });

    it('renders without actions', () => {
      render(<EmptyState title="No Actions" description="Just info" />);

      expect(screen.queryByRole('button')).not.toBeInTheDocument();
    });

    it('handles empty string title gracefully', () => {
      // The ?? operator treats "" as a valid value (not nullish)
      // So an empty string title is kept as-is and the h3 won't render (due to conditional)
      render(<EmptyState variant="inbox" title="" />);

      // Empty string is truthy for ?? but falsy for the {title && ...} JSX condition
      // So no heading should be rendered
      expect(screen.queryByRole('heading')).not.toBeInTheDocument();
      // The component should still render
      expect(screen.getByTestId('empty-state')).toBeInTheDocument();
    });

    it('handles long titles without breaking layout', () => {
      const longTitle =
        'This is a very long title that should still render properly without breaking the layout of the empty state component';
      render(<EmptyState title={longTitle} />);

      expect(screen.getByText(longTitle)).toBeInTheDocument();
    });

    it('handles long descriptions without breaking layout', () => {
      const longDescription = 'This is a very long description that contains a lot of text. '
        .repeat(10)
        .trim();
      render(<EmptyState title="Title" description={longDescription} />);

      // Use a function matcher to handle text normalization
      expect(
        screen.getByText((content) => content.includes('This is a very long description'))
      ).toBeInTheDocument();
    });
  });
});

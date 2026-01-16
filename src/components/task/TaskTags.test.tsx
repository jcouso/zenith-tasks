import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { TaskTags } from './TaskTags';

describe('TaskTags', () => {
  describe('renders tags correctly', () => {
    it('renders all tags when count is within maxVisible', () => {
      render(<TaskTags tags={['work', 'urgent']} />);

      expect(screen.getByText('work')).toBeInTheDocument();
      expect(screen.getByText('urgent')).toBeInTheDocument();
    });

    it('renders up to maxVisible tags by default (3)', () => {
      render(<TaskTags tags={['a', 'b', 'c']} />);

      expect(screen.getByText('a')).toBeInTheDocument();
      expect(screen.getByText('b')).toBeInTheDocument();
      expect(screen.getByText('c')).toBeInTheDocument();
    });

    it('respects custom maxVisible prop', () => {
      render(<TaskTags tags={['a', 'b', 'c', 'd']} maxVisible={2} />);

      expect(screen.getByText('a')).toBeInTheDocument();
      expect(screen.getByText('b')).toBeInTheDocument();
      expect(screen.queryByText('c')).not.toBeInTheDocument();
      expect(screen.queryByText('d')).not.toBeInTheDocument();
    });
  });

  describe('overflow indicator', () => {
    it('shows overflow count when tags exceed maxVisible', () => {
      render(<TaskTags tags={['a', 'b', 'c', 'd', 'e']} maxVisible={3} />);

      // Shows first 3 tags
      expect(screen.getByText('a')).toBeInTheDocument();
      expect(screen.getByText('b')).toBeInTheDocument();
      expect(screen.getByText('c')).toBeInTheDocument();

      // Shows overflow indicator (+2)
      expect(screen.getByText('+2')).toBeInTheDocument();
    });

    it('overflow indicator has accessible label with hidden tag names', () => {
      render(<TaskTags tags={['work', 'urgent', 'bug', 'frontend', 'backend']} maxVisible={2} />);

      const overflowBadge = screen.getByLabelText('3 more tags: bug, frontend, backend');
      expect(overflowBadge).toHaveTextContent('+3');
    });

    it('does not show overflow indicator when exactly maxVisible tags', () => {
      render(<TaskTags tags={['a', 'b', 'c']} maxVisible={3} />);

      expect(screen.queryByText(/^\+\d+$/)).not.toBeInTheDocument();
    });
  });

  describe('handles null/undefined/empty arrays', () => {
    it('returns null for null tags', () => {
      const { container } = render(<TaskTags tags={null} />);
      expect(container.firstChild).toBeNull();
    });

    it('returns null for undefined tags', () => {
      // @ts-expect-error - Testing undefined handling explicitly
      const { container } = render(<TaskTags tags={undefined} />);
      expect(container.firstChild).toBeNull();
    });

    it('returns null for empty array', () => {
      const { container } = render(<TaskTags tags={[]} />);
      expect(container.firstChild).toBeNull();
    });
  });

  describe('className prop', () => {
    it('applies additional CSS classes', () => {
      const { container } = render(<TaskTags tags={['work']} className="custom-class" />);

      // The outer container should have the custom class
      const wrapper = container.firstChild;
      expect(wrapper).toHaveClass('custom-class');
    });
  });

  describe('single tag edge case', () => {
    it('renders a single tag without overflow', () => {
      render(<TaskTags tags={['only-one']} />);

      expect(screen.getByText('only-one')).toBeInTheDocument();
      expect(screen.queryByText(/^\+\d+$/)).not.toBeInTheDocument();
    });
  });
});

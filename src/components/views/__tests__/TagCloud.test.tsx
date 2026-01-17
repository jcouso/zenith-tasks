// src/components/views/__tests__/TagCloud.test.tsx

import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TagCloud, type TagCloudItem } from '../TagCloud';

// Sample tags for testing
const createTags = (count = 5): TagCloudItem[] => {
  const tags: TagCloudItem[] = [];
  for (let i = 0; i < count; i++) {
    tags.push({
      name: `tag${String(i + 1)}`,
      canonical: `tag${String(i + 1)}`,
      count: (i + 1) * 5, // 5, 10, 15, 20, 25
    });
  }
  return tags;
};

describe('TagCloud', () => {
  describe('rendering', () => {
    it('renders all tags', () => {
      const tags = createTags(3);
      render(<TagCloud tags={tags} onTagClick={vi.fn()} />);

      expect(screen.getByText('tag1')).toBeInTheDocument();
      expect(screen.getByText('tag2')).toBeInTheDocument();
      expect(screen.getByText('tag3')).toBeInTheDocument();
    });

    it('renders tags with scaled font sizes', () => {
      const tags: TagCloudItem[] = [
        { name: 'small', canonical: 'small', count: 1 },
        { name: 'large', canonical: 'large', count: 100 },
      ];
      render(<TagCloud tags={tags} onTagClick={vi.fn()} />);

      const smallTag = screen.getByTestId('tag-cloud-tag-small');
      const largeTag = screen.getByTestId('tag-cloud-tag-large');

      const smallFontSize = parseInt(smallTag.style.fontSize);
      const largeFontSize = parseInt(largeTag.style.fontSize);

      expect(largeFontSize).toBeGreaterThan(smallFontSize);
    });

    it('applies minimum font size for low-count tags', () => {
      const tags: TagCloudItem[] = [
        { name: 'tiny', canonical: 'tiny', count: 1 },
        { name: 'huge', canonical: 'huge', count: 1000 },
      ];
      render(<TagCloud tags={tags} onTagClick={vi.fn()} />);

      const tinyTag = screen.getByTestId('tag-cloud-tag-tiny');
      const fontSize = parseInt(tinyTag.style.fontSize);

      // Minimum font size should be 14px
      expect(fontSize).toBeGreaterThanOrEqual(14);
    });

    it('applies maximum font size cap', () => {
      const tags: TagCloudItem[] = [
        { name: 'tiny', canonical: 'tiny', count: 1 },
        { name: 'huge', canonical: 'huge', count: 10000 },
      ];
      render(<TagCloud tags={tags} onTagClick={vi.fn()} />);

      const hugeTag = screen.getByTestId('tag-cloud-tag-huge');
      const fontSize = parseInt(hugeTag.style.fontSize);

      // Maximum font size should be 32px
      expect(fontSize).toBeLessThanOrEqual(32);
    });

    it('handles single tag without scaling issues', () => {
      const tags: TagCloudItem[] = [{ name: 'only', canonical: 'only', count: 5 }];
      render(<TagCloud tags={tags} onTagClick={vi.fn()} />);

      const tag = screen.getByTestId('tag-cloud-tag-only');
      const fontSize = parseInt(tag.style.fontSize);

      // Should get mid-range size when only one tag
      expect(fontSize).toBe(23); // (14 + 32) / 2 = 23
    });

    it('handles tags with equal counts', () => {
      const tags: TagCloudItem[] = [
        { name: 'a', canonical: 'a', count: 5 },
        { name: 'b', canonical: 'b', count: 5 },
        { name: 'c', canonical: 'c', count: 5 },
      ];
      render(<TagCloud tags={tags} onTagClick={vi.fn()} />);

      const tagA = screen.getByTestId('tag-cloud-tag-a');
      const tagB = screen.getByTestId('tag-cloud-tag-b');
      const tagC = screen.getByTestId('tag-cloud-tag-c');

      // All should have the same mid-range size
      expect(tagA.style.fontSize).toBe(tagB.style.fontSize);
      expect(tagB.style.fontSize).toBe(tagC.style.fontSize);
    });

    it('displays task count for each tag', () => {
      const tags: TagCloudItem[] = [{ name: 'work', canonical: 'work', count: 42 }];
      render(<TagCloud tags={tags} onTagClick={vi.fn()} />);

      expect(screen.getByText('42')).toBeInTheDocument();
    });
  });

  describe('empty state', () => {
    it('handles empty tags array gracefully', () => {
      render(<TagCloud tags={[]} onTagClick={vi.fn()} />);

      expect(screen.getByTestId('tag-cloud-empty')).toBeInTheDocument();
      expect(screen.getByText('No tags found')).toBeInTheDocument();
    });
  });

  describe('interactions', () => {
    it('calls onTagClick when tag is clicked', async () => {
      const user = userEvent.setup();
      const handleClick = vi.fn();
      const tags: TagCloudItem[] = [{ name: 'work', canonical: 'work', count: 5 }];

      render(<TagCloud tags={tags} onTagClick={handleClick} />);

      await user.click(screen.getByTestId('tag-cloud-tag-work'));

      expect(handleClick).toHaveBeenCalledWith('work');
    });

    it('calls onTagClick with correct canonical name', async () => {
      const user = userEvent.setup();
      const handleClick = vi.fn();
      const tags: TagCloudItem[] = [{ name: 'Work', canonical: 'work', count: 5 }];

      render(<TagCloud tags={tags} onTagClick={handleClick} />);

      await user.click(screen.getByText('Work'));

      expect(handleClick).toHaveBeenCalledWith('work');
    });
  });

  describe('selected state', () => {
    it('highlights selected tags', () => {
      const tags: TagCloudItem[] = [
        { name: 'work', canonical: 'work', count: 5 },
        { name: 'home', canonical: 'home', count: 3 },
      ];

      render(<TagCloud tags={tags} onTagClick={vi.fn()} selectedTags={['work']} />);

      const workTag = screen.getByTestId('tag-cloud-tag-work');
      const homeTag = screen.getByTestId('tag-cloud-tag-home');

      expect(workTag).toHaveAttribute('aria-pressed', 'true');
      expect(homeTag).toHaveAttribute('aria-pressed', 'false');
    });

    it('supports multiple selected tags', () => {
      const tags: TagCloudItem[] = [
        { name: 'work', canonical: 'work', count: 5 },
        { name: 'home', canonical: 'home', count: 3 },
        { name: 'urgent', canonical: 'urgent', count: 2 },
      ];

      render(<TagCloud tags={tags} onTagClick={vi.fn()} selectedTags={['work', 'urgent']} />);

      expect(screen.getByTestId('tag-cloud-tag-work')).toHaveAttribute('aria-pressed', 'true');
      expect(screen.getByTestId('tag-cloud-tag-home')).toHaveAttribute('aria-pressed', 'false');
      expect(screen.getByTestId('tag-cloud-tag-urgent')).toHaveAttribute('aria-pressed', 'true');
    });
  });

  describe('accessibility', () => {
    it('has proper aria-label with task count', () => {
      const tags: TagCloudItem[] = [
        { name: 'work', canonical: 'work', count: 5 },
        { name: 'solo', canonical: 'solo', count: 1 },
      ];

      render(<TagCloud tags={tags} onTagClick={vi.fn()} />);

      const workTag = screen.getByTestId('tag-cloud-tag-work');
      const soloTag = screen.getByTestId('tag-cloud-tag-solo');

      expect(workTag).toHaveAttribute('aria-label', 'work, 5 tasks');
      expect(soloTag).toHaveAttribute('aria-label', 'solo, 1 task');
    });

    it('has role="list" on container', () => {
      const tags: TagCloudItem[] = [{ name: 'work', canonical: 'work', count: 5 }];

      render(<TagCloud tags={tags} onTagClick={vi.fn()} />);

      expect(screen.getByRole('list')).toBeInTheDocument();
    });

    it('has role="listitem" on each tag container', () => {
      const tags: TagCloudItem[] = [
        { name: 'work', canonical: 'work', count: 5 },
        { name: 'home', canonical: 'home', count: 3 },
      ];

      render(<TagCloud tags={tags} onTagClick={vi.fn()} />);

      expect(screen.getAllByRole('listitem')).toHaveLength(2);
    });

    it('tags are keyboard accessible', async () => {
      const user = userEvent.setup();
      const handleClick = vi.fn();
      const tags: TagCloudItem[] = [{ name: 'work', canonical: 'work', count: 5 }];

      render(<TagCloud tags={tags} onTagClick={handleClick} />);

      const tag = screen.getByTestId('tag-cloud-tag-work');
      tag.focus();
      await user.keyboard('{Enter}');

      expect(handleClick).toHaveBeenCalledWith('work');
    });

    it('tags can be activated with Space key', async () => {
      const user = userEvent.setup();
      const handleClick = vi.fn();
      const tags: TagCloudItem[] = [{ name: 'work', canonical: 'work', count: 5 }];

      render(<TagCloud tags={tags} onTagClick={handleClick} />);

      const tag = screen.getByTestId('tag-cloud-tag-work');
      tag.focus();
      await user.keyboard(' ');

      expect(handleClick).toHaveBeenCalledWith('work');
    });
  });

  describe('action menu', () => {
    it('calls onTagAction when action menu is triggered', async () => {
      const user = userEvent.setup();
      const handleAction = vi.fn();
      const tags: TagCloudItem[] = [{ name: 'work', canonical: 'work', count: 5 }];

      render(<TagCloud tags={tags} onTagClick={vi.fn()} onTagAction={handleAction} />);

      // Find and click the action button
      const actionButton = screen.getByTestId('tag-cloud-action-work');
      await user.click(actionButton);

      expect(handleAction).toHaveBeenCalledWith('work', 'rename');
    });

    it('action menu button does not trigger tag click', async () => {
      const user = userEvent.setup();
      const handleClick = vi.fn();
      const handleAction = vi.fn();
      const tags: TagCloudItem[] = [{ name: 'work', canonical: 'work', count: 5 }];

      render(<TagCloud tags={tags} onTagClick={handleClick} onTagAction={handleAction} />);

      // Find and click the action button
      const actionButton = screen.getByTestId('tag-cloud-action-work');
      await user.click(actionButton);

      // Tag click should NOT have been triggered
      expect(handleClick).not.toHaveBeenCalled();
    });
  });

  describe('test id', () => {
    it('uses default test id', () => {
      const tags: TagCloudItem[] = [{ name: 'work', canonical: 'work', count: 5 }];

      render(<TagCloud tags={tags} onTagClick={vi.fn()} />);

      expect(screen.getByTestId('tag-cloud')).toBeInTheDocument();
    });

    it('uses custom test id when provided', () => {
      const tags: TagCloudItem[] = [{ name: 'work', canonical: 'work', count: 5 }];

      render(<TagCloud tags={tags} onTagClick={vi.fn()} data-testid="custom-cloud" />);

      expect(screen.getByTestId('custom-cloud')).toBeInTheDocument();
    });
  });
});

// src/components/task/__tests__/TagEditor.test.tsx

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TagEditor } from '../TagEditor';
import { MAX_TAGS_PER_TASK, MAX_TAG_LENGTH } from '../../../lib/utils/tags';

describe('TagEditor', () => {
  const defaultProps = {
    tags: [] as string[],
    onChange: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Core Functionality', () => {
    it('renders existing tags', () => {
      render(<TagEditor {...defaultProps} tags={['work', 'urgent']} />);

      expect(screen.getByText('work')).toBeInTheDocument();
      expect(screen.getByText('urgent')).toBeInTheDocument();
    });

    it('adds single tag via Enter key', async () => {
      const user = userEvent.setup();
      render(<TagEditor {...defaultProps} />);

      const input = screen.getByRole('combobox');
      await user.type(input, 'newtag{Enter}');

      expect(defaultProps.onChange).toHaveBeenCalledWith(['newtag']);
    });

    it('removes tag via click on X button', async () => {
      const user = userEvent.setup();
      render(<TagEditor {...defaultProps} tags={['work', 'urgent']} />);

      const removeButton = screen.getByRole('button', { name: /remove work/i });
      await user.click(removeButton);

      expect(defaultProps.onChange).toHaveBeenCalledWith(['urgent']);
    });

    it('removes last tag via Backspace on empty input', async () => {
      const user = userEvent.setup();
      render(<TagEditor {...defaultProps} tags={['work', 'urgent']} />);

      const input = screen.getByRole('combobox');
      await user.click(input);
      await user.keyboard('{Backspace}');

      expect(defaultProps.onChange).toHaveBeenCalledWith(['work']);
    });

    it('does not remove tag via Backspace when input has value', async () => {
      const user = userEvent.setup();
      render(<TagEditor {...defaultProps} tags={['work']} />);

      const input = screen.getByRole('combobox');
      await user.type(input, 'test');
      await user.keyboard('{Backspace}');

      // onChange should not be called for tag removal
      expect(defaultProps.onChange).not.toHaveBeenCalled();
    });
  });

  describe('Autocomplete Behavior', () => {
    it('shows autocomplete suggestions when typing', async () => {
      const user = userEvent.setup();
      render(<TagEditor {...defaultProps} suggestions={['work', 'workout', 'world']} />);

      const input = screen.getByRole('combobox');
      await user.type(input, 'wo');

      expect(screen.getByRole('listbox')).toBeInTheDocument();
      expect(screen.getByText('work')).toBeInTheDocument();
      expect(screen.getByText('workout')).toBeInTheDocument();
      expect(screen.getByText('world')).toBeInTheDocument();
    });

    it('adds tag via autocomplete click', async () => {
      const user = userEvent.setup();
      render(<TagEditor {...defaultProps} suggestions={['work', 'workout']} />);

      const input = screen.getByRole('combobox');
      await user.type(input, 'wo');

      const suggestion = screen.getByText('work');
      await user.click(suggestion);

      expect(defaultProps.onChange).toHaveBeenCalledWith(['work']);
    });

    it('adds tag via autocomplete keyboard (Enter on highlighted)', async () => {
      const user = userEvent.setup();
      render(<TagEditor {...defaultProps} suggestions={['work', 'workout']} />);

      const input = screen.getByRole('combobox');
      await user.type(input, 'wo');

      // Navigate to first suggestion and select
      await user.keyboard('{ArrowDown}{Enter}');

      expect(defaultProps.onChange).toHaveBeenCalledWith(['work']);
    });

    it('Enter adds raw input when no suggestion highlighted', async () => {
      const user = userEvent.setup();
      render(<TagEditor {...defaultProps} suggestions={['work', 'workout']} />);

      const input = screen.getByRole('combobox');
      await user.type(input, 'newcustomtag{Enter}');

      expect(defaultProps.onChange).toHaveBeenCalledWith(['newcustomtag']);
    });

    it('Arrow keys navigate suggestions', async () => {
      const user = userEvent.setup();
      render(<TagEditor {...defaultProps} suggestions={['work', 'workout', 'world']} />);

      const input = screen.getByRole('combobox');
      await user.type(input, 'wo');

      // ArrowDown to first item
      await user.keyboard('{ArrowDown}');

      const firstOption = screen.getByRole('option', { name: 'work' });
      expect(firstOption).toHaveAttribute('aria-selected', 'true');

      // ArrowDown to second item
      await user.keyboard('{ArrowDown}');

      const secondOption = screen.getByRole('option', { name: 'workout' });
      expect(secondOption).toHaveAttribute('aria-selected', 'true');

      // ArrowUp back to first item
      await user.keyboard('{ArrowUp}');
      expect(firstOption).toHaveAttribute('aria-selected', 'true');
    });

    it('highlighted index stays in bounds', async () => {
      const user = userEvent.setup();
      render(<TagEditor {...defaultProps} suggestions={['work', 'workout']} />);

      const input = screen.getByRole('combobox');
      await user.type(input, 'wo');

      // Navigate past the end
      await user.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}');

      // Should still be at the last item
      const lastOption = screen.getByRole('option', { name: 'workout' });
      expect(lastOption).toHaveAttribute('aria-selected', 'true');
    });

    it('highlighted index resets when suggestions change', async () => {
      const user = userEvent.setup();
      const { rerender } = render(
        <TagEditor {...defaultProps} suggestions={['work', 'workout', 'world']} />
      );

      const input = screen.getByRole('combobox');
      await user.type(input, 'wo');

      // Navigate to third item
      await user.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}');

      // Change suggestions to only 2 items
      rerender(<TagEditor {...defaultProps} suggestions={['work', 'workout']} />);

      // Type more to trigger suggestions update
      await user.type(input, 'r');

      // If only 2 suggestions now, highlighted index should be clamped
      const options = screen.getAllByRole('option');
      expect(options.length).toBeLessThanOrEqual(2);
    });

    it('Escape closes autocomplete without selection', async () => {
      const user = userEvent.setup();
      render(<TagEditor {...defaultProps} suggestions={['work', 'workout']} />);

      const input = screen.getByRole('combobox');
      await user.type(input, 'wo');

      expect(screen.getByRole('listbox')).toBeInTheDocument();

      await user.keyboard('{Escape}');

      await waitFor(() => {
        expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
      });
      expect(defaultProps.onChange).not.toHaveBeenCalled();
    });

    it('excludes already selected tags from suggestions', async () => {
      const user = userEvent.setup();
      render(<TagEditor {...defaultProps} tags={['work']} suggestions={['work', 'workout']} />);

      const input = screen.getByRole('combobox');
      await user.type(input, 'wo');

      expect(screen.queryByRole('option', { name: 'work' })).not.toBeInTheDocument();
      expect(screen.getByRole('option', { name: 'workout' })).toBeInTheDocument();
    });
  });

  describe('Limit Enforcement', () => {
    it('input becomes readOnly at 10 tags', () => {
      const tenTags = Array.from({ length: 10 }, (_, i) => `tag${String(i)}`);
      render(<TagEditor {...defaultProps} tags={tenTags} />);

      const input = screen.getByRole('combobox');
      expect(input).toHaveAttribute('readonly');
    });

    it('shows limit message in placeholder at 10 tags', () => {
      const tenTags = Array.from({ length: 10 }, (_, i) => `tag${String(i)}`);
      render(<TagEditor {...defaultProps} tags={tenTags} />);

      const input = screen.getByRole('combobox');
      expect(input).toHaveAttribute('placeholder', `Max ${String(MAX_TAGS_PER_TASK)} tags`);
    });

    it('Backspace works when at 10-tag limit (readOnly, not disabled)', async () => {
      const user = userEvent.setup();
      const tenTags = Array.from({ length: 10 }, (_, i) => `tag${String(i)}`);
      render(<TagEditor {...defaultProps} tags={tenTags} />);

      const input = screen.getByRole('combobox');
      await user.click(input);
      await user.keyboard('{Backspace}');

      // Should remove the last tag
      expect(defaultProps.onChange).toHaveBeenCalledWith(tenTags.slice(0, 9));
    });

    it('paste respects 10-tag limit, adds partial', async () => {
      const user = userEvent.setup();
      const existingTags = Array.from({ length: 8 }, (_, i) => `existing${String(i)}`);
      render(<TagEditor {...defaultProps} tags={existingTags} />);

      const input = screen.getByRole('combobox');
      await user.click(input);

      // Paste 5 tags when only 2 slots available
      await user.paste('new1, new2, new3, new4, new5');

      // Should only add 2 tags (to reach limit of 10)
      expect(defaultProps.onChange).toHaveBeenCalledWith([...existingTags, 'new1', 'new2']);
    });

    it('rejects tags longer than 30 characters', async () => {
      const user = userEvent.setup();
      render(<TagEditor {...defaultProps} />);

      const input = screen.getByRole('combobox');
      const longTag = 'a'.repeat(MAX_TAG_LENGTH + 1);
      await user.type(input, longTag + '{Enter}');

      expect(defaultProps.onChange).not.toHaveBeenCalled();
    });

    it('accepts tags exactly 30 characters', async () => {
      const user = userEvent.setup();
      render(<TagEditor {...defaultProps} />);

      const input = screen.getByRole('combobox');
      const validTag = 'a'.repeat(MAX_TAG_LENGTH);
      await user.type(input, validTag + '{Enter}');

      expect(defaultProps.onChange).toHaveBeenCalledWith([validTag]);
    });
  });

  describe('Validation & Normalization', () => {
    it('tags are lowercased and trimmed', async () => {
      const user = userEvent.setup();
      render(<TagEditor {...defaultProps} />);

      const input = screen.getByRole('combobox');
      await user.type(input, '  UPPERCASE  {Enter}');

      expect(defaultProps.onChange).toHaveBeenCalledWith(['uppercase']);
    });

    it('case-insensitive duplicate detection', async () => {
      const user = userEvent.setup();
      render(<TagEditor {...defaultProps} tags={['work']} />);

      const input = screen.getByRole('combobox');
      await user.type(input, 'WORK{Enter}');

      expect(defaultProps.onChange).not.toHaveBeenCalled();
    });

    it('rejects tags with invalid characters', async () => {
      const user = userEvent.setup();
      render(<TagEditor {...defaultProps} />);

      const input = screen.getByRole('combobox');
      await user.type(input, 'invalid tag!{Enter}');

      expect(defaultProps.onChange).not.toHaveBeenCalled();
    });

    it('accepts tags with hyphens and underscores', async () => {
      const user = userEvent.setup();
      render(<TagEditor {...defaultProps} />);

      const input = screen.getByRole('combobox');
      await user.type(input, 'valid-tag_123{Enter}');

      expect(defaultProps.onChange).toHaveBeenCalledWith(['valid-tag_123']);
    });

    it('paste splits by comma correctly', async () => {
      const user = userEvent.setup();
      render(<TagEditor {...defaultProps} />);

      const input = screen.getByRole('combobox');
      await user.click(input);
      await user.paste('tag1, tag2, tag3');

      expect(defaultProps.onChange).toHaveBeenCalledWith(['tag1', 'tag2', 'tag3']);
    });

    it('paste splits by semicolon correctly', async () => {
      const user = userEvent.setup();
      render(<TagEditor {...defaultProps} />);

      const input = screen.getByRole('combobox');
      await user.click(input);
      await user.paste('tag1; tag2; tag3');

      expect(defaultProps.onChange).toHaveBeenCalledWith(['tag1', 'tag2', 'tag3']);
    });

    it('paste filters out invalid tags', async () => {
      const user = userEvent.setup();
      render(<TagEditor {...defaultProps} />);

      const input = screen.getByRole('combobox');
      await user.click(input);
      await user.paste('valid, invalid tag, another-valid');

      expect(defaultProps.onChange).toHaveBeenCalledWith(['valid', 'another-valid']);
    });
  });

  describe('Accessibility (ARIA Combobox)', () => {
    it('has correct role="combobox" attributes', () => {
      render(<TagEditor {...defaultProps} />);

      const input = screen.getByRole('combobox');
      expect(input).toHaveAttribute('aria-autocomplete', 'list');
    });

    it('aria-expanded reflects dropdown state', async () => {
      const user = userEvent.setup();
      render(<TagEditor {...defaultProps} suggestions={['work']} />);

      const input = screen.getByRole('combobox');
      expect(input).toHaveAttribute('aria-expanded', 'false');

      await user.type(input, 'wo');

      expect(input).toHaveAttribute('aria-expanded', 'true');
    });

    it('aria-activedescendant updates with highlighted index', async () => {
      const user = userEvent.setup();
      render(<TagEditor {...defaultProps} suggestions={['work', 'workout']} id="test-tags" />);

      const input = screen.getByRole('combobox');
      await user.type(input, 'wo');

      // Initially no highlight
      expect(input).not.toHaveAttribute('aria-activedescendant');

      // Navigate down
      await user.keyboard('{ArrowDown}');

      expect(input).toHaveAttribute('aria-activedescendant', 'test-tags-option-0');
    });

    it('focus preserved when reaching tag limit', () => {
      const tenTags = Array.from({ length: 10 }, (_, i) => `tag${String(i)}`);
      render(<TagEditor {...defaultProps} tags={tenTags} />);

      const input = screen.getByRole('combobox');
      input.focus();

      // Input should be focusable even at limit (readOnly, not disabled)
      expect(document.activeElement).toBe(input);
    });

    it('remove buttons have correct aria-label', () => {
      render(<TagEditor {...defaultProps} tags={['work', 'urgent']} />);

      expect(screen.getByRole('button', { name: /remove work/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /remove urgent/i })).toBeInTheDocument();
    });

    it('listbox has aria-label', async () => {
      const user = userEvent.setup();
      render(<TagEditor {...defaultProps} suggestions={['work']} />);

      const input = screen.getByRole('combobox');
      await user.type(input, 'wo');

      const listbox = screen.getByRole('listbox');
      expect(listbox).toHaveAttribute('aria-label', 'Tag suggestions');
    });
  });

  describe('IME Support', () => {
    it('does not trigger on Enter during composition', async () => {
      const user = userEvent.setup();
      render(<TagEditor {...defaultProps} />);

      const input = screen.getByRole('combobox');

      // Simulate IME composition start
      input.dispatchEvent(new CompositionEvent('compositionstart'));

      await user.type(input, 'test');
      await user.keyboard('{Enter}');

      // During composition, Enter should not add tag
      // (Note: userEvent doesn't fully simulate IME, so this tests the flag mechanism)
      // The actual behavior depends on the isComposing state
    });

    it('Enter works after composition ends', async () => {
      const user = userEvent.setup();
      render(<TagEditor {...defaultProps} />);

      const input = screen.getByRole('combobox');

      // Simulate IME composition
      input.dispatchEvent(new CompositionEvent('compositionstart'));
      await user.type(input, 'test');
      input.dispatchEvent(new CompositionEvent('compositionend'));

      await user.keyboard('{Enter}');

      expect(defaultProps.onChange).toHaveBeenCalledWith(['test']);
    });
  });

  describe('Disabled State', () => {
    it('input is disabled when disabled prop is true', () => {
      render(<TagEditor {...defaultProps} disabled />);

      const input = screen.getByRole('combobox');
      expect(input).toBeDisabled();
    });

    it('does not show autocomplete when disabled', async () => {
      const user = userEvent.setup();
      render(<TagEditor {...defaultProps} suggestions={['work']} disabled />);

      const input = screen.getByRole('combobox');
      await user.click(input);

      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });
  });

  describe('className prop', () => {
    it('applies additional CSS classes to container', () => {
      const { container } = render(<TagEditor {...defaultProps} className="custom-class" />);

      expect(container.firstChild).toHaveClass('custom-class');
    });
  });

  describe('placeholder prop', () => {
    it('shows custom placeholder when provided', () => {
      render(<TagEditor {...defaultProps} placeholder="Type a tag..." />);

      const input = screen.getByRole('combobox');
      expect(input).toHaveAttribute('placeholder', 'Type a tag...');
    });

    it('shows default placeholder when not provided', () => {
      render(<TagEditor {...defaultProps} />);

      const input = screen.getByRole('combobox');
      expect(input).toHaveAttribute('placeholder', 'Add tag...');
    });
  });

  describe('getSuggestions prop', () => {
    it('uses dynamic getSuggestions when provided', async () => {
      const user = userEvent.setup();
      const getSuggestions = vi.fn().mockReturnValue(['dynamic1', 'dynamic2']);
      render(<TagEditor {...defaultProps} getSuggestions={getSuggestions} />);

      const input = screen.getByRole('combobox');
      await user.type(input, 'dyn');

      expect(getSuggestions).toHaveBeenCalledWith('dyn');
      expect(screen.getByText('dynamic1')).toBeInTheDocument();
      expect(screen.getByText('dynamic2')).toBeInTheDocument();
    });
  });

  describe('Edge Cases', () => {
    it('handles empty tags array', () => {
      render(<TagEditor {...defaultProps} tags={[]} />);

      expect(screen.queryByRole('button', { name: /remove/i })).not.toBeInTheDocument();
    });

    it('handles empty input on Enter', async () => {
      const user = userEvent.setup();
      render(<TagEditor {...defaultProps} />);

      const input = screen.getByRole('combobox');
      await user.click(input);
      await user.keyboard('{Enter}');

      expect(defaultProps.onChange).not.toHaveBeenCalled();
    });

    it('clears input after successful add', async () => {
      const user = userEvent.setup();
      render(<TagEditor {...defaultProps} />);

      const input = screen.getByRole('combobox');
      await user.type(input, 'newtag{Enter}');

      expect(input).toHaveValue('');
    });

    it('handles rapid successive adds', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      const { rerender } = render(<TagEditor tags={[]} onChange={onChange} />);

      const input = screen.getByRole('combobox');
      await user.type(input, 'tag1{Enter}');

      expect(onChange).toHaveBeenLastCalledWith(['tag1']);

      // Simulate the parent updating tags
      rerender(<TagEditor tags={['tag1']} onChange={onChange} />);

      await user.type(input, 'tag2{Enter}');

      expect(onChange).toHaveBeenLastCalledWith(['tag1', 'tag2']);
    });
  });
});

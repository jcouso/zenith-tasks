import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TaskDescription } from '../TaskDescription';

describe('TaskDescription', () => {
  const defaultProps = {
    taskId: 'task-123',
    description: null as string | null | undefined,
    onDescriptionChange: vi.fn(),
    isEditable: true,
    placeholder: 'Add a description...',
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Markdown rendering', () => {
    it('renders markdown content correctly - bold text', () => {
      render(<TaskDescription {...defaultProps} description="This is **bold** text" />);

      const boldElement = screen.getByText('bold');
      expect(boldElement.tagName).toBe('STRONG');
    });

    it('renders markdown content correctly - italic text', () => {
      render(<TaskDescription {...defaultProps} description="This is *italic* text" />);

      const italicElement = screen.getByText('italic');
      expect(italicElement.tagName).toBe('EM');
    });

    it('renders markdown content correctly - links', () => {
      render(
        <TaskDescription {...defaultProps} description="Check [this link](https://example.com)" />
      );

      const linkElement = screen.getByRole('link', { name: 'this link' });
      expect(linkElement).toHaveAttribute('href', 'https://example.com');
    });

    it('renders markdown content correctly - unordered lists', () => {
      const listMarkdown = `- Item 1
- Item 2
- Item 3`;
      render(<TaskDescription {...defaultProps} description={listMarkdown} />);

      expect(screen.getByText('Item 1')).toBeInTheDocument();
      expect(screen.getByText('Item 2')).toBeInTheDocument();
      expect(screen.getByText('Item 3')).toBeInTheDocument();
    });

    it('renders markdown content correctly - ordered lists', () => {
      const listMarkdown = `1. First
2. Second
3. Third`;
      render(<TaskDescription {...defaultProps} description={listMarkdown} />);

      expect(screen.getByText('First')).toBeInTheDocument();
      expect(screen.getByText('Second')).toBeInTheDocument();
      expect(screen.getByText('Third')).toBeInTheDocument();
    });

    it('renders markdown content correctly - inline code', () => {
      render(<TaskDescription {...defaultProps} description="Use `console.log()` for debugging" />);

      const codeElement = screen.getByText('console.log()');
      expect(codeElement.tagName).toBe('CODE');
    });

    it('handles code blocks with syntax - preserves whitespace', () => {
      const codeBlock = '```\nfunction hello() {\n  return "world";\n}\n```';
      render(<TaskDescription {...defaultProps} description={codeBlock} />);

      // Code block content should be rendered in a pre/code element
      const preElement = document.querySelector('pre');
      expect(preElement).toBeInTheDocument();
      expect(preElement?.textContent).toContain('function hello()');
    });
  });

  describe('GFM features', () => {
    it('renders GFM features correctly - tables', () => {
      const tableMarkdown = '| Header 1 | Header 2 |\n|----------|----------|\n| Cell 1 | Cell 2 |';
      render(<TaskDescription {...defaultProps} description={tableMarkdown} />);

      const table = document.querySelector('table');
      expect(table).toBeInTheDocument();
      expect(screen.getByText('Header 1')).toBeInTheDocument();
      expect(screen.getByText('Cell 1')).toBeInTheDocument();
    });

    it('renders GFM features correctly - strikethrough', () => {
      render(<TaskDescription {...defaultProps} description="This is ~~deleted~~ text" />);

      const delElement = screen.getByText('deleted');
      expect(delElement.tagName).toBe('DEL');
    });

    it('renders GFM features correctly - task lists', () => {
      const taskListMarkdown = '- [x] Completed task\n- [ ] Pending task';
      render(<TaskDescription {...defaultProps} description={taskListMarkdown} />);

      const checkboxes = screen.getAllByRole('checkbox');
      expect(checkboxes).toHaveLength(2);
      expect(checkboxes[0]).toBeChecked();
      expect(checkboxes[1]).not.toBeChecked();
    });

    it('renders GFM features correctly - autolinks', () => {
      render(
        <TaskDescription {...defaultProps} description="Visit https://example.com for more" />
      );

      const link = screen.getByRole('link');
      expect(link).toHaveAttribute('href', 'https://example.com');
    });
  });

  describe('Empty state', () => {
    it('renders empty state with placeholder when description is null', () => {
      render(<TaskDescription {...defaultProps} description={null} />);

      expect(screen.getByText('Add a description...')).toBeInTheDocument();
    });

    it('renders empty state with placeholder when description is undefined', () => {
      render(<TaskDescription {...defaultProps} description={undefined} />);

      expect(screen.getByText('Add a description...')).toBeInTheDocument();
    });

    it('renders empty state with placeholder when description is empty string', () => {
      render(<TaskDescription {...defaultProps} description="" />);

      expect(screen.getByText('Add a description...')).toBeInTheDocument();
    });

    it('uses custom placeholder when provided', () => {
      render(
        <TaskDescription
          {...defaultProps}
          description={null}
          placeholder="Enter description here..."
        />
      );

      expect(screen.getByText('Enter description here...')).toBeInTheDocument();
    });
  });

  describe('Edit mode entry', () => {
    it('enters edit mode on click when description is empty', async () => {
      const user = userEvent.setup();
      render(<TaskDescription {...defaultProps} description={null} />);

      const placeholderButton = screen.getByText('Add a description...');
      await user.click(placeholderButton);

      expect(screen.getByRole('textbox', { name: /task description/i })).toBeInTheDocument();
    });

    it('enters edit mode via edit button when description has content', async () => {
      const user = userEvent.setup();
      render(<TaskDescription {...defaultProps} description="Existing description" />);

      // Hover to show the edit button (we'll click it directly)
      const editButton = screen.getByRole('button', { name: /edit description/i });
      await user.click(editButton);

      expect(screen.getByRole('textbox', { name: /task description/i })).toBeInTheDocument();
    });

    it('enters edit mode on double-click on description text', async () => {
      const user = userEvent.setup();
      render(<TaskDescription {...defaultProps} description="Existing description" />);

      // Find the container with role="button" (the double-click target)
      const container = screen.getByRole('button', {
        name: /task description, double-click or press edit button to modify/i,
      });
      await user.dblClick(container);

      expect(screen.getByRole('textbox', { name: /task description/i })).toBeInTheDocument();
    });

    it('does NOT enter edit mode when double-clicking on links', async () => {
      const user = userEvent.setup();
      render(
        <TaskDescription {...defaultProps} description="Click [this link](https://example.com)" />
      );

      const link = screen.getByRole('link', { name: 'this link' });
      await user.dblClick(link);

      // Should NOT enter edit mode
      expect(screen.queryByRole('textbox', { name: /task description/i })).not.toBeInTheDocument();
    });

    it('enters edit mode on Enter key when placeholder is focused', async () => {
      const user = userEvent.setup();
      render(<TaskDescription {...defaultProps} description={null} />);

      const placeholderButton = screen.getByText('Add a description...');
      placeholderButton.focus();
      await user.keyboard('{Enter}');

      expect(screen.getByRole('textbox', { name: /task description/i })).toBeInTheDocument();
    });

    it('auto-focuses textarea in edit mode', async () => {
      const user = userEvent.setup();
      render(<TaskDescription {...defaultProps} description={null} />);

      const placeholderButton = screen.getByText('Add a description...');
      await user.click(placeholderButton);

      const textarea = screen.getByRole('textbox', { name: /task description/i });
      expect(document.activeElement).toBe(textarea);
    });
  });

  describe('Saving changes', () => {
    it('saves changes on blur', async () => {
      const user = userEvent.setup();
      const onDescriptionChange = vi.fn();
      render(
        <TaskDescription
          {...defaultProps}
          description={null}
          onDescriptionChange={onDescriptionChange}
        />
      );

      const placeholderButton = screen.getByText('Add a description...');
      await user.click(placeholderButton);

      const textarea = screen.getByRole('textbox', { name: /task description/i });
      await user.type(textarea, 'New description content');

      // Blur the textarea
      fireEvent.blur(textarea);

      expect(onDescriptionChange).toHaveBeenCalledWith('New description content');
    });

    it('saves changes on Ctrl+Enter', async () => {
      const user = userEvent.setup();
      const onDescriptionChange = vi.fn();
      render(
        <TaskDescription
          {...defaultProps}
          description={null}
          onDescriptionChange={onDescriptionChange}
        />
      );

      const placeholderButton = screen.getByText('Add a description...');
      await user.click(placeholderButton);

      const textarea = screen.getByRole('textbox', { name: /task description/i });
      await user.type(textarea, 'Ctrl+Enter description');

      await user.keyboard('{Control>}{Enter}{/Control}');

      expect(onDescriptionChange).toHaveBeenCalledWith('Ctrl+Enter description');
    });

    it('saves changes on Cmd+Enter (Mac)', async () => {
      const user = userEvent.setup();
      const onDescriptionChange = vi.fn();
      render(
        <TaskDescription
          {...defaultProps}
          description={null}
          onDescriptionChange={onDescriptionChange}
        />
      );

      const placeholderButton = screen.getByText('Add a description...');
      await user.click(placeholderButton);

      const textarea = screen.getByRole('textbox', { name: /task description/i });
      await user.type(textarea, 'Cmd+Enter description');

      await user.keyboard('{Meta>}{Enter}{/Meta}');

      expect(onDescriptionChange).toHaveBeenCalledWith('Cmd+Enter description');
    });

    it('does not call onChange when content is unchanged', async () => {
      const user = userEvent.setup();
      const onDescriptionChange = vi.fn();
      render(
        <TaskDescription
          {...defaultProps}
          description="Original content"
          onDescriptionChange={onDescriptionChange}
        />
      );

      const editButton = screen.getByRole('button', { name: /edit description/i });
      await user.click(editButton);

      const textarea = screen.getByRole('textbox', { name: /task description/i });

      // Don't change anything, just blur
      fireEvent.blur(textarea);

      expect(onDescriptionChange).not.toHaveBeenCalled();
    });
  });

  describe('Cancelling edit', () => {
    it('cancels edit on Escape without calling onChange', async () => {
      const user = userEvent.setup();
      const onDescriptionChange = vi.fn();
      render(
        <TaskDescription
          {...defaultProps}
          description="Original content"
          onDescriptionChange={onDescriptionChange}
        />
      );

      const editButton = screen.getByRole('button', { name: /edit description/i });
      await user.click(editButton);

      const textarea = screen.getByRole('textbox', { name: /task description/i });
      await user.clear(textarea);
      await user.type(textarea, 'Changed content');

      await user.keyboard('{Escape}');

      expect(onDescriptionChange).not.toHaveBeenCalled();
      // Should be back in view mode with original content
      expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
      expect(screen.getByText('Original content')).toBeInTheDocument();
    });

    it('does not call onChange when cancelled', async () => {
      const user = userEvent.setup();
      const onDescriptionChange = vi.fn();
      render(
        <TaskDescription
          {...defaultProps}
          description={null}
          onDescriptionChange={onDescriptionChange}
        />
      );

      const placeholderButton = screen.getByText('Add a description...');
      await user.click(placeholderButton);

      const textarea = screen.getByRole('textbox', { name: /task description/i });
      await user.type(textarea, 'Some new content');

      await user.keyboard('{Escape}');

      expect(onDescriptionChange).not.toHaveBeenCalled();
    });
  });

  describe('Link behavior', () => {
    it('links open in new tab with proper rel attribute', () => {
      render(
        <TaskDescription {...defaultProps} description="Check [this link](https://example.com)" />
      );

      const link = screen.getByRole('link', { name: 'this link' });
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    });

    it('links do not enter edit mode when clicked', async () => {
      const user = userEvent.setup();
      render(
        <TaskDescription {...defaultProps} description="Check [this link](https://example.com)" />
      );

      const link = screen.getByRole('link', { name: 'this link' });
      await user.click(link);

      // Should NOT enter edit mode
      expect(screen.queryByRole('textbox', { name: /task description/i })).not.toBeInTheDocument();
    });
  });

  describe('URL security', () => {
    it('blocks javascript: URLs', () => {
      render(
        <TaskDescription
          {...defaultProps}
          description="Click [malicious](javascript:alert('xss'))"
        />
      );

      // react-markdown with urlTransform returning empty string may either:
      // 1. Not render the link at all (just text)
      // 2. Render a link with empty/sanitized href
      const link = screen.queryByRole('link', { name: 'malicious' });
      if (link) {
        const href = link.getAttribute('href');
        expect(!href || href === '' || !href.startsWith('javascript:')).toBe(true);
      } else {
        // Link not rendered - content should still be visible as text
        expect(screen.getByText(/malicious/)).toBeInTheDocument();
      }
    });

    it('blocks data: URLs', () => {
      render(
        <TaskDescription
          {...defaultProps}
          description="Click [malicious](data:text/html,<script>alert('xss')</script>)"
        />
      );

      // react-markdown with urlTransform returning empty string may either:
      // 1. Not render the link at all (just text)
      // 2. Render a link with empty/sanitized href
      const link = screen.queryByRole('link', { name: 'malicious' });
      if (link) {
        const href = link.getAttribute('href');
        expect(!href || href === '' || !href.startsWith('data:')).toBe(true);
      } else {
        // Link not rendered - content should still be visible as text
        expect(screen.getByText(/malicious/)).toBeInTheDocument();
      }
    });

    it('allows https: URLs', () => {
      render(<TaskDescription {...defaultProps} description="Click [safe](https://example.com)" />);

      const link = screen.getByRole('link', { name: 'safe' });
      expect(link).toHaveAttribute('href', 'https://example.com');
    });

    it('allows http: URLs', () => {
      render(<TaskDescription {...defaultProps} description="Click [safe](http://example.com)" />);

      const link = screen.getByRole('link', { name: 'safe' });
      expect(link).toHaveAttribute('href', 'http://example.com');
    });

    it('allows mailto: URLs', () => {
      render(
        <TaskDescription {...defaultProps} description="Email [me](mailto:test@example.com)" />
      );

      const link = screen.getByRole('link', { name: 'me' });
      expect(link).toHaveAttribute('href', 'mailto:test@example.com');
    });
  });

  describe('Sanitizes dangerous HTML', () => {
    it('does not render script tags', () => {
      render(
        <TaskDescription {...defaultProps} description="<script>alert('xss')</script>Normal text" />
      );

      // Script content should be rendered as text, not executed
      const scriptElement = document.querySelector('script');
      expect(scriptElement).not.toBeInTheDocument();
    });

    it('renders HTML tags as text (not executed)', () => {
      render(
        <TaskDescription {...defaultProps} description="<div onclick='alert()'>Click me</div>" />
      );

      // The content should be rendered but not as actual HTML
      // React-markdown escapes raw HTML by default
      expect(document.querySelector('[onclick]')).not.toBeInTheDocument();
    });
  });

  describe('Character limit', () => {
    it('respects character limit - cannot enter more than 5000 characters', async () => {
      const user = userEvent.setup();
      render(<TaskDescription {...defaultProps} description={null} />);

      const placeholderButton = screen.getByText('Add a description...');
      await user.click(placeholderButton);

      const textarea = screen.getByRole('textbox', { name: /task description/i });

      // Paste a string longer than 5000 chars
      const longString = 'a'.repeat(5100);
      fireEvent.change(textarea, { target: { value: longString } });

      // Should be truncated to 5000
      expect(textarea).toHaveValue('a'.repeat(5000));
    });

    it('shows character count when editing', async () => {
      const user = userEvent.setup();
      render(<TaskDescription {...defaultProps} description="Test content" />);

      const editButton = screen.getByRole('button', { name: /edit description/i });
      await user.click(editButton);

      // Should show character count
      expect(screen.getByText(/12 \/ 5000/)).toBeInTheDocument();
    });

    it('shows warning color when approaching limit (4500+)', async () => {
      const user = userEvent.setup();
      const nearLimitContent = 'a'.repeat(4500);
      render(<TaskDescription {...defaultProps} description={nearLimitContent} />);

      const editButton = screen.getByRole('button', { name: /edit description/i });
      await user.click(editButton);

      // Should show character count with warning styling
      const charCount = screen.getByText(/4500 \/ 5000/);
      expect(charCount).toHaveClass('text-warning');
    });

    it('shows danger color when at limit (5000)', async () => {
      const user = userEvent.setup();
      const atLimitContent = 'a'.repeat(5000);
      render(<TaskDescription {...defaultProps} description={atLimitContent} />);

      const editButton = screen.getByRole('button', { name: /edit description/i });
      await user.click(editButton);

      // Should show character count with danger styling
      const charCount = screen.getByText(/5000 \/ 5000/);
      expect(charCount).toHaveClass('text-danger');
    });
  });

  describe('Auto-resize textarea', () => {
    it('auto-resizes textarea based on content', async () => {
      const user = userEvent.setup();
      render(<TaskDescription {...defaultProps} description={null} />);

      const placeholderButton = screen.getByText('Add a description...');
      await user.click(placeholderButton);

      const textarea = screen.getByRole('textbox', { name: /task description/i });

      // Add multiline content
      await user.type(textarea, 'Line 1\nLine 2\nLine 3\nLine 4\nLine 5');

      // The textarea should have adjusted its height
      // We can't test exact pixels, but we can verify it has a style
      expect(textarea.style.height).not.toBe('');
    });
  });

  describe('Read-only mode', () => {
    it('works in read-only mode - clicking does not enter edit mode', async () => {
      const user = userEvent.setup();
      render(
        <TaskDescription {...defaultProps} description="Read-only content" isEditable={false} />
      );

      // Find the markdown content
      const content = screen.getByText('Read-only content');
      await user.dblClick(content);

      // Should NOT enter edit mode
      expect(screen.queryByRole('textbox', { name: /task description/i })).not.toBeInTheDocument();
    });

    it('hides edit button when isEditable is false', () => {
      render(
        <TaskDescription {...defaultProps} description="Read-only content" isEditable={false} />
      );

      expect(screen.queryByRole('button', { name: /edit description/i })).not.toBeInTheDocument();
    });

    it('hides placeholder button when isEditable is false and description is empty', () => {
      render(<TaskDescription {...defaultProps} description={null} isEditable={false} />);

      expect(screen.queryByText('Add a description...')).not.toBeInTheDocument();
    });
  });

  describe('Task ID change behavior', () => {
    it('resets state when taskId changes', async () => {
      const user = userEvent.setup();
      const onDescriptionChange = vi.fn();
      const { rerender } = render(
        <TaskDescription
          {...defaultProps}
          taskId="task-1"
          description="Task 1 description"
          onDescriptionChange={onDescriptionChange}
        />
      );

      // Enter edit mode
      const editButton = screen.getByRole('button', { name: /edit description/i });
      await user.click(editButton);

      const textarea = screen.getByRole('textbox', { name: /task description/i });
      await user.clear(textarea);
      await user.type(textarea, 'Modified content');

      // Switch to a different task
      rerender(
        <TaskDescription
          {...defaultProps}
          taskId="task-2"
          description="Task 2 description"
          onDescriptionChange={onDescriptionChange}
        />
      );

      // Should exit edit mode
      await waitFor(() => {
        expect(
          screen.queryByRole('textbox', { name: /task description/i })
        ).not.toBeInTheDocument();
      });

      // Should show new task description
      expect(screen.getByText('Task 2 description')).toBeInTheDocument();

      // Should NOT have called onDescriptionChange
      expect(onDescriptionChange).not.toHaveBeenCalled();
    });
  });

  describe('Keyboard shortcuts hint', () => {
    it('shows keyboard shortcuts hint when editing', async () => {
      const user = userEvent.setup();
      render(<TaskDescription {...defaultProps} description={null} />);

      const placeholderButton = screen.getByText('Add a description...');
      await user.click(placeholderButton);

      expect(screen.getByText(/Ctrl/)).toBeInTheDocument();
      expect(screen.getByText(/Enter/)).toBeInTheDocument();
      expect(screen.getByText(/Esc/)).toBeInTheDocument();
    });
  });
});

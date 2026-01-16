/**
 * Pre-built empty state variant content.
 *
 * Extracted for maintainability and future i18n support.
 *
 * ## Adding New Variants
 *
 * To add a new variant:
 * 1. Add a new entry to EMPTY_STATE_CONTENT with title, description, and iconName
 * 2. Add the corresponding icon to the iconMap in EmptyState.tsx
 * 3. The variant will automatically be available via the `variant` prop
 *
 * ## Icon Names
 *
 * Available icon names (mapped in EmptyState.tsx):
 * - 'inbox' → Inbox icon
 * - 'checkCircle' → CheckCircle icon
 * - 'search' → Search icon
 * - 'plus' → Plus icon
 * - 'alertCircle' → AlertCircle icon
 * - 'calendar' → Calendar icon
 * - 'cloud' → Cloud icon
 * - 'folder' → Folder icon
 * - 'tag' → Tag icon
 * - 'list' → List icon
 *
 * @example
 * // Using a pre-built variant
 * <EmptyState variant="inbox" />
 *
 * // Overriding variant defaults
 * <EmptyState variant="inbox" title="Custom Title" />
 *
 * // Using custom variant (requires title prop)
 * <EmptyState variant="custom" title="Custom State" description="Custom description" />
 */
export const EMPTY_STATE_CONTENT = {
  inbox: {
    title: 'Inbox is empty',
    description: 'Tasks you add without a specific date will appear here.',
    iconName: 'inbox' as const,
  },
  today: {
    title: 'All caught up!',
    description: "You've completed all your tasks for today.",
    iconName: 'checkCircle' as const,
  },
  upcoming: {
    title: 'Nothing upcoming',
    description: 'No tasks scheduled for the next 7 days.',
    iconName: 'calendar' as const,
  },
  someday: {
    title: 'Someday list is empty',
    description: 'Move tasks here for ideas you want to revisit later.',
    iconName: 'cloud' as const,
  },
  completed: {
    title: 'No completed tasks',
    description: 'Tasks you complete will appear here.',
    iconName: 'checkCircle' as const,
  },
  all: {
    title: 'No tasks yet',
    description: 'Create your first task to get started.',
    iconName: 'list' as const,
  },
  projects: {
    title: 'No projects',
    description: 'Tasks with a project assigned will be grouped here.',
    iconName: 'folder' as const,
  },
  tags: {
    title: 'No tags',
    description: 'Tasks with tags will be grouped here.',
    iconName: 'tag' as const,
  },
  search: {
    title: 'No results found',
    description: 'Try adjusting your search terms or filters.',
    iconName: 'search' as const,
  },
  tasks: {
    title: 'No tasks yet',
    description: 'Create your first task to get started.',
    iconName: 'plus' as const,
  },
  error: {
    title: 'Something went wrong',
    description: 'Please try again or contact support if the problem persists.',
    iconName: 'alertCircle' as const,
  },
} as const;

export type EmptyStateVariant = keyof typeof EMPTY_STATE_CONTENT | 'custom';

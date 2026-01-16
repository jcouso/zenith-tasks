// src/components/task/TagEditorContainer.tsx

import { memo } from 'react';
import { useTaskStore, selectAllUniqueTags } from '../../stores/taskStore';
import { TagEditor, type TagEditorProps } from './TagEditor';

export interface TagEditorContainerProps extends Omit<
  TagEditorProps,
  'suggestions' | 'getSuggestions'
> {
  /** Override suggestions instead of using store-derived tags */
  customSuggestions?: readonly string[];
}

/**
 * TagEditorContainer connects TagEditor to the Zustand store.
 *
 * Uses selectAllUniqueTags selector to provide autocomplete suggestions
 * from all existing tags across tasks.
 *
 * @example
 * ```tsx
 * <TagEditorContainer
 *   tags={task.tags}
 *   onChange={(newTags) => updateTask(task.id, { tags: newTags })}
 * />
 * ```
 */
export const TagEditorContainer = memo(function TagEditorContainer({
  customSuggestions,
  ...props
}: TagEditorContainerProps) {
  const allTags = useTaskStore(selectAllUniqueTags);
  const suggestions = customSuggestions ?? allTags;

  return <TagEditor {...props} suggestions={suggestions} />;
});

TagEditorContainer.displayName = 'TagEditorContainer';

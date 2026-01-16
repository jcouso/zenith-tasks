// src/lib/nlp/__tests__/extractors.test.ts
import { describe, it, expect } from 'vitest';
import { tokenize } from '../tokenizer';
import { extractTags, extractProject, extractPriority, parseTaskInput } from '../extractors';

describe('extractTags', () => {
  it('returns empty array when no tags', () => {
    const tokens = tokenize('Buy milk');
    const result = extractTags(tokens);
    expect(result.value).toEqual([]);
    expect(result.spans).toEqual([]);
  });

  it('extracts single tag without #', () => {
    const tokens = tokenize('Buy milk #groceries');
    const result = extractTags(tokens);
    expect(result.value).toEqual(['groceries']);
    expect(result.spans).toHaveLength(1);
    expect(result.spans[0]?.raw).toBe('#groceries');
  });

  it('extracts multiple tags preserving order', () => {
    const tokens = tokenize('Task #work #urgent #today');
    const result = extractTags(tokens);
    expect(result.value).toEqual(['work', 'urgent', 'today']);
  });

  it('deduplicates case-insensitively, keeping first occurrence', () => {
    const tokens = tokenize('Task #Work #work #WORK');
    const result = extractTags(tokens);
    expect(result.value).toEqual(['Work']); // First occurrence preserved
  });

  it('handles hyphens and underscores', () => {
    const tokens = tokenize('#my-tag #my_tag');
    const result = extractTags(tokens);
    expect(result.value).toEqual(['my-tag', 'my_tag']);
  });

  it('handles numbers in tags', () => {
    const tokens = tokenize('#tag123 #123tag');
    const result = extractTags(tokens);
    expect(result.value).toEqual(['tag123', '123tag']);
  });
});

describe('extractProject', () => {
  it('returns null when no project', () => {
    const tokens = tokenize('Buy milk');
    const result = extractProject(tokens);
    expect(result.value).toBeNull();
    expect(result.spans).toEqual([]);
  });

  it('extracts single project without @', () => {
    const tokens = tokenize('Fix bug @backend');
    const result = extractProject(tokens);
    expect(result.value).toBe('backend');
    expect(result.spans).toHaveLength(1);
    expect(result.spans[0]?.raw).toBe('@backend');
  });

  it('extracts only first project when multiple present', () => {
    const tokens = tokenize('Task @first @second');
    const result = extractProject(tokens);
    expect(result.value).toBe('first');
    expect(result.spans).toHaveLength(1);
  });

  it('preserves case', () => {
    const tokens = tokenize('Task @Backend');
    const result = extractProject(tokens);
    expect(result.value).toBe('Backend');
  });

  it('handles hyphenated projects', () => {
    const tokens = tokenize('Task @my-project');
    const result = extractProject(tokens);
    expect(result.value).toBe('my-project');
  });
});

describe('extractPriority', () => {
  it('returns null when no priority', () => {
    const tokens = tokenize('Buy milk');
    const result = extractPriority(tokens);
    expect(result.value).toBeNull();
    expect(result.spans).toEqual([]);
  });

  it('extracts p1-p4 priorities', () => {
    expect(extractPriority(tokenize('task p1')).value).toBe('p1');
    expect(extractPriority(tokenize('task p2')).value).toBe('p2');
    expect(extractPriority(tokenize('task p3')).value).toBe('p3');
    expect(extractPriority(tokenize('task p4')).value).toBe('p4');
  });

  it('handles uppercase priority markers', () => {
    expect(extractPriority(tokenize('task P1')).value).toBe('p1');
    expect(extractPriority(tokenize('task P2')).value).toBe('p2');
  });

  it('extracts standalone ! as p1', () => {
    const result = extractPriority(tokenize('task !'));
    expect(result.value).toBe('p1');
  });

  it('extracts standalone !! as p1', () => {
    const result = extractPriority(tokenize('task !!'));
    expect(result.value).toBe('p1');
  });

  it('extracts priority keywords correctly', () => {
    expect(extractPriority(tokenize('task urgent')).value).toBe('p1');
    expect(extractPriority(tokenize('task critical')).value).toBe('p1');
    expect(extractPriority(tokenize('task high')).value).toBe('p2');
    expect(extractPriority(tokenize('task important')).value).toBe('p2');
    expect(extractPriority(tokenize('task medium')).value).toBe('p3');
    expect(extractPriority(tokenize('task low')).value).toBe('p4');
  });

  describe('precedence resolution', () => {
    it('explicit pN wins over keywords', () => {
      // p3 should win because explicit markers have higher precedence
      expect(extractPriority(tokenize('urgent task p3')).value).toBe('p3');
      expect(extractPriority(tokenize('p3 urgent task')).value).toBe('p3');
    });

    it('explicit pN wins over bangs', () => {
      expect(extractPriority(tokenize('task p2 !')).value).toBe('p2');
      expect(extractPriority(tokenize('task ! p2')).value).toBe('p2');
    });

    it('bangs win over keywords', () => {
      expect(extractPriority(tokenize('task ! low')).value).toBe('p1');
      expect(extractPriority(tokenize('low task !!')).value).toBe('p1');
    });

    it('leftmost wins for same precedence category', () => {
      expect(extractPriority(tokenize('p1 p2')).value).toBe('p1');
      expect(extractPriority(tokenize('p2 p1')).value).toBe('p2');
      expect(extractPriority(tokenize('urgent low')).value).toBe('p1'); // both keywords, leftmost
      expect(extractPriority(tokenize('low urgent')).value).toBe('p4'); // low is leftmost
    });
  });

  describe('word boundary requirements', () => {
    it('does not extract from "up1load"', () => {
      expect(extractPriority(tokenize('up1load')).value).toBeNull();
    });

    it('does not extract from "insurgent"', () => {
      expect(extractPriority(tokenize('insurgent')).value).toBeNull();
    });

    it('does not extract from "highschool"', () => {
      expect(extractPriority(tokenize('highschool')).value).toBeNull();
    });

    it('does not extract from "lowball"', () => {
      expect(extractPriority(tokenize('lowball')).value).toBeNull();
    });
  });
});

describe('parseTaskInput', () => {
  describe('empty and basic input', () => {
    it('handles empty string', () => {
      const result = parseTaskInput('');
      expect(result.text).toBe('');
      expect(result.tags).toEqual([]);
      expect(result.project).toBeNull();
      expect(result.priority).toBeNull();
      expect(result.tokens).toEqual([]);
    });

    it('handles whitespace-only input', () => {
      const result = parseTaskInput('   ');
      expect(result.text).toBe('');
    });

    it('preserves plain text', () => {
      const result = parseTaskInput('Buy milk');
      expect(result.text).toBe('Buy milk');
      expect(result.tags).toEqual([]);
      expect(result.project).toBeNull();
      expect(result.priority).toBeNull();
    });
  });

  describe('extraction and text cleaning', () => {
    it('extracts tag and removes from text', () => {
      const result = parseTaskInput('Buy milk #groceries');
      expect(result.text).toBe('Buy milk');
      expect(result.tags).toEqual(['groceries']);
    });

    it('extracts project and removes from text', () => {
      const result = parseTaskInput('Fix bug @backend');
      expect(result.text).toBe('Fix bug');
      expect(result.project).toBe('backend');
    });

    it('extracts priority and removes from text', () => {
      const result = parseTaskInput('Important task p1');
      expect(result.text).toBe('Important task');
      expect(result.priority).toBe('p1');
    });

    it('extracts all entities from full example', () => {
      const result = parseTaskInput('Buy milk tomorrow p1 #groceries @shopping');
      expect(result.text).toBe('Buy milk tomorrow');
      expect(result.tags).toEqual(['groceries']);
      expect(result.project).toBe('shopping');
      expect(result.priority).toBe('p1');
    });
  });

  describe('whitespace normalization', () => {
    it('collapses multiple spaces', () => {
      const result = parseTaskInput('Buy   some   milk');
      expect(result.text).toBe('Buy some milk');
    });

    it('trims leading whitespace', () => {
      const result = parseTaskInput('  Buy milk');
      expect(result.text).toBe('Buy milk');
    });

    it('trims trailing whitespace', () => {
      const result = parseTaskInput('Buy milk  ');
      expect(result.text).toBe('Buy milk');
    });

    it('normalizes whitespace after extraction', () => {
      const result = parseTaskInput('#tag  Buy  milk  #another');
      expect(result.text).toBe('Buy milk');
    });
  });

  describe('order independence', () => {
    it('handles tag at start', () => {
      // Note: "Important" is a priority keyword, so it gets extracted
      const result = parseTaskInput('#work Some task');
      expect(result.text).toBe('Some task');
      expect(result.tags).toEqual(['work']);
    });

    it('handles priority at start', () => {
      // Note: "Important" is also a priority keyword, but p1 wins (higher precedence)
      const result = parseTaskInput('p1 Some task');
      expect(result.text).toBe('Some task');
      expect(result.priority).toBe('p1');
    });

    it('handles project at start', () => {
      // Note: "Important" is a priority keyword, so it gets extracted
      const result = parseTaskInput('@work Some task');
      expect(result.text).toBe('Some task');
      expect(result.project).toBe('work');
    });

    it('handles mixed order', () => {
      const result = parseTaskInput('@project task #tag p2 more text');
      expect(result.text).toBe('task more text');
      expect(result.tags).toEqual(['tag']);
      expect(result.project).toBe('project');
      expect(result.priority).toBe('p2');
    });
  });

  describe('tokens for UI highlighting', () => {
    it('includes tokens in result', () => {
      const result = parseTaskInput('Buy milk #groceries');
      expect(result.tokens).toHaveLength(2);
      expect(result.tokens.map((t) => t.type)).toEqual(['text', 'tag']);
    });

    it('includes all token types', () => {
      const result = parseTaskInput('Task #tag @project p1');
      const types = result.tokens.map((t) => t.type);
      expect(types).toContain('text');
      expect(types).toContain('tag');
      expect(types).toContain('project');
      expect(types).toContain('priority');
    });
  });

  describe('edge cases', () => {
    it('preserves unicode in text', () => {
      const result = parseTaskInput('日本語 task #tag');
      expect(result.text).toBe('日本語 task');
    });

    it('handles very long input', () => {
      const longText = 'a'.repeat(500) + ' #tag @project p1 ' + 'b'.repeat(500);
      const result = parseTaskInput(longText);
      expect(result.tags).toEqual(['tag']);
      expect(result.project).toBe('project');
      expect(result.priority).toBe('p1');
    });

    it('handles many tags', () => {
      const manyTags = 'task ' + Array.from({ length: 20 }, (_, i) => `#tag${String(i)}`).join(' ');
      const result = parseTaskInput(manyTags);
      expect(result.tags).toHaveLength(20);
    });
  });

  describe('false positive prevention', () => {
    it('does not extract tag from URL', () => {
      const result = parseTaskInput('See github.com/user#section');
      expect(result.tags).toEqual([]);
      expect(result.text).toBe('See github.com/user#section');
    });

    it('does not extract project from email', () => {
      const result = parseTaskInput('Email user@domain.com');
      expect(result.project).toBeNull();
      expect(result.text).toBe('Email user@domain.com');
    });

    it('does not extract priority from "Fix bug!"', () => {
      const result = parseTaskInput('Fix bug!');
      expect(result.priority).toBeNull();
      expect(result.text).toBe('Fix bug!');
    });

    it('extracts priority from "Fix bug !"', () => {
      const result = parseTaskInput('Fix bug !');
      expect(result.priority).toBe('p1');
      expect(result.text).toBe('Fix bug');
    });

    it('does not extract priority keyword from larger word', () => {
      const result = parseTaskInput('The insurgent escaped');
      expect(result.priority).toBeNull();
      expect(result.text).toBe('The insurgent escaped');
    });
  });
});

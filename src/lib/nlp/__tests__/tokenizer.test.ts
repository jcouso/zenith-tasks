// src/lib/nlp/__tests__/tokenizer.test.ts
import { describe, it, expect } from 'vitest';
import { tokenize } from '../tokenizer';

describe('tokenize', () => {
  describe('empty and basic input', () => {
    it('returns empty array for empty string', () => {
      expect(tokenize('')).toEqual([]);
    });

    it('returns empty array for null-ish input', () => {
      // @ts-expect-error - testing runtime behavior
      expect(tokenize(null)).toEqual([]);
      // @ts-expect-error - testing runtime behavior
      expect(tokenize(undefined)).toEqual([]);
    });

    it('returns single text token for plain text', () => {
      const tokens = tokenize('Buy milk');
      expect(tokens).toHaveLength(1);
      expect(tokens[0]).toEqual({
        type: 'text',
        value: 'Buy milk',
        span: { start: 0, end: 8, raw: 'Buy milk' },
      });
    });

    it('preserves whitespace in text tokens', () => {
      const tokens = tokenize('Buy   some   milk');
      expect(tokens).toHaveLength(1);
      expect(tokens[0]?.value).toBe('Buy   some   milk');
    });
  });

  describe('tag tokenization', () => {
    it('tokenizes text with single tag', () => {
      const tokens = tokenize('Buy milk #groceries');
      expect(tokens).toHaveLength(2);
      expect(tokens[0]).toEqual({
        type: 'text',
        value: 'Buy milk ',
        span: { start: 0, end: 9, raw: 'Buy milk ' },
      });
      expect(tokens[1]).toEqual({
        type: 'tag',
        value: 'groceries',
        span: { start: 9, end: 19, raw: '#groceries' },
      });
    });

    it('tokenizes text with multiple tags', () => {
      const tokens = tokenize('Buy milk #groceries #food');
      expect(tokens).toHaveLength(4);

      expect(tokens[0]?.type).toBe('text');
      expect(tokens[1]).toEqual({
        type: 'tag',
        value: 'groceries',
        span: { start: 9, end: 19, raw: '#groceries' },
      });
      expect(tokens[2]?.type).toBe('text');
      expect(tokens[3]).toEqual({
        type: 'tag',
        value: 'food',
        span: { start: 20, end: 25, raw: '#food' },
      });
    });

    it('handles tag at start of input', () => {
      const tokens = tokenize('#work task');
      expect(tokens).toHaveLength(2);
      expect(tokens[0]).toEqual({
        type: 'tag',
        value: 'work',
        span: { start: 0, end: 5, raw: '#work' },
      });
    });

    it('handles tags with hyphens and underscores', () => {
      const tokens = tokenize('#my-tag #my_tag');
      expect(tokens).toHaveLength(3);
      expect(tokens[0]?.value).toBe('my-tag');
      expect(tokens[2]?.value).toBe('my_tag');
    });

    it('handles tags with numbers', () => {
      const tokens = tokenize('#tag123');
      expect(tokens).toHaveLength(1);
      expect(tokens[0]?.value).toBe('tag123');
    });

    it('does not extract trailing hash', () => {
      const tokens = tokenize('Buy milk #');
      expect(tokens).toHaveLength(1);
      expect(tokens[0]?.type).toBe('text');
      expect(tokens[0]?.value).toBe('Buy milk #');
    });
  });

  describe('project tokenization', () => {
    it('tokenizes text with project', () => {
      const tokens = tokenize('Fix bug @backend');
      expect(tokens).toHaveLength(2);
      expect(tokens[1]).toEqual({
        type: 'project',
        value: 'backend',
        span: { start: 8, end: 16, raw: '@backend' },
      });
    });

    it('handles project at start of input', () => {
      const tokens = tokenize('@work task');
      expect(tokens).toHaveLength(2);
      expect(tokens[0]).toEqual({
        type: 'project',
        value: 'work',
        span: { start: 0, end: 5, raw: '@work' },
      });
    });

    it('handles hyphenated projects', () => {
      const tokens = tokenize('@my-project task');
      expect(tokens).toHaveLength(2);
      expect(tokens[0]?.value).toBe('my-project');
    });
  });

  describe('priority tokenization', () => {
    it('tokenizes p1-p4 priorities', () => {
      expect(tokenize('task p1')[1]).toMatchObject({ type: 'priority', value: 'p1' });
      expect(tokenize('task p2')[1]).toMatchObject({ type: 'priority', value: 'p2' });
      expect(tokenize('task p3')[1]).toMatchObject({ type: 'priority', value: 'p3' });
      expect(tokenize('task p4')[1]).toMatchObject({ type: 'priority', value: 'p4' });
    });

    it('handles uppercase priority', () => {
      const tokens = tokenize('task P1');
      expect(tokens[1]).toMatchObject({ type: 'priority', value: 'p1' });
    });

    it('tokenizes standalone ! as priority', () => {
      const tokens = tokenize('task !');
      expect(tokens).toHaveLength(2);
      expect(tokens[1]).toMatchObject({ type: 'priority', value: '!' });
    });

    it('tokenizes standalone !! as priority', () => {
      const tokens = tokenize('task !!');
      expect(tokens).toHaveLength(2);
      expect(tokens[1]).toMatchObject({ type: 'priority', value: '!!' });
    });

    it('tokenizes priority keywords', () => {
      expect(tokenize('task urgent')[1]).toMatchObject({ type: 'priority', value: 'urgent' });
      expect(tokenize('task critical')[1]).toMatchObject({ type: 'priority', value: 'critical' });
      expect(tokenize('task high')[1]).toMatchObject({ type: 'priority', value: 'high' });
      expect(tokenize('task important')[1]).toMatchObject({ type: 'priority', value: 'important' });
      expect(tokenize('task medium')[1]).toMatchObject({ type: 'priority', value: 'medium' });
      expect(tokenize('task low')[1]).toMatchObject({ type: 'priority', value: 'low' });
    });
  });

  describe('token positions (spans)', () => {
    it('preserves correct token positions', () => {
      const tokens = tokenize('Buy milk #groceries @home p1');
      expect(tokens).toHaveLength(6);

      // Text: "Buy milk "
      expect(tokens[0]?.span).toEqual({ start: 0, end: 9, raw: 'Buy milk ' });

      // Tag: "#groceries"
      expect(tokens[1]?.span).toEqual({ start: 9, end: 19, raw: '#groceries' });

      // Text: " "
      expect(tokens[2]?.span).toEqual({ start: 19, end: 20, raw: ' ' });

      // Project: "@home"
      expect(tokens[3]?.span).toEqual({ start: 20, end: 25, raw: '@home' });

      // Text: " "
      expect(tokens[4]?.span).toEqual({ start: 25, end: 26, raw: ' ' });

      // Priority: "p1"
      expect(tokens[5]?.span).toEqual({ start: 26, end: 28, raw: 'p1' });
    });

    it('handles positions with multi-byte characters', () => {
      const tokens = tokenize('日本語 #tag');
      expect(tokens).toHaveLength(2);
      // UTF-16: 日=1, 本=1, 語=1, space=1, total before #tag = 4
      expect(tokens[0]?.span).toEqual({ start: 0, end: 4, raw: '日本語 ' });
      expect(tokens[1]?.span).toEqual({ start: 4, end: 8, raw: '#tag' });
    });
  });

  describe('adjacent and complex patterns', () => {
    it('handles adjacent special patterns with space', () => {
      const tokens = tokenize('#tag @project');
      expect(tokens).toHaveLength(3);
      expect(tokens[0]).toMatchObject({ type: 'tag', value: 'tag' });
      expect(tokens[1]).toMatchObject({ type: 'text', value: ' ' });
      expect(tokens[2]).toMatchObject({ type: 'project', value: 'project' });
    });

    it('does not split "#tag@project" without space', () => {
      // Without preceding space for @, and @ is not a valid following char for tag,
      // the whole thing is treated as text
      const tokens = tokenize('#tag@project');
      // Since @ is not in the valid following characters for a tag, the whole string is text
      expect(tokens).toHaveLength(1);
      expect(tokens[0]).toMatchObject({ type: 'text', value: '#tag@project' });
    });

    it('handles punctuation after tag', () => {
      const tokens = tokenize('#tag,');
      expect(tokens).toHaveLength(2);
      expect(tokens[0]).toMatchObject({ type: 'tag', value: 'tag' });
      expect(tokens[0]?.span.raw).toBe('#tag');
      expect(tokens[1]).toMatchObject({ type: 'text', value: ',' });
    });

    it('does not extract tag in parentheses without preceding space', () => {
      // (#tag) - # is not preceded by whitespace (it's preceded by '(')
      // so it's not recognized as a tag per the boundary rules
      const tokens = tokenize('(#tag)');
      expect(tokens).toHaveLength(1);
      expect(tokens[0]).toMatchObject({ type: 'text', value: '(#tag)' });
    });

    it('extracts tag in parentheses with preceding space', () => {
      // ( #tag) - # IS preceded by whitespace
      const tokens = tokenize('( #tag)');
      expect(tokens).toHaveLength(3);
      expect(tokens[0]).toMatchObject({ type: 'text', value: '( ' });
      expect(tokens[1]).toMatchObject({ type: 'tag', value: 'tag' });
      expect(tokens[2]).toMatchObject({ type: 'text', value: ')' });
    });

    it('handles project in parentheses', () => {
      const tokens = tokenize('(@home)');
      // Note: @home needs preceding whitespace, but ( is not whitespace
      // So this won't be recognized as a project
      expect(tokens).toHaveLength(1);
      expect(tokens[0]?.type).toBe('text');
    });

    it('tokenizes complex input correctly', () => {
      const tokens = tokenize('Buy milk #groceries @home p1');
      expect(tokens).toHaveLength(6);

      const types = tokens.map((t) => t.type);
      expect(types).toEqual(['text', 'tag', 'text', 'project', 'text', 'priority']);

      const values = tokens.filter((t) => t.type !== 'text').map((t) => t.value);
      expect(values).toEqual(['groceries', 'home', 'p1']);
    });
  });

  describe('boundary and false positive prevention', () => {
    it('does not extract tag from URL fragment', () => {
      const tokens = tokenize('github.com/user#section');
      // Should be all text, no tag extracted
      const tagTokens = tokens.filter((t) => t.type === 'tag');
      expect(tagTokens).toHaveLength(0);
    });

    it('does not extract project from git URL', () => {
      const tokens = tokenize('git@github.com');
      const projectTokens = tokens.filter((t) => t.type === 'project');
      expect(projectTokens).toHaveLength(0);
    });

    it('does not extract project from email', () => {
      const tokens = tokenize('email@domain.com');
      const projectTokens = tokens.filter((t) => t.type === 'project');
      expect(projectTokens).toHaveLength(0);
    });

    it('extracts tag but not project from email-with-tag context', () => {
      const tokens = tokenize('send to user@test.com #email');
      const tagTokens = tokens.filter((t) => t.type === 'tag');
      const projectTokens = tokens.filter((t) => t.type === 'project');
      expect(tagTokens).toHaveLength(1);
      expect(tagTokens[0]?.value).toBe('email');
      expect(projectTokens).toHaveLength(0);
    });

    it('does not extract project when followed by dot', () => {
      const tokens = tokenize('@domain.com');
      const projectTokens = tokens.filter((t) => t.type === 'project');
      expect(projectTokens).toHaveLength(0);
    });

    it('does not extract priority from "Fix bug!" (! not standalone)', () => {
      const tokens = tokenize('Fix bug!');
      const priorityTokens = tokens.filter((t) => t.type === 'priority');
      expect(priorityTokens).toHaveLength(0);
    });

    it('extracts priority from "Fix bug !" (standalone !)', () => {
      const tokens = tokenize('Fix bug !');
      const priorityTokens = tokens.filter((t) => t.type === 'priority');
      expect(priorityTokens).toHaveLength(1);
      expect(priorityTokens[0]?.value).toBe('!');
    });

    it('does not extract priority from word containing pN', () => {
      const tokens = tokenize('up1load');
      const priorityTokens = tokens.filter((t) => t.type === 'priority');
      expect(priorityTokens).toHaveLength(0);
    });

    it('does not extract priority from keyword substring', () => {
      const tokens = tokenize('insurgent');
      const priorityTokens = tokens.filter((t) => t.type === 'priority');
      expect(priorityTokens).toHaveLength(0);
    });

    it('does not extract priority from "highschool"', () => {
      const tokens = tokenize('highschool');
      const priorityTokens = tokens.filter((t) => t.type === 'priority');
      expect(priorityTokens).toHaveLength(0);
    });

    it('does not extract tag without preceding space', () => {
      const tokens = tokenize('word#tag');
      const tagTokens = tokens.filter((t) => t.type === 'tag');
      expect(tagTokens).toHaveLength(0);
    });

    it('does not extract project without preceding space', () => {
      const tokens = tokenize('word@project');
      const projectTokens = tokens.filter((t) => t.type === 'project');
      expect(projectTokens).toHaveLength(0);
    });
  });

  describe('edge cases', () => {
    it('handles very long input', () => {
      const longText = 'a'.repeat(1000) + ' #tag @project p1';
      const tokens = tokenize(longText);
      const special = tokens.filter((t) => t.type !== 'text');
      expect(special).toHaveLength(3);
    });

    it('handles many tags', () => {
      const manyTags = Array.from({ length: 25 }, (_, i) => `#tag${String(i)}`).join(' ');
      const tokens = tokenize(manyTags);
      const tagTokens = tokens.filter((t) => t.type === 'tag');
      expect(tagTokens).toHaveLength(25);
    });

    it('handles input with only whitespace', () => {
      const tokens = tokenize('   ');
      expect(tokens).toHaveLength(1);
      expect(tokens[0]?.type).toBe('text');
    });

    it('preserves unicode in text', () => {
      const tokens = tokenize('Café ☕ #coffee');
      expect(tokens[0]?.value).toContain('Café');
      expect(tokens[0]?.value).toContain('☕');
    });
  });
});

// src/lib/nlp/tokenizer.ts
// Span-based tokenizer for natural language task input

import type { Token, Span } from './types';
import { URL_PATTERN } from './patterns';

/**
 * Safely get character at position (returns empty string if out of bounds)
 */
function charAt(input: string, pos: number): string {
  return pos >= 0 && pos < input.length ? input.charAt(pos) : '';
}

/**
 * Check if a character is whitespace
 */
function isWhitespace(char: string): boolean {
  return char !== '' && /\s/.test(char);
}

/**
 * Check if a character can follow a tag (end of string handled separately)
 */
function isValidTagFollowing(char: string): boolean {
  return char === '' || /[\s.,;:!?)\]]/.test(char);
}

/**
 * Check if a character can follow a project (excludes dot to avoid email matches)
 */
function isValidProjectFollowing(char: string): boolean {
  return char === '' || /[\s,;:!?)\]]/.test(char);
}

/**
 * Check if a character is valid in a tag/project name
 */
function isTagProjectChar(char: string): boolean {
  return char !== '' && /[a-zA-Z0-9_-]/.test(char);
}

/**
 * Check if a character is alphanumeric (for word boundaries)
 */
function isAlphanumeric(char: string): boolean {
  return char !== '' && /[a-zA-Z0-9]/.test(char);
}

/**
 * Check if position is inside a URL-like structure
 * This prevents matching tags in URLs like github.com/user#section
 */
function isInUrlContext(input: string, pos: number): boolean {
  // Look backwards for URL indicators
  const beforeSection = input.substring(Math.max(0, pos - 50), pos);
  // Check for :// or www. pattern before this position
  return URL_PATTERN.test(beforeSection);
}

/**
 * Check if an @ symbol is part of an email address
 * Returns true if there's a dot followed by letters after the @name
 */
function isEmailContext(input: string, pos: number): boolean {
  // Find the end of what would be the @project
  let end = pos + 1;
  while (end < input.length && isTagProjectChar(charAt(input, end))) {
    end++;
  }
  // Check if followed by a dot and more characters (email pattern)
  if (charAt(input, end) === '.') {
    const afterDot = charAt(input, end + 1);
    if (afterDot !== '' && /[a-zA-Z]/.test(afterDot)) {
      return true;
    }
  }
  return false;
}

/**
 * Priority keywords that need word boundary checking
 */
const PRIORITY_KEYWORDS = ['urgent', 'critical', 'high', 'important', 'medium', 'low'];

/**
 * Check if a word is a standalone priority keyword (not part of another word)
 */
function isPriorityKeywordMatch(input: string, pos: number, word: string): boolean {
  // Check preceding character for word boundary
  if (pos > 0) {
    const prevChar = charAt(input, pos - 1);
    if (isAlphanumeric(prevChar)) {
      return false;
    }
  }
  // Check following character for word boundary
  const endPos = pos + word.length;
  if (endPos < input.length) {
    const nextChar = charAt(input, endPos);
    if (isAlphanumeric(nextChar)) {
      return false;
    }
  }
  return true;
}

/**
 * Try to match a tag at the current position
 * Returns the token if matched, null otherwise
 */
function tryMatchTag(input: string, pos: number): Token | null {
  if (charAt(input, pos) !== '#') return null;

  // Check preceding character (must be start or whitespace)
  if (pos > 0 && !isWhitespace(charAt(input, pos - 1))) {
    return null;
  }

  // Check for URL context (avoid matching #section in URLs)
  if (isInUrlContext(input, pos)) {
    return null;
  }

  // Extract the tag name
  let end = pos + 1;
  while (end < input.length && isTagProjectChar(charAt(input, end))) {
    end++;
  }

  // Must have at least one character after #
  if (end === pos + 1) {
    return null;
  }

  // Check following character
  if (!isValidTagFollowing(charAt(input, end))) {
    return null;
  }

  const raw = input.substring(pos, end);
  const value = raw.substring(1); // Remove the #

  return {
    type: 'tag',
    value,
    span: { start: pos, end, raw },
  };
}

/**
 * Try to match a project at the current position
 * Returns the token if matched, null otherwise
 */
function tryMatchProject(input: string, pos: number): Token | null {
  if (charAt(input, pos) !== '@') return null;

  // Check preceding character (must be start or whitespace)
  if (pos > 0 && !isWhitespace(charAt(input, pos - 1))) {
    return null;
  }

  // Check for email context (avoid matching @domain in emails)
  if (isEmailContext(input, pos)) {
    return null;
  }

  // Extract the project name
  let end = pos + 1;
  while (end < input.length && isTagProjectChar(charAt(input, end))) {
    end++;
  }

  // Must have at least one character after @
  if (end === pos + 1) {
    return null;
  }

  // Check following character (specifically excludes dot)
  if (!isValidProjectFollowing(charAt(input, end))) {
    return null;
  }

  const raw = input.substring(pos, end);
  const value = raw.substring(1); // Remove the @

  return {
    type: 'project',
    value,
    span: { start: pos, end, raw },
  };
}

/**
 * Try to match a priority marker at the current position
 * Returns the token if matched, null otherwise
 */
function tryMatchPriority(input: string, pos: number): Token | null {
  const remaining = input.substring(pos);

  // Try p1-p4 (case insensitive, requires word boundary)
  const pRegex = /^(p[1-4])/i;
  const pMatch = pRegex.exec(remaining);
  if (pMatch?.[1]) {
    const marker = pMatch[1].toLowerCase();
    const end = pos + marker.length;

    // Check word boundaries
    if (pos > 0 && isAlphanumeric(charAt(input, pos - 1))) {
      return null;
    }
    if (end < input.length && isAlphanumeric(charAt(input, end))) {
      return null;
    }

    return {
      type: 'priority',
      value: marker,
      span: { start: pos, end, raw: input.substring(pos, end) },
    };
  }

  // Try !! (double bang) - requires whitespace boundaries
  if (remaining.startsWith('!!')) {
    const end = pos + 2;
    // Check preceding boundary (start or whitespace)
    if (pos > 0 && !isWhitespace(charAt(input, pos - 1))) {
      return null;
    }
    // Check following boundary (end or whitespace)
    if (end < input.length && !isWhitespace(charAt(input, end))) {
      return null;
    }
    return {
      type: 'priority',
      value: '!!',
      span: { start: pos, end, raw: '!!' },
    };
  }

  // Try ! (single bang) - requires whitespace boundaries
  if (remaining.startsWith('!') && !remaining.startsWith('!!')) {
    const end = pos + 1;
    // Check preceding boundary (start or whitespace)
    if (pos > 0 && !isWhitespace(charAt(input, pos - 1))) {
      return null;
    }
    // Check following boundary (end or whitespace)
    if (end < input.length && !isWhitespace(charAt(input, end))) {
      return null;
    }
    return {
      type: 'priority',
      value: '!',
      span: { start: pos, end, raw: '!' },
    };
  }

  // Try priority keywords (case insensitive, requires word boundaries)
  for (const keyword of PRIORITY_KEYWORDS) {
    const lowerRemaining = remaining.toLowerCase();
    if (lowerRemaining.startsWith(keyword)) {
      if (isPriorityKeywordMatch(input, pos, keyword)) {
        const end = pos + keyword.length;
        return {
          type: 'priority',
          value: keyword,
          span: { start: pos, end, raw: input.substring(pos, end) },
        };
      }
    }
  }

  return null;
}

/**
 * Tokenize natural language input into a stream of tokens
 *
 * The tokenizer performs a single pass over the input, producing tokens
 * with spans relative to the original input string.
 *
 * Token types:
 * - tag: #tagname patterns
 * - project: @projectname patterns
 * - priority: p1-p4, !, !!, or keywords (urgent, high, etc.)
 * - text: Everything else (plain text, including whitespace)
 *
 * @param input - The natural language input string
 * @returns Array of tokens with their positions
 */
export function tokenize(input: string): Token[] {
  if (!input || input.length === 0) {
    return [];
  }

  const tokens: Token[] = [];
  let pos = 0;
  let textStart: number | null = null;

  /**
   * Flush accumulated text as a text token
   */
  const flushText = () => {
    if (textStart !== null && textStart < pos) {
      const raw = input.substring(textStart, pos);
      tokens.push({
        type: 'text',
        value: raw,
        span: { start: textStart, end: pos, raw },
      });
      textStart = null;
    }
  };

  while (pos < input.length) {
    const char = charAt(input, pos);

    // Try to match special tokens
    let specialToken: Token | null = null;

    if (char === '#') {
      specialToken = tryMatchTag(input, pos);
    } else if (char === '@') {
      specialToken = tryMatchProject(input, pos);
    } else if (
      char === '!' ||
      char === 'p' ||
      char === 'P' ||
      PRIORITY_KEYWORDS.some((k) => input.substring(pos).toLowerCase().startsWith(k))
    ) {
      specialToken = tryMatchPriority(input, pos);
    }

    if (specialToken) {
      // Flush any accumulated text before the special token
      flushText();
      tokens.push(specialToken);
      pos = specialToken.span.end;
    } else {
      // Accumulate as text
      textStart ??= pos;
      pos++;
    }
  }

  // Flush any remaining text
  flushText();

  return tokens;
}

/**
 * Create a span from start and end positions
 */
export function createSpan(input: string, start: number, end: number): Span {
  return {
    start,
    end,
    raw: input.substring(start, end),
  };
}

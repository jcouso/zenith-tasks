// src/lib/nlp/index.ts
// NLP module exports

// Types
export type { Priority, Span, TokenType, Token, ExtractionResult, ParsedInput } from './types';

// Pattern definitions
export {
  VALID_PRECEDING_PATTERN,
  VALID_FOLLOWING_TAG_PATTERN,
  VALID_FOLLOWING_PROJECT_PATTERN,
  TAG_CHAR_CLASS,
  PROJECT_CHAR_CLASS,
  TAG_PATTERN,
  PROJECT_PATTERN,
  PRIORITY_MAP,
  PRIORITY_PRECEDENCE,
  getPriorityCategory,
  URL_PATTERN,
  EMAIL_LIKE_PATTERN,
} from './patterns';

// Tokenizer
export { tokenize, createSpan } from './tokenizer';

// Extractors
export { extractTags, extractProject, extractPriority, parseTaskInput } from './extractors';

// Date Parser
export type { DateParseResult, ParseDateOptions } from './dateParser';
export { parseDateExpression, extractDateFromTokens } from './dateParser';

// Time Parser
export type { TimeParseResult } from './timeParser';
export { parseTime, extractTimeSpan, removeSpans, NAMED_TIME_DEFAULTS } from './timeParser';

// Recurrence Parser
export type { RecurrenceParseResult } from './recurrenceParser';
export { parseRecurrence, extractRecurrence } from './recurrenceParser';

// NLP Integration Parser (unified entry point)
export type {
  ParseIssue,
  ParseIssueCode,
  NLPParseResult,
  ParseNaturalLanguageOptions,
  ExtractorContext,
  Extractor,
} from './parser';
export { parseNaturalLanguage, resolveSpanConflicts, removeSpansFromText } from './parser';

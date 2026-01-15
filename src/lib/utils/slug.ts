// src/lib/utils/slug.ts

/**
 * Converts a string to a URL-safe slug.
 *
 * Processing steps:
 * 1. Trims leading/trailing whitespace
 * 2. Converts to lowercase
 * 3. Strips diacritics using NFD normalization (e.g., "café" → "cafe")
 * 4. Replaces spaces and special characters with hyphens
 * 5. Removes consecutive hyphens
 * 6. Trims leading/trailing hyphens
 * 7. Optionally truncates to maxLength
 *
 * **Limitation**: Non-ASCII characters beyond diacritics are stripped.
 * For example, "日本語" becomes an empty string. This is acceptable for
 * a local-only app but should be noted for international users.
 *
 * @param input - String to slugify
 * @param maxLength - Optional max length (no limit if not specified)
 * @returns URL-safe slug
 *
 * @example
 * ```typescript
 * generateSlug("Hello World")     // "hello-world"
 * generateSlug("café naïve")      // "cafe-naive"
 * generateSlug("My Project!", 10) // "my-project"
 * ```
 */
export function generateSlug(input: string, maxLength?: number): string {
  let slug = input
    // Trim whitespace
    .trim()
    // Convert to lowercase
    .toLowerCase()
    // Normalize to NFD to separate base characters from diacritical marks
    // Then remove combining diacritical marks (Unicode category Mn)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    // Replace any non-alphanumeric characters with hyphens
    .replace(/[^a-z0-9]+/g, '-')
    // Remove consecutive hyphens
    .replace(/-+/g, '-')
    // Trim leading/trailing hyphens
    .replace(/^-+|-+$/g, '');

  // Apply max length if specified
  if (maxLength !== undefined && maxLength > 0 && slug.length > maxLength) {
    slug = slug.slice(0, maxLength);
    // Clean up any trailing hyphen after truncation
    slug = slug.replace(/-+$/, '');
  }

  return slug;
}

/**
 * Generates a slug for tag names.
 *
 * Tags in the app use a # prefix convention (e.g., "#groceries").
 * This function removes the prefix and normalizes the tag name.
 *
 * @param tagName - Tag name to slugify (may include # prefix)
 * @returns Normalized tag slug (max 30 characters per spec)
 *
 * @example
 * ```typescript
 * generateTagSlug("#groceries")  // "groceries"
 * generateTagSlug("Work Items")  // "work-items"
 * ```
 */
export function generateTagSlug(tagName: string): string {
  // Remove leading # prefix if present
  const cleanName = tagName.replace(/^#/, '');
  // Max 30 characters per spec
  return generateSlug(cleanName, 30);
}

/**
 * Generates a slug for project names.
 *
 * Projects in the app use an @ prefix convention (e.g., "@backend").
 * This function removes the prefix and normalizes the project name.
 *
 * @param projectName - Project name to slugify (may include @ prefix)
 * @returns Normalized project slug (max 50 characters)
 *
 * @example
 * ```typescript
 * generateProjectSlug("@backend")    // "backend"
 * generateProjectSlug("My Project")  // "my-project"
 * ```
 */
export function generateProjectSlug(projectName: string): string {
  // Remove leading @ prefix if present
  const cleanName = projectName.replace(/^@/, '');
  // Max 50 characters
  return generateSlug(cleanName, 50);
}

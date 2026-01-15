import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { execSync } from 'child_process';
import { writeFileSync, unlinkSync, existsSync, mkdirSync, readFileSync } from 'fs';
import { resolve } from 'path';

const projectRoot = process.cwd();
// Use src/_test-fixtures for fixture files that need to be in tsconfig scope
const testFixturesDir = resolve(projectRoot, 'src/_test-fixtures');

/**
 * Helper to run eslint and get both stdout and stderr combined
 */
function runEslint(filePath: string): { success: boolean; output: string } {
  try {
    const output = execSync(`npx eslint "${filePath}" 2>&1`, {
      cwd: projectRoot,
      encoding: 'utf-8',
    });
    return { success: true, output };
  } catch (error: unknown) {
    const err = error as { stdout?: string; stderr?: string; message?: string };
    const output = err.stdout ?? err.stderr ?? err.message ?? '';
    return { success: false, output };
  }
}

describe('ESLint Configuration', () => {
  beforeAll(() => {
    if (!existsSync(testFixturesDir)) {
      mkdirSync(testFixturesDir, { recursive: true });
    }
  });

  afterAll(() => {
    // Clean up test fixtures
    const files = [
      'any-type.ts',
      'hooks-violation.tsx',
      'a11y-violation.tsx',
      'type-import.ts',
      'fixable.ts',
    ];
    files.forEach((file) => {
      const path = resolve(testFixturesDir, file);
      if (existsSync(path)) {
        unlinkSync(path);
      }
    });
    // Clean up test directory for non-null assertion test
    const testDirFile = resolve(projectRoot, 'src/test/fixtures/non-null-assertion.test.ts');
    if (existsSync(testDirFile)) {
      unlinkSync(testDirFile);
    }
  });

  it('should run without errors on clean codebase', () => {
    const result = execSync('npm run lint', { cwd: projectRoot, encoding: 'utf-8' });
    expect(result).toContain('eslint .');
  }, 30000);

  it('should catch explicit any type usage', () => {
    const testFile = resolve(testFixturesDir, 'any-type.ts');
    writeFileSync(
      testFile,
      `// Test file with explicit any
const value: any = 'test';
export { value };
`
    );

    const result = runEslint(testFile);
    expect(result.success).toBe(false);
    expect(result.output).toContain('@typescript-eslint/no-explicit-any');
  });

  it('should catch React Hooks violations (conditional hook)', () => {
    const testFile = resolve(testFixturesDir, 'hooks-violation.tsx');
    writeFileSync(
      testFile,
      `import { useState } from 'react';

function BadComponent({ condition }: { condition: boolean }) {
  if (condition) {
    const [state] = useState(0);
    return <div>{state}</div>;
  }
  return <div>No state</div>;
}

export { BadComponent };
`
    );

    const result = runEslint(testFile);
    expect(result.success).toBe(false);
    expect(result.output).toContain('react-hooks/rules-of-hooks');
  });

  it('should catch accessibility issues (img without alt)', () => {
    const testFile = resolve(testFixturesDir, 'a11y-violation.tsx');
    writeFileSync(
      testFile,
      `function ImageComponent() {
  return <img src="test.png" />;
}

export { ImageComponent };
`
    );

    const result = runEslint(testFile);
    expect(result.success).toBe(false);
    expect(result.output).toContain('jsx-a11y/alt-text');
  });

  it('should enforce type imports', () => {
    const testFile = resolve(testFixturesDir, 'type-import.ts');
    writeFileSync(
      testFile,
      `import { ReactNode } from 'react';

const node: ReactNode = null;
export { node };
`
    );

    const result = runEslint(testFile);
    expect(result.success).toBe(false);
    expect(result.output).toContain('@typescript-eslint/consistent-type-imports');
  });

  it('should auto-fix fixable issues', () => {
    const testFile = resolve(testFixturesDir, 'fixable.ts');
    // Use a file with a fixable issue: value-style type import that can be auto-fixed
    const originalContent = `import { type ReactNode } from 'react';
import { FC } from 'react';

const node: ReactNode = null;
const comp: FC = () => null;
export { node, comp };
`;
    writeFileSync(testFile, originalContent);

    // Run fix - this should convert the second import to type import
    execSync(`npx eslint "${testFile}" --fix 2>&1 || true`, {
      cwd: projectRoot,
      encoding: 'utf-8',
    });

    const fixedContent = readFileSync(testFile, 'utf-8');
    // The second import should be fixed to use inline type import
    expect(fixedContent).toContain('type FC');
  });

  it('should allow non-null assertions in test files', () => {
    // Use test/fixtures directory which has relaxed rules
    const testFixturesTestDir = resolve(projectRoot, 'src/test/fixtures');
    if (!existsSync(testFixturesTestDir)) {
      mkdirSync(testFixturesTestDir, { recursive: true });
    }
    const testFile = resolve(testFixturesTestDir, 'non-null-assertion.test.ts');
    writeFileSync(
      testFile,
      `import { describe, it, expect } from 'vitest';

describe('test', () => {
  it('uses non-null assertion', () => {
    const arr = ['a', 'b'];
    const first = arr[0]!;
    expect(first).toBe('a');
  });
});
`
    );

    const result = runEslint(testFile);
    // Should pass - test files have relaxed rules
    expect(result.success).toBe(true);
  });
});

describe('Prettier Configuration', () => {
  it('should pass format check on formatted codebase', () => {
    const result = execSync('npm run format:check', { cwd: projectRoot, encoding: 'utf-8' });
    expect(result).toContain('All matched files use Prettier code style!');
  });

  it('should format consistently (idempotent)', () => {
    // Read a source file content
    const testFile = resolve(projectRoot, 'src/App.tsx');
    const contentBefore = readFileSync(testFile, 'utf-8');

    // Run format
    execSync('npm run format', { cwd: projectRoot, encoding: 'utf-8' });

    // Read file after first format
    const contentAfterFirst = readFileSync(testFile, 'utf-8');

    // Run format again
    execSync('npm run format', { cwd: projectRoot, encoding: 'utf-8' });

    // Read file after second format
    const contentAfterSecond = readFileSync(testFile, 'utf-8');

    // Content should be identical after both runs (idempotent)
    expect(contentAfterFirst).toBe(contentAfterSecond);
    // And should match original (already formatted)
    expect(contentBefore).toBe(contentAfterSecond);
  });
});

describe('Combined Check Script', () => {
  it('should run typecheck, lint, and format:check successfully', () => {
    const result = execSync('npm run check', { cwd: projectRoot, encoding: 'utf-8' });

    expect(result).toContain('tsc --noEmit');
    expect(result).toContain('eslint .');
    expect(result).toContain('prettier --check');
  }, 30000); // 30 second timeout for combined check
});

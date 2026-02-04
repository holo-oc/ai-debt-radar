import { describe, expect, it } from 'vitest';
import { analyzeFiles } from '../src/scanner/analyze.js';

function mk(relPath: string, text: string) {
  return { absPath: `/repo/${relPath}`, relPath, text };
}

describe('analyzeFiles (MVP heuristics)', () => {
  it('flags suspicious patterns and TODOs', () => {
    const files = [mk('src/risky.ts', `// TODO: fix\nimport { exec } from 'child_process';\nexec('rm -rf /');\n`)];
    const a = analyzeFiles(files, { repoRoot: '/repo' });

    expect(a.findings.some((f) => f.kind === 'todo')).toBe(true);
    expect(a.findings.some((f) => f.severity === 'high')).toBe(true);
    expect(a.score.total).toBeGreaterThan(0);
  });

  it('adds missing-tests finding when code changes without tests', () => {
    const files = [mk('src/a.ts', `export const x = 1;`), mk('src/b.ts', `export const y = 2;`)];
    const a = analyzeFiles(files, { repoRoot: '/repo' });
    expect(a.findings.some((f) => f.kind === 'missing-tests')).toBe(true);
  });

  it('does not add missing-tests if a test file is changed', () => {
    const files = [mk('src/a.ts', `export const x = 1;`), mk('src/a.test.ts', `import { x } from './a';` )];
    const a = analyzeFiles(files, { repoRoot: '/repo' });
    expect(a.findings.some((f) => f.kind === 'missing-tests')).toBe(false);
  });
});

import path from 'node:path';
import { approxComplexity, countLOC, findSuspiciousPatterns, findTODOs } from './heuristics.js';
import type { Analysis, FileSummary, Finding } from './types.js';

export type InputFile = { absPath: string; relPath: string; text: string };

function isCodeFile(relPath: string): boolean {
  return /\.(ts|tsx|js|jsx|mjs|cjs|py|rb|go|java|kt|php|cs|rs)$/i.test(relPath);
}

function isTestFile(relPath: string): boolean {
  return /\b(__tests__|test|tests)\b/.test(relPath) || /\.(test|spec)\./.test(relPath);
}

function scoreToLevel(total: number): Analysis['score']['level'] {
  if (total >= 70) return 'high';
  if (total >= 35) return 'medium';
  return 'low';
}

export function analyzeFiles(files: InputFile[], ctx: { repoRoot: string }): Analysis {
  const findings: Finding[] = [];
  const summaries: FileSummary[] = [];

  const relPaths = new Set(files.map((f) => f.relPath));
  const hasAnyTestChange = files.some((f) => isTestFile(f.relPath));

  for (const f of files) {
    const loc = countLOC(f.text);
    const complexity = isCodeFile(f.relPath) ? approxComplexity(f.text) : 0;

    const todos = findTODOs(f.text);
    for (const t of todos) {
      findings.push({
        kind: 'todo',
        severity: 'low',
        file: f.relPath,
        line: t.line,
        message: t.text,
        hint: 'Resolve or ticket TODO/FIXME before merge; AI-generated code often leaves TODOs behind.',
      });
    }

    const suspicious = findSuspiciousPatterns(f.text);
    for (const s of suspicious) {
      findings.push({
        kind: s.message.includes('env') ? 'footgun' : s.message.includes('HTTP') ? 'security' : 'suspicious',
        severity: s.severity,
        file: f.relPath,
        line: s.line,
        message: s.message,
        hint:
          s.severity === 'high'
            ? 'Manually review this; add tests + consider safer alternatives.'
            : 'Review this area; ensure validation, timeouts, and error handling.',
      });
    }

    if (complexity >= 25) {
      findings.push({
        kind: 'complexity',
        severity: complexity >= 40 ? 'high' : 'medium',
        file: f.relPath,
        message: `High complexity hotspot (approx complexity=${complexity}).`,
        hint: 'Consider refactoring into smaller functions; add focused tests around branches.',
      });
    }

    summaries.push({
      file: f.relPath,
      loc,
      approxComplexity: complexity,
      todos: todos.length,
      suspicious: suspicious.length,
    });
  }

  // Missing tests: heuristic
  const changedNonTestCode = files.filter((f) => isCodeFile(f.relPath) && !isTestFile(f.relPath));
  if (changedNonTestCode.length > 0 && !hasAnyTestChange) {
    const top = changedNonTestCode.slice(0, 5).map((f) => f.relPath);
    findings.push({
      kind: 'missing-tests',
      severity: 'medium',
      file: top[0] ?? '(multiple)',
      message: `Code changed without accompanying tests (${changedNonTestCode.length} code files; 0 test files).`,
      hint: `Add or update tests. Suggested targets: ${top.join(', ')}${changedNonTestCode.length > top.length ? ', ...' : ''}`,
    });
  }

  // Score components (MVP, simple)
  const c = {
    highSuspicious: findings.filter((f) => f.severity === 'high').length,
    medSuspicious: findings.filter((f) => f.severity === 'medium').length,
    todos: findings.filter((f) => f.kind === 'todo').length,
    hotspots: findings.filter((f) => f.kind === 'complexity').length,
    missingTests: findings.filter((f) => f.kind === 'missing-tests').length,
  };

  let total = 0;
  total += Math.min(60, c.highSuspicious * 15);
  total += Math.min(30, c.medSuspicious * 6);
  total += Math.min(15, c.hotspots * 6);
  total += Math.min(10, c.missingTests * 10);
  total += Math.min(10, c.todos * 1);

  total = Math.max(0, Math.min(100, total));

  const nextActions: string[] = [];
  if (c.highSuspicious > 0) nextActions.push('Manually review all HIGH severity findings (command execution / eval / risky deletes).');
  if (c.missingTests > 0) nextActions.push('Add/update tests covering changed behavior; aim for at least one new test per changed module.');
  if (c.hotspots > 0) nextActions.push('Refactor the top complexity hotspots; split functions and add branch tests.');
  if (c.todos > 0) nextActions.push('Convert TODO/FIXME into tracked issues or resolve before merge.');
  if (nextActions.length === 0) nextActions.push('Skim report, then proceed with normal review + CI.');

  // stable ordering
  summaries.sort((a, b) => b.approxComplexity - a.approxComplexity);

  return {
    meta: { repoRoot: path.resolve(ctx.repoRoot), scannedFiles: files.length },
    score: { total, level: scoreToLevel(total), components: { ...c } },
    files: summaries,
    findings,
    nextActions,
  };
}

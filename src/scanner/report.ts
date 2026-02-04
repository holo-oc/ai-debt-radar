import type { Analysis } from './types.js';

function sevWeight(sev: string): number {
  if (sev === 'high') return 3;
  if (sev === 'medium') return 2;
  return 1;
}

export function renderMarkdownReport(
  analysis: Analysis,
  meta: { base: string; head: string; fileCount: number }
): string {
  const lines: string[] = [];
  lines.push(`# AI Debt Radar Report`);
  lines.push('');
  lines.push(`- Diff: \`${meta.base}...${meta.head}\``);
  lines.push(`- Files scanned: **${meta.fileCount}**`);
  lines.push(`- Risk score: **${analysis.score.total}/100** (**${analysis.score.level.toUpperCase()}**)`);
  lines.push('');

  lines.push('## Summary');
  lines.push('');
  lines.push('Score components:');
  for (const [k, v] of Object.entries(analysis.score.components)) {
    lines.push(`- ${k}: ${v}`);
  }
  lines.push('');

  const topHotspots = analysis.files
    .filter((f) => f.approxComplexity > 0)
    .slice(0, 10);
  if (topHotspots.length) {
    lines.push('## Complexity hotspots (approx)');
    lines.push('');
    lines.push('| file | loc | complexity |');
    lines.push('|---|---:|---:|');
    for (const f of topHotspots) {
      lines.push(`| \`${f.file}\` | ${f.loc} | ${f.approxComplexity} |`);
    }
    lines.push('');
  }

  const findings = [...analysis.findings].sort((a, b) => sevWeight(b.severity) - sevWeight(a.severity));
  lines.push('## Findings');
  lines.push('');
  if (!findings.length) {
    lines.push('_No findings from current heuristics._');
    lines.push('');
  } else {
    for (const f of findings) {
      const loc = f.line ? `:${f.line}` : '';
      lines.push(`- **${f.severity.toUpperCase()}** [${f.kind}] \`${f.file}${loc}\` — ${escapeMd(f.message)}`);
      if (f.hint) lines.push(`  - _Hint:_ ${escapeMd(f.hint)}`);
    }
    lines.push('');
  }

  lines.push('## Next actions');
  lines.push('');
  for (const a of analysis.nextActions) lines.push(`- ${a}`);
  lines.push('');

  lines.push('---');
  lines.push('_MVP: heuristics-only; no LLM calls._');
  lines.push('');
  return lines.join('\n');
}

function escapeMd(s: string): string {
  return s.replace(/\|/g, '\\|');
}

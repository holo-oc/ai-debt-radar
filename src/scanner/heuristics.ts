import type { Finding } from './types.js';

export function countLOC(text: string): number {
  // ignore empty trailing newline
  const lines = text.split(/\r?\n/);
  return lines.filter((l) => l.trim().length > 0).length;
}

export function approxComplexity(text: string): number {
  // MVP: count branching/boolean operators as a proxy
  const tokens = [
    /\bif\b/g,
    /\belse\s+if\b/g,
    /\bfor\b/g,
    /\bwhile\b/g,
    /\bcatch\b/g,
    /\bswitch\b/g,
    /\bcase\b/g,
    /\?\s*[^:]/g,
    /&&/g,
    /\|\|/g,
  ];
  let score = 1;
  for (const re of tokens) {
    const m = text.match(re);
    if (m) score += m.length;
  }
  return score;
}

export function findTODOs(text: string): { line: number; text: string }[] {
  const lines = text.split(/\r?\n/);
  const out: { line: number; text: string }[] = [];
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (/\b(TODO|FIXME|HACK|XXX)\b/.test(l)) out.push({ line: i + 1, text: l.trim() });
  }
  return out;
}

export function findSuspiciousPatterns(text: string): { line: number; message: string; severity: Finding['severity'] }[] {
  const rules: { re: RegExp; message: string; severity: Finding['severity'] }[] = [
    { re: /\beval\s*\(/, message: 'Uses eval()', severity: 'high' },
    { re: /new\s+Function\b/, message: 'Uses new Function()', severity: 'high' },
    { re: /\bchild_process\b/, message: 'Uses child_process (command execution surface)', severity: 'high' },
    { re: /\bexec\s*\(/, message: 'Uses exec() (command execution)', severity: 'high' },
    { re: /\bspawn\s*\(/, message: 'Uses spawn() (command execution)', severity: 'medium' },
    { re: /\b(?:http|https)\.request\b/, message: 'Manual HTTP requests (review for SSRF/timeouts)', severity: 'medium' },
    { re: /\bsetTimeout\s*\(\s*[^,]+\s*,\s*0\s*\)/, message: 'setTimeout(..., 0) (possible scheduling footgun)', severity: 'low' },
    { re: /\bfs\.rm\s*\(/, message: 'fs.rm() (double-check recursive/force)', severity: 'medium' },
    { re: /\brmSync\s*\(/, message: 'rmSync() (double-check recursive/force)', severity: 'medium' },
    { re: /\bprocess\.env\b/, message: 'Reads process.env (validate inputs)', severity: 'low' },
  ];

  const lines = text.split(/\r?\n/);
  const out: { line: number; message: string; severity: Finding['severity'] }[] = [];

  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    for (const r of rules) {
      if (r.re.test(l)) out.push({ line: i + 1, message: r.message, severity: r.severity });
    }
  }
  return out;
}

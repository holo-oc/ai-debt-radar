import { execFile } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { promisify } from 'node:util';
import path from 'node:path';
import { analyzeFiles } from './scanner/analyze.js';
import { renderMarkdownReport } from './scanner/report.js';

const execFileAsync = promisify(execFile);

export type RunOptions = {
  base?: string;
  head?: string;
  files?: string[];
  repoRoot?: string;
  outFile?: string;
  testCommand?: string;
  maxFiles?: number;
};

function parseArgs(argv: string[]): RunOptions {
  const opts: RunOptions = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--base') opts.base = argv[++i];
    else if (a === '--head') opts.head = argv[++i];
    else if (a === '--repo') opts.repoRoot = argv[++i];
    else if (a === '--out') opts.outFile = argv[++i];
    else if (a === '--test') opts.testCommand = argv[++i];
    else if (a === '--max-files') opts.maxFiles = Number(argv[++i]);
    else if (a === '--files') {
      // comma-separated or repeatable: --files a,b,c OR --files a --files b
      const v = argv[++i];
      if (!opts.files) opts.files = [];
      opts.files.push(...v.split(',').map((s) => s.trim()).filter(Boolean));
    } else if (a === '--help' || a === '-h') {
      printHelp();
      process.exit(0);
    } else {
      throw new Error(`Unknown arg: ${a}`);
    }
  }
  return opts;
}

function printHelp() {
  // eslint-disable-next-line no-console
  console.log(`ai-debt-radar (MVP)

Usage:
  ai-debt-radar --base origin/main [--head HEAD] [--out report.md] [--test "npm test"]
  ai-debt-radar --files src/a.ts,src/b.ts

Options:
  --base <ref>         Diff base (default: origin/main)
  --head <ref>         Diff head (default: HEAD)
  --files <paths>      Explicit file list (comma-separated; repeatable)
  --repo <path>        Repo root (default: cwd)
  --out <file>         Write report to file (default: stdout)
  --test <command>     Optional test command to run (not executed in MVP by default)
  --max-files <n>      Safety cap (default: 200)
`);
}

async function getRepoRoot(cwd: string): Promise<string> {
  const { stdout } = await execFileAsync('git', ['rev-parse', '--show-toplevel'], { cwd });
  return stdout.trim();
}

async function getChangedFiles(cwd: string, base: string, head: string): Promise<string[]> {
  const range = `${base}...${head}`;
  const { stdout } = await execFileAsync('git', ['diff', '--name-only', '--diff-filter=ACMRT', range], { cwd });
  return stdout
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);
}

export async function run(argv: string[]) {
  const opts = parseArgs(argv);
  const cwd = process.cwd();
  const repoRoot = opts.repoRoot ?? (await getRepoRoot(cwd));
  const base = opts.base ?? 'origin/main';
  const head = opts.head ?? 'HEAD';
  const maxFiles = Number.isFinite(opts.maxFiles) ? (opts.maxFiles as number) : 200;

  const relFiles = opts.files?.length ? opts.files : await getChangedFiles(repoRoot, base, head);
  const files = relFiles.slice(0, maxFiles).map((f) => path.resolve(repoRoot, f));

  const contents: { absPath: string; relPath: string; text: string }[] = [];
  for (const absPath of files) {
    const relPath = path.relative(repoRoot, absPath);
    // Skip binary-ish files by extension (quick MVP filter)
    if (/(^|\.)((png|jpe?g|gif|webp|pdf|zip|gz|tgz|7z|woff2?|ttf|ico|mp4|mov|mp3))$/i.test(relPath)) continue;
    try {
      const text = await readFile(absPath, 'utf8');
      contents.push({ absPath, relPath, text });
    } catch {
      // ignore unreadable paths (deleted, etc.)
    }
  }

  const analysis = analyzeFiles(contents, { repoRoot });
  const md = renderMarkdownReport(analysis, {
    base,
    head,
    fileCount: contents.length,
  });

  if (opts.outFile) {
    await writeTextFile(path.resolve(repoRoot, opts.outFile), md);
  } else {
    // eslint-disable-next-line no-console
    console.log(md);
  }
}

async function writeTextFile(filePath: string, text: string) {
  const { writeFile, mkdir } = await import('node:fs/promises');
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, text, 'utf8');
}

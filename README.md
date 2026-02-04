# AI Debt Radar (MVP)

Dev-first risk scanner for AI-generated code. **Heuristics-only** by default (no LLM calls, no paid APIs).

## What it does (today)

Given a set of changed files (from `git diff` or `--files`), it emits a markdown report with:

- Risk score (0–100) + level
- Missing-tests hint (very rough heuristic)
- Complexity hotspots (approx)
- Suspicious patterns / security footguns
- TODO/FIXME/HACK markers
- “Next actions” checklist

## Install / build

```bash
npm ci
npm run build
```

## CLI usage

Scan git changes:

```bash
node dist/cli.js --base origin/main --head HEAD
```

Scan explicit files:

```bash
node dist/cli.js --files src/foo.ts,src/bar.ts
```

Write to a file:

```bash
node dist/cli.js --base origin/main --out ai-debt-radar-report.md
```

## Demo output

```text
# AI Debt Radar Report

- Diff: `origin/main...HEAD`
- Files scanned: **2**
- Risk score: **31/100** (**LOW**)

## Findings

- **HIGH** [suspicious] `test/fixtures/risky.ts:2` — Uses child_process (command execution surface)
- **HIGH** [suspicious] `test/fixtures/risky.ts:6` — Uses exec() (command execution)
- **LOW** [todo] `test/fixtures/risky.ts:1` — // TODO: tighten validation

## Next actions

- Manually review all HIGH severity findings (command execution / eval / risky deletes).
- Convert TODO/FIXME into tracked issues or resolve before merge.
```

## GitHub Action (optional)

This repo includes a minimal workflow at `.github/workflows/ai-debt-radar.yml` that runs on `pull_request` and prints the report into the Action logs.

## Non-goals (MVP)

- No LLM calls by default
- No network calls / external services
- No PII capture

## Roadmap (next)

- PR comment output (still zero-cost, using GitHub API token)
- Better missing-test inference (language-aware, coverage hooks)
- More pattern rules + allowlist/denylist config
- Optional `--llm` flag (off by default)

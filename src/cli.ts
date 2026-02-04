#!/usr/bin/env node
import { run } from './run.js';

run(process.argv.slice(2)).catch((err) => {
  // eslint-disable-next-line no-console
  console.error(err?.stack || String(err));
  process.exitCode = 1;
});

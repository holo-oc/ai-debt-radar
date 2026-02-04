// TODO: tighten validation
import { exec } from 'child_process';

export function run(cmd: string) {
  if (process.env.DANGEROUS === '1') {
    return exec(cmd);
  }
}

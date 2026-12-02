#!/usr/bin/env node
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { generateAll } from './run.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const packageRoot = resolve(here, '..');
const repoRoot = resolve(packageRoot, '../..');

const check = process.argv.includes('--check');
const contractsDir = join(packageRoot, 'contracts');

const outputs = await generateAll({ repoRoot, contractsDir });

if (check) {
  const stale = [];
  for (const [path, expected] of outputs) {
    let actual = null;
    try {
      actual = await readFile(path, 'utf8');
    } catch {
      actual = null;
    }
    if (actual !== expected) stale.push(path);
  }

  if (stale.length > 0) {
    console.error('[contracts] 生成物与契约不一致：');
    for (const path of stale) console.error(`  - ${path}`);
    console.error('运行 `pnpm --filter @animal-island/contracts generate` 重新生成。');
    process.exit(1);
  }

  console.log(`[contracts] 生成物已同步（${outputs.size} 个文件）`);
} else {
  for (const [path, content] of outputs) {
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, content, 'utf8');
  }
  console.log(`[contracts] 已生成 ${outputs.size} 个文件：`);
  for (const [path] of outputs) console.log(`  - ${path.replace(`${repoRoot}/`, '')}`);
}

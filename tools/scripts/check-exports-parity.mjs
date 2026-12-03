#!/usr/bin/env node
/**
 * 四框架导出对齐检查（PORTING-PLAN §8.2）。
 *
 * 比对两样东西：
 *   1. 四个组件包导出的组件名集合是否一致（某个框架漏一个就直接失败）；
 *   2. 导出集合与契约里声明的组件列表是否一致（新增组件必须先进契约）。
 *
 * 比对的是各自 src/index.ts 的导出语句，不需要先构建 —— 这类检查要在 P0 就挡住问题，
 * 而不是等四个包都 build 完才发现少了一个 part。
 */

import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

const repoRoot = join(import.meta.dirname, '..', '..');

const FRAMEWORKS = ['react', 'vue', 'solid', 'svelte'];

/** 从 `export { A, B } from ...` 与 `export type { ... }` 里取出运行时导出名。 */
function extractRuntimeExports(source) {
  const names = new Set();

  // 去掉 `export type { ... }` 块：类型导出不是运行时导出，不参与对齐。
  const withoutTypeExports = source.replace(/export\s+type\s*\{[^}]*\}\s*from\s*['"][^'"]*['"];?/g, '');

  const re = /export\s*\{([^}]*)\}\s*from\s*['"][^'"]*['"];?/g;
  for (const match of withoutTypeExports.matchAll(re)) {
    for (const raw of match[1].split(',')) {
      const name = raw.trim();
      if (!name) continue;
      // 跳过 `type X` 与 `X as Y` 里的类型部分，只保留运行时名。
      if (name.startsWith('type ')) continue;
      const aliased = name.split(/\s+as\s+/);
      names.add((aliased[1] ?? aliased[0]).trim());
    }
  }

  return names;
}

async function loadExports(framework) {
  const file = join(repoRoot, 'packages', framework, 'src', 'index.ts');
  const source = await readFile(file, 'utf8');
  return extractRuntimeExports(source);
}

const whitelist = JSON.parse(
  await readFile(join(repoRoot, 'tools/contracts/generated/contracts.json'), 'utf8'),
);

/** `no-data` 这类 kebab-case 契约名要转成组件名 NoData，而不是 No-data。 */
const toComponentName = (name) =>
  name
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');

const contractComponents = new Set(Object.keys(whitelist.components).map(toComponentName));

const byFramework = new Map();
for (const framework of FRAMEWORKS) {
  byFramework.set(framework, await loadExports(framework));
}

// 取并集作为基准：任何一个框架有的运行时导出，其余框架都该有。
const union = new Set();
for (const names of byFramework.values()) {
  for (const name of names) union.add(name);
}

let failed = false;

for (const framework of FRAMEWORKS) {
  const names = byFramework.get(framework);
  const missing = [...union].filter((name) => !names.has(name)).sort();
  if (missing.length > 0) {
    failed = true;
    console.error(`✗ ${framework} 缺少导出：${missing.join(', ')}`);
  } else {
    console.log(`✓ ${framework}（${names.size} 个运行时导出）`);
  }
}

// 契约里声明的组件必须四个框架都导出。
for (const component of contractComponents) {
  for (const framework of FRAMEWORKS) {
    if (!byFramework.get(framework).has(component)) {
      failed = true;
      console.error(`✗ 契约声明的 ${component} 在 ${framework} 中未导出`);
    }
  }
}

if (failed) {
  console.error('\n[exports-parity] 四框架导出不一致，见上方明细。');
  process.exit(1);
}

console.log(`\n[exports-parity] 四框架导出一致，契约组件 ${contractComponents.size} 个。`);

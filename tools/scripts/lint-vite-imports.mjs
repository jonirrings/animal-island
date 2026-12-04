#!/usr/bin/env node
/**
 * 单独检查 vite.config.ts / vitest.config.ts 的导入来源。
 *
 * 规则 `vite-plus/prefer-vite-plus-imports` 要求：在 Vite+ 项目里，
 * `defineConfig` 必须从 'vite-plus' 导入，而不是 'vite' 或 'vitest/config'。
 *
 * 为什么不直接 `vp lint`：根配置里开了 typeAware + typeCheck，需要 tsgolint
 * （@tsrs 原生二进制），而它要求 glibc >= 2.34。本机是 glibc 2.28 时整个 lint
 * 流程起不来，连这条纯语法规则也一起跑不了。这个脚本直接用 Vite+ 自带的 oxlint
 * 跑单条规则，不触发类型检查，因此在旧 glibc 上也能用。
 *
 * 用法：
 *   node tools/scripts/lint-vite-imports.mjs          检查
 *   node tools/scripts/lint-vite-imports.mjs --fix    自动修复
 */

import { execFileSync } from 'node:child_process';
import { readdirSync, statSync, writeFileSync, unlinkSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, relative } from 'node:path';
import { tmpdir } from 'node:os';

const repoRoot = join(import.meta.dirname, '..', '..');
const fix = process.argv.includes('--fix');

const rootRequire = createRequire(import.meta.url);
const vpRequire = createRequire(rootRequire.resolve('vite-plus/package.json'));
const pluginPath = vpRequire.resolve('vite-plus/oxlint-plugin');
const oxlintPkgPath = vpRequire.resolve('oxlint/package.json');
const oxlintBin = join(
  oxlintPkgPath,
  '..',
  vpRequire(oxlintPkgPath).bin.oxlint,
);

/**
 * 收集仓库里所有 vite / vitest 配置文件。
 *
 * 跳过三类目录：
 * - 依赖与产物：`node_modules` / `dist`；
 * - 隐藏目录：`.git` 以及 `.astro`、`.tmp-uv-cache` 这类工具缓存。后者里可能有
 *   指向其它项目的失效软链接，`statSync` 会直接抛 ENOENT。
 * 另对每项 `statSync` 容错：仓库里随时可能出现悬空链接（打包、缓存、worktree 残留），
 * 它们不该让整条规则跑不起来。
 */
function collectConfigs(dir, found = []) {
  for (const entry of readdirSync(dir)) {
    if (entry === 'node_modules' || entry === 'dist' || entry.startsWith('.')) continue;
    const path = join(dir, entry);
    let stats;
    try {
      stats = statSync(path);
    } catch {
      continue;
    }
    if (stats.isDirectory()) {
      collectConfigs(path, found);
    } else if (/^(vite|vitest)\.config\.[cm]?[jt]s$/.test(entry)) {
      found.push(path);
    }
  }
  return found;
}

const files = collectConfigs(repoRoot).sort();
if (files.length === 0) {
  console.error('[lint:vite-imports] 没找到任何 vite/vitest 配置文件');
  process.exit(1);
}

const configPath = join(tmpdir(), `animal-island-oxlint-${process.pid}.json`);
writeFileSync(
  configPath,
  JSON.stringify({
    jsPlugins: [{ name: 'vite-plus', specifier: pluginPath }],
    rules: { 'vite-plus/prefer-vite-plus-imports': 'error' },
  }),
);

const args = ['-c', configPath, ...(fix ? ['--fix'] : []), ...files.map((file) => relative(repoRoot, file))];

try {
  const output = execFileSync(oxlintBin, args, { cwd: repoRoot, encoding: 'utf8' });
  process.stdout.write(output);
  console.log(`[lint:vite-imports] 通过（${files.length} 个配置文件）`);
} catch (error) {
  process.stdout.write(error.stdout ?? '');
  process.stderr.write(error.stderr ?? '');
  console.error('[lint:vite-imports] 存在违规导入。defineConfig 应来自 \'vite-plus\'。');
  process.exitCode = 1;
} finally {
  unlinkSync(configPath);
}

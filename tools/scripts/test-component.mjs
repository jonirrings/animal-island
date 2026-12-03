#!/usr/bin/env node
/**
 * 只跑某个组件的测试（PORTING-PLAN 附录 C）。
 *
 * 新增一个组件时，`pnpm test:components` 会跑全部 26 个组件 × 四框架，
 * 而本次改动只可能影响其中一个。这个脚本把范围收窄到该组件：
 *
 *   pnpm test:component back-top        # 四框架单测 + 契约 spec
 *   pnpm test:component back-top --unit # 只跑单测
 *   pnpm test:component back-top --e2e  # 只跑 Playwright 契约 spec
 *
 * 边界：它只覆盖「组件自身的测试」。改动下列共享层时仍须跑全量
 * （`pnpm test:components` / `pnpm test:contracts`）：
 *   - tools/contracts/**   契约校验与生成器
 *   - packages/core/**     四框架共用的行为核
 *   - packages/messages/** 文案表
 *   - packages/styles/**   样式包（无测试，但要人工看视觉）
 */

import { spawn } from 'node:child_process';
import { access, readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

const repoRoot = join(import.meta.dirname, '..', '..');
const FRAMEWORKS = ['react', 'vue', 'solid', 'svelte'];

const args = process.argv.slice(2);
const slug = args.find((arg) => !arg.startsWith('--'));
const only = args.filter((arg) => arg.startsWith('--'));

if (!slug) {
  console.error('用法: pnpm test:component <slug> [--unit] [--e2e]');
  console.error('例如: pnpm test:component back-top');
  process.exit(1);
}

const runUnit = only.length === 0 || only.includes('--unit');
const runE2e = only.length === 0 || only.includes('--e2e');

/**
 * 跑一条命令并把它原样接到当前终端的输出上。
 *
 * `shell: false` + 显式 cwd：参数里有 `-` 和 `--`，经 shell 转义容易出错。
 */
function run(command, commandArgs, cwd) {
  return new Promise((resolve) => {
    const child = spawn(command, commandArgs, { cwd, stdio: 'inherit' });
    child.on('close', (code) => resolve(code ?? 1));
  });
}

async function exists(path) {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

let failures = 0;
const ran = [];
const skipped = [];

if (runUnit) {
  for (const framework of FRAMEWORKS) {
    const packageDir = join(repoRoot, 'packages', framework);
    // 单测文件按组件命名：packages/<fw>/test/<slug>.test.ts(x)
    const candidates = ['ts', 'tsx', 'svelte'].map((ext) =>
      join(packageDir, 'test', `${slug}.test.${ext}`),
    );

    let present = false;
    for (const candidate of candidates) {
      if (await exists(candidate)) {
        present = true;
        break;
      }
    }
    if (!present) {
      skipped.push(`${framework}（无 ${slug}.test.*）`);
      continue;
    }

    // filter 用路径而非裸 slug：vitest 的 filter 是子串匹配，`time` 会连
    // `time-picker.test.ts` 一起跑。带上 `test/` 前缀与 `.test` 后缀后
    // 只可能命中这一个文件。
    //
    // `--passWithNoTests` 兜底：真匹配不到时静默通过，不当成失败。
    const filter = `test/${slug}.test`;
    const code = await run(
      'npx',
      ['vp', 'test', 'run', filter, '--passWithNoTests'],
      packageDir,
    );
    ran.push(`${framework} 单测`);
    if (code !== 0) failures += 1;
  }
}

if (runE2e) {
  const specsDir = join(repoRoot, 'tests', 'specs');
  const own = `${slug}.spec.ts`;

  // 先找同名 spec；找不到时退回「按内容归属」：
  // 一个 spec 覆盖多个组件时（如 form-controls.spec.ts 覆盖四个表单组件），
  // 它内部用 `c: '<slug>'` 打开对应夹具，据此反查。
  let specFile = null;
  let shared = false;

  if (await exists(join(specsDir, own))) {
    specFile = own;
  } else {
    const entries = await readdir(specsDir);
    for (const entry of entries) {
      if (!entry.endsWith('.spec.ts')) continue;
      const source = await readFile(join(specsDir, entry), 'utf8');
      if (source.includes(`c: '${slug}'`)) {
        specFile = entry;
        shared = true;
        break;
      }
    }
  }

  if (specFile) {
    const code = await run('npx', ['playwright', 'test', specFile], join(repoRoot, 'tests'));
    ran.push(
      shared
        ? `契约 spec ${specFile}（合并 spec，会连同其它组件一起跑）`
        : `契约 spec ${specFile}（四 project）`,
    );
    if (code !== 0) failures += 1;
  } else {
    skipped.push(`tests/specs/（无 ${slug} 的 spec）`);
  }
}

console.log('');
console.log(`[test:component] ${slug}`);
console.log(`  已跑: ${ran.length > 0 ? ran.join('、') : '无'}`);
if (skipped.length > 0) console.log(`  跳过: ${skipped.join('、')}`);
if (failures > 0) console.log('  结语: 有失败，见上方输出');

if (ran.length === 0) {
  console.error(`[test:component] 没有找到 ${slug} 的任何测试文件，请检查组件名。`);
  process.exit(1);
}

process.exit(failures === 0 ? 0 : 1);

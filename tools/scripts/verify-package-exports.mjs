#!/usr/bin/env node
/**
 * 组件包的产物级校验（P4）。
 *
 * `check-exports-parity` 比对的是**源码**导出的名字集合，它不需要构建，也拦不住
 * 「导出对齐了但产物没生成」这类错误。这个脚本反过来：只看 `dist` 里真实有什么，
 * 以及 `package.json` 的 `exports` 能否解析到它们。
 *
 * 检查四件事：
 *   1. 包本身该发的元信息齐全（license / description / files / exports / publishConfig），
 *      且不是 `private: true` —— 发不出去的包在发布当天才发现就晚了；
 *   2. `exports` 的每个子路径命中真实文件；
 *   3. 组件包的 `./*` 通配对**每一个组件**都命中（消费方写 `@animal-island/react/button`
 *      走的正是这条路径，某个组件缺产物在这里就会失败）；
 *   4. `files` 里列的目录都存在、且 `src` 不在其中。
 *
 * 用法：先 `pnpm build:components`，再 `node tools/scripts/verify-package-exports.mjs`。
 */

import { access, readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

const repoRoot = join(import.meta.dirname, '..', '..');

/**
 * 组件清单取自契约，而不是 `readdir(dist)`。
 *
 * `dist` 里还有 `messages` 这类由打包器拆出来的共享 chunk —— 它们不是组件，
 * 按目录名遍历会把它们当成缺产物的组件。契约才是「哪些名字该能用」的唯一来源。
 */
const contracts = JSON.parse(
  await readFile(join(repoRoot, 'tools/contracts/generated/contracts.json'), 'utf8'),
);
const CONTRACT_NAMES = Object.keys(contracts.components).sort();

/**
 * 契约里的「伴生组件」没有独立模块目录，因此不该有子路径入口。
 *
 * 判据是源码结构：`src/<name>/index.ts` 存在才是独立模块。
 * 这条以源码为准 —— `avatar-group` 挂在 `avatar/` 下（与上游一致），
 * 消费方从主入口拿 `AvatarGroup`，`@animal-island/react/avatar-group` 本就不该存在。
 */
async function hasOwnModule(packageDir, name) {
  return exists(join(packageDir, 'src', name, 'index.ts'));
}

/** 组件包：`./*` 通配必须按组件名逐个命中。 */
const COMPONENT_PACKAGES = ['react', 'vue', 'solid', 'svelte'];

/** 非组件包：只需 exports 条目命中即可。 */
const SUPPORT_PACKAGES = ['core', 'messages', 'styles'];

const exists = async (file) => {
  try {
    await access(file);
    return true;
  } catch {
    return false;
  }
};

let failures = 0;
const problems = [];

const report = (pkg, message) => {
  failures += 1;
  problems.push(`[${pkg}] ${message}`);
};

/** `./*` 形式的 exports 值里，`*` 会被替换成子路径。 */
const resolvePattern = (value, segment) => value.replace('*', segment);

/**
 * 一个包的全部 `exports` 子路径 → 目标文件的清单。
 * 通配条目在这里不做展开，交给调用方按需要的样本去试。
 */
const expandExports = (exports) => {
  const entries = [];
  for (const [subpath, target] of Object.entries(exports ?? {})) {
    if (typeof target === 'string') {
      entries.push({ subpath, condition: null, value: target });
      continue;
    }
    for (const [condition, value] of Object.entries(target)) {
      entries.push({ subpath, condition, value });
    }
  }
  return entries;
};

async function checkPackage(name, dir) {
  const pkgPath = join(dir, 'package.json');
  if (!(await exists(pkgPath))) {
    report(name, '缺少 package.json');
    return null;
  }

  const pkg = JSON.parse(await readFile(pkgPath, 'utf8'));

  if (pkg.private === true) report(name, '仍然是 private: true，无法发布');
  for (const key of ['license', 'description', 'files', 'exports', 'publishConfig']) {
    if (!pkg[key]) report(name, `缺少 ${key}`);
  }
  if (pkg.publishConfig && pkg.publishConfig.access !== 'public') {
    report(name, 'publishConfig.access 应为 public');
  }

  // files 里的目录必须存在，且不能把 src 发出去
  for (const entry of pkg.files ?? []) {
    if (entry === 'src' || entry.startsWith('src/')) {
      report(name, 'files 里包含 src，发布产物不该带源码');
      continue;
    }
    if (!(await exists(join(dir, entry)))) {
      report(name, `files 里的 ${entry} 不存在（先构建）`);
    }
  }

  // exports 的静态条目
  for (const { subpath, condition, value } of expandExports(pkg.exports)) {
    if (value.includes('*')) continue;
    if (!(await exists(join(dir, value)))) {
      report(name, `exports['${subpath}']${condition ? `.${condition}` : ''} -> ${value} 不存在`);
    }
  }

  return pkg;
}

// ---------- 组件包 ----------
for (const framework of COMPONENT_PACKAGES) {
  const dir = join(repoRoot, 'packages', framework);
  const pkg = await checkPackage(framework, dir);
  if (!pkg) continue;

  const dist = join(dir, 'dist');
  if (!(await exists(dist))) {
    report(framework, 'dist 不存在（先 pnpm build:components）');
    continue;
  }

  // `./*` 的每个条件都必须能解析到每个组件
  const wildcard = pkg.exports?.['./*'];
  if (!wildcard) {
    report(framework, 'exports 缺少 ./* 子路径（组件级按需引入要靠它）');
    continue;
  }

  const components = [];
  const companions = [];
  for (const name of CONTRACT_NAMES) {
    if (await hasOwnModule(join(repoRoot, 'packages', framework), name)) components.push(name);
    else companions.push(name);
  }

  if (components.length === 0) {
    report(framework, '契约里没有任何带独立模块的组件');
    continue;
  }

  for (const component of components) {
    // 每个组件的入口文件按框架略有不同，但 index 一律存在
    if (!(await exists(join(dist, component, 'index.js')))) {
      report(framework, `dist/${component}/index.js 不存在`);
      continue;
    }

    for (const [condition, value] of Object.entries(wildcard)) {
      const target = resolvePattern(value, component);
      // `types` 条件是 .d.ts，其余是 .js
      if (!(await exists(join(dir, target)))) {
        report(framework, `exports['./*'].${condition} 解析 ${component} -> ${target} 不存在`);
      }
    }
  }

  console.log(
    `✓ ${framework}（${components.length} 个组件，./* 通配全部命中` +
      `${companions.length > 0 ? `；伴生组件无独立入口：${companions.join(', ')}` : ''}）`,
  );
}

// ---------- 非组件包 ----------
for (const name of SUPPORT_PACKAGES) {
  const dir = join(repoRoot, 'packages', name);
  const pkg = await checkPackage(name, dir);
  if (!pkg) continue;

  // styles 的两种通配：CSS 分片按组件名，Less 源按目录里的真实文件
  for (const { subpath, condition, value } of expandExports(pkg.exports)) {
    if (!value.includes('*')) continue;

    let sample = null;
    if (subpath === './components/*.css') {
      sample = resolvePattern(value, 'button');
    } else if (subpath === './less/*') {
      // Less 源是整目录发布的，取目录里任意一个真实文件作样本
      const lessDir = join(dir, 'less');
      if (await exists(lessDir)) {
        const entries = await readdir(lessDir);
        const file = entries.find((entry) => entry.endsWith('.less'));
        if (file) sample = resolvePattern(value, file);
      }
    }

    if (sample === null) {
      report(name, `exports['${subpath}'] 的通配无法取样（目录里没有可用文件）`);
      continue;
    }
    if (!(await exists(join(dir, sample)))) {
      report(name, `exports['${subpath}']${condition ? `.${condition}` : ''} 通配样本 -> ${sample} 不存在`);
    }
  }

  console.log(`✓ ${name}`);
}

if (failures > 0) {
  console.error('');
  console.error(`[verify-package-exports] ${failures} 个问题：`);
  for (const problem of problems) console.error(`  - ${problem}`);
  process.exit(1);
}

console.log('');
console.log('[verify-package-exports] 七个包的 exports 与 files 全部命中真实产物。');

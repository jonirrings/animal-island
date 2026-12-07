#!/usr/bin/env node
/**
 * 发布后核对：registry 上的实际状态是否与仓库一致。
 *
 * 存在的理由很具体：2026-12-07 那次 alpha 发布，`pnpm run publish:components`
 * 跑完了、终端看起来正常，但 12 个包里只有 7 个真的上线。缺的 5 个在 registry
 * 上留了一个 346 字节的 `0.0.0-stage` 占位包 —— `npm i` 不会报错，会静默装上空壳。
 * 更糟的是缺的里面有 `core`，四个框架包因此全部装不上，但 `react@alpha` 本身
 * 是「已发布」状态，只看单包看不出问题。
 *
 * 所以这里查四件事，缺一件都算失败：
 *
 *   1. 仓库里声明的版本是否真的在 registry 上（不是只有占位包）；
 *   2. `alpha` 这个 dist-tag 是否指向那个版本；
 *   3. 包声明的 `@animal-island/*` 依赖是否也真的发布了 —— 单包齐全但依赖缺失，
 *      使用方 `npm i` 会失败，这是那次事故的真正形态；
 *   4. `latest` 有没有指向预发布版本或占位包（指向占位包是错误，指向预发布只警告）。
 *
 * 只读公开 registry，不读本地 auth —— 这样在 CI、在别人的机器上结论都一致。
 *
 * 用法：
 *   node tools/scripts/verify-publish.mjs             # 核对 alpha
 *   node tools/scripts/verify-publish.mjs --tag beta
 *   node tools/scripts/verify-publish.mjs --json      # 机器可读
 */

import { readdir, readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

const repoRoot = join(import.meta.dirname, '..', '..');
const REGISTRY = 'https://registry.npmjs.org';
const PLACEHOLDER = '0.0.0-stage';

const argv = process.argv.slice(2);
const flag = (name) => argv.includes(name);
const option = (name, fallback) => {
  const at = argv.indexOf(name);
  return at === -1 ? fallback : (argv[at + 1] ?? fallback);
};

const tag = option('--tag', 'alpha');
const asJson = flag('--json');

/** 预发布版本：`1.0.0-alpha.0`、`2.0.0-rc.1` 这类。 */
const isPrerelease = (version) => version.includes('-');

async function readPackages() {
  const dirs = [];

  for (const base of ['packages', 'packages/icons']) {
    let entries;
    try {
      entries = await readdir(join(repoRoot, base), { withFileTypes: true });
    } catch {
      continue;
    }
    for (const entry of entries) {
      if (entry.isDirectory()) dirs.push(join(base, entry.name));
    }
  }

  const packages = [];
  for (const dir of dirs) {
    let raw;
    try {
      raw = await readFile(join(repoRoot, dir, 'package.json'), 'utf8');
    } catch {
      continue;
    }
    const pkg = JSON.parse(raw);
    if (pkg.private || !pkg.name) continue;

    const internal = [];
    for (const field of ['dependencies', 'peerDependencies']) {
      for (const [name, range] of Object.entries(pkg[field] ?? {})) {
        if (name.startsWith('@animal-island/')) internal.push({ name, range, field });
      }
    }

    packages.push({
      name: pkg.name,
      version: pkg.version,
      dir,
      internal,
    });
  }

  return packages.sort((a, b) => a.name.localeCompare(b.name));
}

/** 取一个包的 registry 元数据。404 与其它错误要分开对待。 */
async function fetchMetadata(name) {
  const res = await fetch(`${REGISTRY}/${name.replace('/', '%2f')}`, {
    headers: { accept: 'application/json', 'cache-control': 'no-cache' },
  });

  if (res.status === 404) return { state: 'missing' };
  if (!res.ok) return { state: 'error', status: res.status, body: (await res.text()).slice(0, 200) };

  const doc = await res.json();
  return {
    state: 'ok',
    versions: Object.keys(doc.versions ?? {}),
    tags: doc['dist-tags'] ?? {},
  };
}

/**
 * 检查一个包。返回 `{ level, messages }`，level 取 ok / warn / fail。
 *
 * `known` 是「哪些包真的发布了目标版本」的集合，供依赖检查用 —— 依赖检查必须
 * 在有全量结果之后做，所以分两轮。
 */
export function inspect(pkg, meta, target) {
  const problems = [];
  const warnings = [];

  if (meta.state === 'missing') {
    problems.push('registry 上不存在');
    return { problems, warnings };
  }
  if (meta.state === 'error') {
    problems.push(`查询失败 HTTP ${meta.status}${meta.body ? `：${meta.body}` : ''}`);
    return { problems, warnings };
  }

  const realVersions = meta.versions.filter((v) => v !== PLACEHOLDER);
  const placeholderOnly = meta.versions.includes(PLACEHOLDER) && realVersions.length === 0;

  if (!realVersions.includes(target)) {
    if (placeholderOnly) {
      // 这就是那次事故的形态：占位包建好了，真版本没 approve。
      problems.push(`只有 ${PLACEHOLDER} 占位包，${target} 未发布（npm i 会静默装上空壳）`);
    } else if (realVersions.length === 0) {
      problems.push(`未发布任何版本，缺 ${target}`);
    } else {
      problems.push(`缺 ${target}（已有：${realVersions.join(', ')}）`);
    }
  }

  const tagged = meta.tags[tag];
  if (tagged !== target) {
    problems.push(`dist-tag ${tag} 指向 ${tagged ?? '（未设置）'}，应为 ${target}`);
  }

  const latest = meta.tags.latest;
  if (latest === PLACEHOLDER) {
    problems.push(`dist-tag latest 指向占位包 ${PLACEHOLDER}`);
  } else if (latest && isPrerelease(latest)) {
    // npm 不允许一个包处于「没有 latest」的状态，所以从未发布过的包首发时，
    // latest 必然被创建并指向这个预发布版。这与「漏了 --tag」是两回事，靠
    // 版本数区分：只有一个真版本 = 首发，不用管；有多个还指着预发布 = 可疑。
    if (realVersions.length <= 1) {
      warnings.push(`latest 指向预发布 ${latest}（首发必然如此，正式版会覆盖）`);
    } else {
      warnings.push(
        `latest 指向预发布 ${latest}，但已有 ${realVersions.length} 个版本 —— 检查是不是发布时漏了 --tag`,
      );
    }
  }

  return { problems, warnings };
}

async function main() {
  const packages = await readPackages();
  if (packages.length === 0) {
    console.error(`[verify-publish] 在 ${repoRoot} 下没有找到要发布的包。`);
    process.exit(1);
  }

  const metas = new Map();
  await Promise.all(
    packages.map(async (pkg) => {
      metas.set(pkg.name, await fetchMetadata(pkg.name));
    }),
  );

  // 第一轮：单包自身。先算出哪些包真的发布了目标版本，供依赖检查用。
  const published = new Set();
  const results = new Map();

  for (const pkg of packages) {
    const meta = metas.get(pkg.name);
    const result = inspect(pkg, meta, pkg.version);
    results.set(pkg.name, result);
    if (meta.state === 'ok' && meta.versions.includes(pkg.version)) published.add(pkg.name);
  }

  // 第二轮：依赖。单包齐全但依赖缺版本，使用方照样装不上。
  // 这里只判断「依赖是否发布了至少一个非占位版本」，不做 semver range 匹配 ——
  // 引入一个 semver 依赖只为这件事不划算，而 `^1.0.0-alpha.0` 这类 range 在
  // 「对方有没有发布」这个问题上等价于「有没有任何非占位版本」。
  for (const pkg of packages) {
    if (!published.has(pkg.name)) continue;

    for (const dep of pkg.internal) {
      const depMeta = metas.get(dep.name);
      // 依赖不在本仓库（理论上不会有，但别因此崩掉）。
      if (!depMeta) continue;

      if (depMeta.state !== 'ok') {
        results.get(pkg.name).problems.push(
          `${dep.field} ${dep.name}@${dep.range}：registry 上不存在`,
        );
        continue;
      }

      const depReal = depMeta.versions.filter((v) => v !== PLACEHOLDER);
      if (depReal.length === 0) {
        results.get(pkg.name).problems.push(
          `${dep.field} ${dep.name}@${dep.range}：依赖只有 ${PLACEHOLDER} 占位包，装了也跑不起来`,
        );
      }
    }
  }

  const failures = [];
  const warnings = [];
  for (const pkg of packages) {
    const { problems, warnings: pkgWarnings } = results.get(pkg.name);
    for (const message of problems) failures.push({ pkg: pkg.name, message });
    for (const message of pkgWarnings) warnings.push({ pkg: pkg.name, message });
  }

  if (asJson) {
    console.log(
      JSON.stringify(
        { tag, packages: packages.map((pkg) => ({ name: pkg.name, expected: pkg.version })), failures, warnings },
        null,
        2,
      ),
    );
    process.exit(failures.length > 0 ? 1 : 0);
  }

  for (const pkg of packages) {
    const { problems, warnings: pkgWarnings } = results.get(pkg.name);
    if (problems.length > 0) {
      console.log(`✗ ${pkg.name}@${pkg.version}`);
      for (const message of problems) console.log(`    ${message}`);
    } else if (pkgWarnings.length > 0) {
      // 详情留到下面的聚合里：同一个警告通常命中全部包，逐行展开只会淹没重点。
      console.log(`⚠ ${pkg.name}@${pkg.version}  (${pkgWarnings.length} 条提醒)`);
    } else {
      console.log(`✓ ${pkg.name}@${pkg.version}`);
    }
  }

  if (warnings.length > 0) {
    // 按消息文本聚合：12 个包共有的问题应该显示成一行，而不是十二行。
    const grouped = new Map();
    for (const item of warnings) {
      const list = grouped.get(item.message) ?? [];
      list.push(item.pkg);
      grouped.set(item.message, list);
    }

    console.log(`\n[verify-publish] ${warnings.length} 条提醒（不阻塞）：`);
    for (const [message, pkgs] of grouped) {
      const where =
        pkgs.length === packages.length
          ? `全部 ${pkgs.length} 个包`
          : `${pkgs.length} 个包（${pkgs.map((n) => n.replace('@animal-island/', '')).join(', ')}）`;
      console.log(`  - ${where}：${message}`);
    }
  }

  if (failures.length > 0) {
    console.error(`\n[verify-publish] ${failures.length} 个问题，${tag} 发布不完整。`);
    // 只给「自身版本缺失」的包出重发命令，并按依赖顺序排 —— 先发 core 再发
    // 依赖它的框架包，否则后发的那个照样装不上。
    const missingVersion = new Set(
      packages
        .filter((pkg) =>
          results
            .get(pkg.name)
            .problems.some((m) => m.includes('未发布') || m.includes('缺 ') || m.includes('registry 上不存在')),
        )
        .map((pkg) => pkg.name),
    );

    const ordered = [];
    const visited = new Set();
    const visit = (pkg) => {
      if (visited.has(pkg.name)) return;
      visited.add(pkg.name);
      for (const dep of pkg.internal) {
        const next = packages.find((candidate) => candidate.name === dep.name);
        if (next && missingVersion.has(next.name)) visit(next);
      }
      if (missingVersion.has(pkg.name)) ordered.push(pkg);
    };
    for (const pkg of packages) visit(pkg);

    if (ordered.length > 0) {
      console.error('补发（已按依赖顺序）：');
      for (const pkg of ordered) {
        console.error(`  (cd ${pkg.dir} && pnpm publish --access public --tag ${tag})`);
      }
    }
    process.exit(1);
  }

  console.log(`\n[verify-publish] ${packages.length} 个包的 ${tag} 发布完整。`);
}

// 只在直接运行时执行；被测试 import 时不该发请求。
// 用 argv 对比而不是 `import.meta.main`：后者在不同 Node 版本上的可用性不一。
if (process.argv[1] && import.meta.filename === resolve(process.argv[1])) {
  await main();
}

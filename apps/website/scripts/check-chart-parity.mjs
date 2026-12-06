#!/usr/bin/env node
/**
 * Chart 示例与参考站的逐项一致性检查。
 *
 * 示例的标题、说明、id 都是照参考站 `demo/components/Chart/gallery-*.ts` 抄的。
 * 抄写会出错，参考站更新后也不会自动通知我们，所以用一个脚本把两边的
 * `example(id, title, description)` 三元组抓出来逐项比对。
 *
 * 用法：
 *     node apps/website/scripts/check-chart-parity.mjs
 *
 * 找不到参考站 checkout 时直接跳过（退出码 0）并说明原因 —— 它是一道额外的
 * 保险，不该在没有兄弟仓库的机器上卡住构建。
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SITE_ROOT = path.dirname(HERE);
const REPO_ROOT = path.dirname(path.dirname(SITE_ROOT));
const REFERENCE = path.join(path.dirname(REPO_ROOT), 'animal-island-ui', 'demo', 'components', 'Chart');
const OURS = path.join(SITE_ROOT, 'src', 'examples', 'docs', 'chart');

if (!fs.existsSync(REFERENCE)) {
  console.log(`[chart-parity] 跳过：找不到参考站 ${path.relative(process.cwd(), REFERENCE)}`);
  process.exit(0);
}

/**
 * 抓 `example('id', 'title', '说明', …)` 三元组，按它所属的类型分组。
 *
 * 类型取自 `  column: [` 这样的键。两边的缩进不同（参考站 4 空格、我们 2 空格），
 * 所以用 `\s{0,4}`；`polygons: [` 之类的深层键缩进更多，不会被误认。
 */
function extractGrouped(file) {
  const groups = {};
  let current = null;
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    const type = /^\s{0,4}([a-z]+):\s*\[/.exec(line);
    if (type) current = type[1];
    const ex = /example\(\s*'([^']+)',\s*'([^']+)',\s*'([^']+)'/.exec(line);
    if (ex && current) (groups[current] ??= []).push({ id: ex[1], title: ex[2], desc: ex[3] });
  }
  return groups;
}

const read = (...parts) => Object.assign({}, ...parts.map((p) => extractGrouped(path.join(...p))));

const reference = read(
  [REFERENCE, 'gallery-cartesian.ts'],
  [REFERENCE, 'gallery-polar.ts'],
  [REFERENCE, 'gallery-specialty.ts'],
);
const ours = read(
  [OURS, 'cartesian.ts'],
  [OURS, 'polar.ts'],
  [OURS, 'specialty.ts'],
);

const problems = [];
let total = 0;

for (const type of [...new Set([...Object.keys(reference), ...Object.keys(ours)])].sort()) {
  const a = reference[type] ?? [];
  const b = ours[type] ?? [];
  total += a.length;

  if (a.length !== b.length) {
    problems.push(`${type}: 参考站 ${a.length} 组，我们 ${b.length} 组`);
    continue;
  }
  for (let i = 0; i < a.length; i++) {
    const [x, y] = [a[i], b[i]];
    if (x.id !== y.id || x.title !== y.title || x.desc !== y.desc) {
      problems.push(`${type}[${i}]\n    参考站: ${JSON.stringify(x)}\n    我们:   ${JSON.stringify(y)}`);
    }
  }
}

// K 线行情示例是独立文件，单独比标题与交易日数量。
const candleFirst = (file) => {
  const src = fs.readFileSync(file, 'utf8');
  const ex = /example\(\s*'([^']+)',\s*'([^']+)',\s*'([^']+)'/.exec(src);
  const sessions = (src.match(/\{ name: '\d\d\/\d\d'/g) ?? []).length;
  return { id: ex?.[1], title: ex?.[2], desc: ex?.[3], sessions };
};
const refCandle = candleFirst(path.join(REFERENCE, 'candle-market.ts'));
const ourCandle = candleFirst(path.join(OURS, 'candle-market.ts'));
if (
  refCandle.id !== ourCandle.id ||
  refCandle.title !== ourCandle.title ||
  refCandle.desc !== ourCandle.desc
) {
  problems.push(`candle 行情示例不一致\n    参考站: ${JSON.stringify(refCandle)}\n    我们:   ${JSON.stringify(ourCandle)}`);
}
if (refCandle.sessions !== ourCandle.sessions) {
  problems.push(`candle 交易日 ${refCandle.sessions} vs ${ourCandle.sessions}`);
}

if (problems.length) {
  console.error('[chart-parity] 与参考站不一致：');
  for (const p of problems) console.error('  ✗ ' + p);
  process.exit(1);
}

console.log(
  `[chart-parity] ${Object.keys(reference).length} 个类型、${total} 组示例的 id / 标题 / 说明一致；K 线 ${ourCandle.sessions} 个交易日`,
);

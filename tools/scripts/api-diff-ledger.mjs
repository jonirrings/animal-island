#!/usr/bin/env node
/**
 * 43 组件 API 差异台账（PORTING-PLAN 附录 B 末尾的要求）。
 *
 * 比对两版 `XxxProps` 接口里显式声明的字段，产出一份字段级台账：
 * 哪些 prop 只有 React 有、哪些只有 Vue 有、哪些两边都有。
 *
 * 口径（写进产物，避免被当成完整语义比对）：
 *   - 只解析组件文件里 `export interface XxxProps { ... }` 的顶层字段；
 *   - 不展开 `extends` 继承（两边各自的 HTMLAttributes 基类差异不进入台账）；
 *   - 不比对默认值、联合类型取值与运行语义，这些要按 §4.4 逐组件裁决。
 *
 * 用法：node tools/scripts/api-diff-ledger.mjs [--check]
 *   无参数：写 docs/API-DIFF-LEDGER.md
 *   --check：只比对产物是否最新，不写盘
 */

import { access, readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const repoRoot = join(import.meta.dirname, '..', '..');
const parentRoot = join(repoRoot, '..');
const REACT_DIR = join(parentRoot, 'animal-island-ui', 'src', 'components');
const VUE_DIR = join(parentRoot, 'animal-island-vue', 'src', 'components');
const OUTPUT = join(repoRoot, 'docs', 'API-DIFF-LEDGER.md');

/** 去注释，保留字符串内容（字段类型里可能出现 URL）。 */
function stripComments(source) {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');
}

/** 从源码里取出指定接口的花括号块。 */
function extractPropsBlock(source, interfaceName) {
  const clean = stripComments(source);
  const header = new RegExp(`export\\s+interface\\s+${interfaceName}\\b[^{]*\\{`);
  const match = header.exec(clean);
  if (!match) return null;

  let depth = 1;
  let index = match.index + match[0].length;
  const start = index;
  for (; index < clean.length && depth > 0; index += 1) {
    if (clean[index] === '{') depth += 1;
    else if (clean[index] === '}') depth -= 1;
  }
  return clean.slice(start, index - 1);
}

/**
 * 取接口顶层字段名。
 *
 * 逐字符扫描而不是按行：联合类型与对象字面量会跨行，按行正则会漏字段或把
 * 嵌套属性当成顶层属性。只在 `(`/`[`/`{`/`<` 深度都为 0 时认标识符。
 */
function parseTopLevelFields(block) {
  const fields = new Set();
  let depth = 0;
  let atMemberStart = true;
  let buffer = '';

  const flush = () => {
    const text = buffer.trim();
    buffer = '';
    if (!text) return;
    const match = /^([A-Za-z_$][\w$]*)\s*\??\s*:/.exec(text);
    if (match) fields.add(match[1]);
  };

  for (const char of block) {
    if ('([{<'.includes(char)) depth += 1;
    else if (')]}>'.includes(char)) depth -= 1;

    if (depth === 0 && char === ';') {
      flush();
      atMemberStart = true;
      continue;
    }

    if (atMemberStart) {
      buffer += char;
      if (!/^\s*$/.test(buffer)) atMemberStart = false;
      continue;
    }

    buffer += char;
  }

  // 最后一个成员可能没有分号。
  flush();
  return fields;
}

/** React 的 Props 可能在 <Name>.tsx 或 types.ts；Vue 在 types.ts 或 <Name>.vue。 */
async function loadProps(directory, componentName, files) {
  let sawFile = false;
  for (const file of files) {
    let source;
    try {
      source = await readFile(join(directory, componentName, file), 'utf8');
    } catch {
      continue;
    }
    sawFile = true;

    // 命令式组件（Notification）的视图组件用 <Name>ViewProps。
    for (const interfaceName of [`${componentName}Props`, `${componentName}ViewProps`]) {
      const block = extractPropsBlock(source, interfaceName);
      if (block !== null) return { fields: parseTopLevelFields(block) };
    }

    if (new RegExp(`export\\s+type\\s+${componentName}Props\\b`).test(source)) {
      return { kind: 'alias' };
    }
  }

  return { kind: sawFile ? 'no-interface' : 'missing' };
}

// 台账的源是同级 checkout 的上游两版；单独 clone 本仓时它们不存在。
for (const [label, directory] of [
  ['React', REACT_DIR],
  ['Vue', VUE_DIR],
]) {
  try {
    await access(directory);
  } catch {
    console.error(
      `[ledger] 找不到 ${label} 上游目录：${directory}\n` +
        '台账需要把 animal-island-ui 与 animal-island-vue 与本仓放在同一父目录下。',
    );
    process.exit(1);
  }
}

const reactDirs = (await readdir(REACT_DIR, { withFileTypes: true }))
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();
const vueDirs = (await readdir(VUE_DIR, { withFileTypes: true }))
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();

const allComponents = [...new Set([...reactDirs, ...vueDirs])].sort();

/**
 * 框架惯用字段：React 显式声明 children/className/style，Vue 走默认插槽与 attrs，
 * Svelte/Solid 同理。它们不构成 API 缺口，单独归类，避免把 33 个组件都算成差异。
 */
const FRAMEWORK_IDIOM = new Set(['children', 'className', 'style']);

const rows = [];
const unparsed = [];

for (const name of allComponents) {
  const react = await loadProps(REACT_DIR, name, [`${name}.tsx`, 'types.ts']);
  const vue = await loadProps(VUE_DIR, name, ['types.ts', `${name}.vue`]);

  if (react.kind) unparsed.push({ framework: 'react', name, kind: react.kind });
  if (vue.kind) unparsed.push({ framework: 'vue', name, kind: vue.kind });

  const reactFields = react.fields ?? new Set();
  const vueFields = vue.fields ?? new Set();

  const onlyReact = [...reactFields].filter((field) => !vueFields.has(field)).sort();
  const onlyVue = [...vueFields].filter((field) => !reactFields.has(field)).sort();
  const shared = [...reactFields].filter((field) => vueFields.has(field)).sort();

  const onlyReactSubstantive = onlyReact.filter((field) => !FRAMEWORK_IDIOM.has(field));
  const onlyVueSubstantive = onlyVue.filter((field) => !FRAMEWORK_IDIOM.has(field));

  rows.push({
    name,
    reactFields,
    vueFields,
    onlyReact,
    onlyVue,
    shared,
    onlyReactSubstantive,
    onlyVueSubstantive,
    onlyReactIdiom: onlyReact.filter((field) => FRAMEWORK_IDIOM.has(field)),
    onlyVueIdiom: onlyVue.filter((field) => FRAMEWORK_IDIOM.has(field)),
  });
}

const differing = rows.filter(
  (row) => row.onlyReactSubstantive.length > 0 || row.onlyVueSubstantive.length > 0,
);

function render() {
  const lines = [
    '# 43 组件 API 差异台账',
    '',
    '> 本文件由 `tools/scripts/api-diff-ledger.mjs` 生成，请勿手改。',
    '> 重新生成：`pnpm ledger`；校验：`pnpm check:ledger`。',
    '',
    '## 口径',
    '',
    '- 比对 `export interface XxxProps` 里**显式声明**的字段，React 取 `<Name>.tsx`，Vue 取 `types.ts`。',
    '- **不展开 `extends`**：两边各自的 `HTMLAttributes` 基类差异不进入本表。',
    '- **不比对默认值、联合类型取值与运行语义**。这些要按 PORTING-PLAN §4.4 逐组件裁决，',
    '  结论写进对应契约文件的 `decision` 字段。',
    '- 字段名按大小写严格比较：`title` 与 `Title` 视为不同字段。',
    '- `children` / `className` / `style` 在 React 侧显式声明、Vue 侧走插槽与 attrs，',
    '  属框架惯用法，单列为「框架惯用」，不计入实质差异。',
    '',
    `## 汇总（${rows.length} 个组件，${differing.length} 个存在实质字段差异）`,
    '',
    '| 组件 | React | Vue | 仅 React | 仅 Vue |',
    '| --- | --- | --- | --- | --- |',
  ];

  const fieldList = (fields) =>
    fields.length > 0 ? fields.map((f) => `\`${f}\``).join('、') : '—';

  for (const row of rows) {
    lines.push(
      `| ${row.name} | ${row.reactFields.size} | ${row.vueFields.size} | ` +
        `${fieldList(row.onlyReactSubstantive)} | ${fieldList(row.onlyVueSubstantive)} |`,
    );
  }

  lines.push('', '## 差异明细', '');

  if (differing.length === 0) {
    lines.push('_字段集合完全一致。_');
  } else {
    for (const row of differing) {
      const list = (fields) => (fields.length > 0 ? fields.map((f) => `\`${f}\``).join('、') : '—');
      lines.push(`### ${row.name}`, '');
      lines.push(`- 共有：${list(row.shared)}`);
      lines.push(`- 仅 React（需裁决）：${list(row.onlyReactSubstantive)}`);
      lines.push(`- 仅 Vue（需裁决）：${list(row.onlyVueSubstantive)}`);
      if (row.onlyReactIdiom.length > 0 || row.onlyVueIdiom.length > 0) {
        lines.push(
          `- 框架惯用（不计入差异）：仅 React ${list(row.onlyReactIdiom)}；仅 Vue ${list(row.onlyVueIdiom)}`,
        );
      }
      lines.push('');
    }
  }

  lines.push('## 未进入字段比对的组件', '');
  if (unparsed.length === 0) {
    lines.push('_无。_');
  } else {
    const reasons = {
      missing: '该框架没有这个组件（Vue 版缺 Scrollbar）',
      alias: 'Props 是 type 别名（如 `type TimeProps = HTMLAttributes`），无法逐字段解析',
      'no-interface': '没有 `XxxProps` 接口（命令式 API 或接口名不同），需人工补录',
    };
    for (const entry of unparsed) {
      lines.push(`- \`${entry.framework}/${entry.name}\`：${reasons[entry.kind]}`);
    }
  }
  lines.push('');

  return lines.join('\n');
}

const content = render();

if (process.argv.includes('--check')) {
  let actual = null;
  try {
    actual = await readFile(OUTPUT, 'utf8');
  } catch {
    actual = null;
  }
  if (actual !== content) {
    console.error('[ledger] docs/API-DIFF-LEDGER.md 与源码不同步，运行 `pnpm ledger` 重新生成。');
    process.exit(1);
  }
  console.log('[ledger] 台账已同步。');
} else {
  await writeFile(OUTPUT, content, 'utf8');
  console.log(
    `[ledger] 已写入 docs/API-DIFF-LEDGER.md（${rows.length} 个组件，${differing.length} 个有字段差异）`,
  );
  if (unparsed.length > 0) {
    console.error(
      `[ledger] 有 ${unparsed.length} 个组件未进入字段比对：${unparsed
        .map((entry) => `${entry.framework}/${entry.name}(${entry.kind})`)
        .join(', ')}`,
    );
  }
}

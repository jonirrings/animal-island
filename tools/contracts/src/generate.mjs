/**
 * 契约 → 生成物。
 *
 * 生成四份文件：
 *   1. packages/messages/src/types.ts       Messages 接口
 *   2. packages/messages/src/zh-CN.ts       默认中文表
 *   3. tools/contracts/generated/contracts.json  测试白名单与导出对齐检查的输入
 *   4. docs/CONTRACTS.md                    文档表
 *
 * 全部按「先渲染成字符串、再与磁盘比对」的方式工作，因此 --check 不需要临时文件。
 */

const BANNER = [
  '// 本文件由 @animal-island/contracts 生成，请勿手改。',
  '// 源：tools/contracts/contracts/*.ts',
  '// 重新生成：pnpm --filter @animal-island/contracts generate',
].join('\n');

const INDENT = '  ';

function quote(value) {
  // 单引号字符串，转义内部单引号与反斜杠。
  return `'${value.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
}

/** 对象键：合法标识符直接写，kebab-case（如 no-data）要加引号。 */
function propertyKey(name) {
  return /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(name) ? name : quote(name);
}

/**
 * 转义 Markdown 表格单元格。
 *
 * 两个必须处理的字符：
 *   `|`  会被当成列分隔符 —— union 类型（`'small' | 'middle'`）会让整张表错列。
 *        GFM 规定表格里的 `\|` 即便在内联代码中也解析为字面 `|`，
 *        所以反引号保护不了它，必须显式转义。
 *   `\n` 会被当成行结束 —— 多段说明（decision.reason）会把表格切断。
 *        压成空格，语义不变。
 */
function escapeCell(value) {
  return String(value).replace(/\r?\n+/g, ' ').replace(/\|/g, '\\|');
}

function sortedEntries(object) {
  return Object.entries(object).sort(([a], [b]) => a.localeCompare(b));
}

/** 无文案的组件用 Record<string, never>，避免 {} 在 TS 里过宽。 */
function renderTypeBody(contract) {
  const messages = contract.messages ?? {};
  const entries = sortedEntries(messages);
  const key = propertyKey(contract.name);
  if (entries.length === 0) return `${INDENT}${key}: Record<string, never>;`;

  const lines = [`${INDENT}${key}: {`];
  for (const [key] of entries) {
    lines.push(`${INDENT}${INDENT}${key}: string;`);
  }
  lines.push(`${INDENT}};`);
  return lines.join('\n');
}

export function renderTypes(contracts) {
  const lines = [
    BANNER,
    '',
    '/**',
    ' * 全部组件的内置文案键。键名带组件命名空间，P0 后冻结：（§6.6）',
    ' * 只能追加，不能重命名或改变含义。',
    ' */',
    'export interface Messages {',
    ...contracts.map(renderTypeBody),
    '}',
    '',
    '/** 逐层可选的覆盖类型，供 LocaleProvider 与组件 messages prop 使用。 */',
    'export type DeepPartial<T> = {',
    `${INDENT}[K in keyof T]?: T[K] extends object ? DeepPartial<T[K]> : T[K];`,
    '};',
    '',
  ];
  return lines.join('\n');
}

function renderMessageBody(contract) {
  const messages = contract.messages ?? {};
  const entries = sortedEntries(messages);
  const key = propertyKey(contract.name);
  if (entries.length === 0) return `${INDENT}${key}: {},`;

  const lines = [`${INDENT}${key}: {`];
  for (const [key, value] of entries) {
    lines.push(`${INDENT}${INDENT}${key}: ${quote(value)},`);
  }
  lines.push(`${INDENT}},`);
  return lines.join('\n');
}

export function renderZhCN(contracts) {
  const lines = [
    BANNER,
    '',
    "import type { Messages } from './types.js';",
    '',
    '/** 默认中文文案。组件包在构建期内联它，使用方无需单独安装（§6.6）。 */',
    'export const zhCN = {',
    ...contracts.map(renderMessageBody),
    '} as const satisfies Messages;',
    '',
  ];
  return lines.join('\n');
}

export function renderWhitelist(contracts) {
  const components = {};
  for (const contract of contracts) {
    components[contract.name] = {
      level: contract.level,
      // props 与 decision 只供文档站渲染（props 表 / 裁决记录），
      // 导出对齐检查只读 components 的键与 level，多两个字段不影响它。
      props: contract.props,
      propDocs: contract.propDocs ?? {},
      parts: contract.parts,
      classNames: [...new Set(Object.values(contract.parts))],
      state: contract.state ?? {},
      // 文案键与默认中文都带上：文档站要展示「这条文案可被覆盖」。
      messages: contract.messages ?? {},
      keyboard: contract.keyboard,
      structure: contract.structure,
      decisions: contract.decision ?? [],
    };
  }

  return `${JSON.stringify(
    {
      generatedFrom: 'tools/contracts/contracts',
      components,
    },
    null,
    2,
  )}\n`;
}

function renderPartsTable(contract) {
  if (Object.keys(contract.parts).length === 0) return '_无 DOM part（headless 组件）_';
  const lines = ['| part | 类名 |', '| --- | --- |'];
  for (const [part, className] of sortedEntries(contract.parts)) {
    lines.push(`| \`${escapeCell(part)}\` | \`${escapeCell(className)}\` |`);
  }
  return lines.join('\n');
}

function renderPropsTable(contract) {
  const docs = contract.propDocs ?? {};
  const lines = ['| prop | 类型 | 说明 |', '| --- | --- | --- |'];
  for (const [prop, description] of sortedEntries(contract.props)) {
    lines.push(
      `| \`${escapeCell(prop)}\` | \`${escapeCell(description)}\` | ${escapeCell(docs[prop] ?? '—')} |`,
    );
  }
  return lines.join('\n');
}

function renderStateTable(contract) {
  const state = contract.state ?? {};
  if (Object.keys(state).length === 0) return '_无状态属性_';
  const lines = ['| 状态 | DOM 表达 |', '| --- | --- |'];
  for (const [name, expressions] of sortedEntries(state)) {
    lines.push(
      `| \`${escapeCell(name)}\` | ${expressions.map((e) => `\`${escapeCell(e)}\``).join(' / ')} |`,
    );
  }
  return lines.join('\n');
}

function renderDecision(contract) {
  const decisions = contract.decision ?? [];
  if (decisions.length === 0) return '_无裁决记录_';
  const lines = ['| 主题 | 结论 | 依据 | breaking |', '| --- | --- | --- | --- |'];
  for (const entry of decisions) {
    const breaking = entry.breaking ? '**是**' : '否';
    lines.push(
      `| ${escapeCell(entry.topic)} | ${escapeCell(entry.verdict)} | ${escapeCell(entry.reason)} | ${breaking} |`,
    );
  }
  return lines.join('\n');
}

export function renderDocs(contracts) {
  const lines = [
    '# 组件契约',
    '',
    '> 本文件由 `@animal-island/contracts` 生成，请勿手改。',
    '> 源：`tools/contracts/contracts/*.ts`；重新生成：`pnpm --filter @animal-island/contracts generate`。',
    '',
    '契约是四框架唯一共享的接口（DOM 结构 + 类名 + `data-*` + 键盘行为），',
    '类名与 `data-*` 冻结后即为公共 API。',
    '',
  ];

  for (const contract of contracts) {
    lines.push(`## ${contract.name}（${contract.level}）`, '');
    lines.push(`### parts`, '', renderPartsTable(contract), '');
    lines.push(`### props`, '', renderPropsTable(contract), '');
    lines.push(`### state`, '', renderStateTable(contract), '');
    lines.push(`### keyboard`, '');
    if (contract.keyboard.length === 0) {
      lines.push('_无键盘行为（组件不接收焦点）_');
    } else {
      for (const behaviour of contract.keyboard) lines.push(`- ${behaviour}`);
    }
    lines.push('');
    const messages = sortedEntries(contract.messages ?? {});
    if (messages.length > 0) {
      lines.push(`### messages`, '');
      for (const [key, value] of messages) {
        lines.push(`- \`${contract.name}.${key}\` → ${value}`);
      }
      lines.push('');
    }
    lines.push(`### 裁决记录`, '', renderDecision(contract), '');
  }

  return lines.join('\n');
}

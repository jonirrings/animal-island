import { describe, expect, it } from 'vite-plus/test';

import { defineContract } from '../src/define.mjs';
import { renderDocs } from '../src/generate.mjs';

/**
 * 生成的 Markdown 表格必须始终是合法表格。
 *
 * 两次真实事故：
 *   1. union 类型的 prop（`'small' | 'middle'`）里的 `|` 被当成列分隔符，整张表错列；
 *   2. decision.reason 里的换行把表格切断成两段。
 * 反引号保护不了 `|` —— GFM 的表格解析先于内联代码，必须写成 `\|`。
 */

/** 按「未转义的 |」切分一行，返回单元格数组（不含首尾空段）。 */
function cells(line) {
  const parts = [];
  let buffer = '';
  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if (char === '\\' && line[i + 1] === '|') {
      buffer += '|';
      i += 1;
      continue;
    }
    if (char === '|') {
      parts.push(buffer);
      buffer = '';
      continue;
    }
    buffer += char;
  }
  parts.push(buffer);
  return parts.slice(1, -1);
}

/** 逐张表检查列数一致，返回异常明细。 */
function brokenTables(markdown) {
  const problems = [];
  let expected = null;

  for (const [index, line] of markdown.split('\n').entries()) {
    if (!line.trim().startsWith('|')) {
      expected = null;
      continue;
    }
    const count = cells(line).length;
    if (expected === null) expected = count;
    else if (count !== expected) {
      problems.push({ line: index + 1, count, expected, text: line.slice(0, 80) });
    }
  }

  return problems;
}

const contract = defineContract({
  name: 'demo',
  level: 'L1',
  parts: { root: 'animal-demo', label: 'animal-demo__label' },
  props: {
    size: "'small' | 'middle' | 'large' = 'middle'",
    type: "'a' | 'b'",
  },
  state: { open: ['data-state=open', 'data-state=closed'] },
  keyboard: ['Enter toggles'],
  structure: { root: ['label'] },
  decisions: [],
  decision: [
    {
      topic: '多行说明',
      verdict: '压成一行',
      reason: '第一段。\n第二段含 union：`a | b`，还有 `\\|` 这种已经转义过的写法。',
    },
  ],
});

describe('renderDocs 的表格', () => {
  const markdown = renderDocs([contract]);

  it('所有表格列数一致', () => {
    expect(brokenTables(markdown)).toEqual([]);
  });

  it('union 类型的 | 被转义', () => {
    expect(markdown).toContain("`'small' \\| 'middle' \\| 'large' = 'middle'`");
  });

  it('换行被压成空格，表格不被截断', () => {
    expect(markdown).toContain('第一段。 第二段含 union');
    // 裁决记录应当是单行
    const decisionLines = markdown.split('\n').filter((line) => line.includes('压成一行'));
    expect(decisionLines).toHaveLength(1);
  });

  it('state 的多值仍用可读的分隔符', () => {
    expect(markdown).toContain('| `open` | `data-state=open` / `data-state=closed` |');
  });
});

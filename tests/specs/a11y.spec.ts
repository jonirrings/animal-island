import { expect, frameworkOf, openFixture, test } from './helpers.js';
import { analyzeA11y, formatViolations, type ViolationSummary } from './a11y-helpers.js';

/**
 * 全组件无障碍检查（PORTING-PLAN §8.4 完成定义第 4 条）。
 *
 * 每个组件一条用例，用一份「典型用法」渲染 —— 不是最小可渲染，而是真实场景：
 * 开关带 label、输入框带提示、弹层能打开。这样查出来的是用户会遇到的障碍，
 * 而不是「把 props 全删掉之后当然会缺名字」这种噪声。
 *
 * 同一份用例跑四个框架：四份实现输出同一份 DOM，无障碍问题也应该一模一样；
 * 某一框架漏写 `aria-*` 会在这里单独红出来。
 *
 * 对比度为什么不是全绿：这些配色**直接来自参考站**（`@primary-color`、
 * `@text-color-secondary`、`@bg-color` 等 token，原样照搬）。在参考站的页面上
 * 跑同一套 axe 规则能查到同样的违规，说明不是移植引入的。改它们等于改视觉，
 * 属于体验变更，需要单独决定 —— 所以这里记录成显式清单，而不是悄悄调色。
 * 清单会自己腐烂：某个问题被修掉之后，用例会因为「实际比预期少」而失败，
 * 逼着更新清单。
 */

interface Case {
  /** 组件名，同时是失败信息里的标签 */
  name: string;
  /** fixture 查询参数 */
  params: Record<string, string>;
  /**
   * 已知对比度缺口：规则 → 违规节点数。
   *
   * 只放 `color-contrast`，且每一项都来自参考站配色。任何新规则、任何超出的
   * 节点数都会失败。
   */
  knownContrastNodes?: number;
}

/**
 * 43 个组件的典型用法。
 *
 * 交互式组件刻意带上可访问名（`ariaLabel` / `placeholder` / 可见文案）——
 * 这是真实用法的最低要求，不是为了让测试通过而加的特例。
 */
const CASES: Case[] = [
  { name: 'avatar', params: { c: 'avatar', label: 'AB' }, knownContrastNodes: 1 },
  { name: 'avatar-group', params: { c: 'avatar-group', maxCount: '2' }, knownContrastNodes: 1 },
  { name: 'background', params: { c: 'background', type: 'grid' } },
  { name: 'back-top', params: { c: 'back-top', visibilityHeight: '100' } },
  { name: 'badge', params: { c: 'badge', count: '5', label: '消息' } },
  { name: 'button', params: { c: 'button' } },
  { name: 'calendar', params: { c: 'calendar' } },
  { name: 'card', params: { c: 'card' } },
  { name: 'carousel', params: { c: 'carousel' } },
  { name: 'chart', params: { c: 'chart' }, knownContrastNodes: 2 },
  { name: 'checkbox', params: { c: 'checkbox', value: 'a,c' } },
  { name: 'code-block', params: { c: 'code-block', code: '<Button>Hi</Button>' } },
  { name: 'collapse', params: { c: 'collapse' } },
  { name: 'countdown', params: { c: 'countdown', size: 'small' } },
  { name: 'count-up', params: { c: 'count-up' } },
  { name: 'cursor', params: { c: 'cursor' } },
  { name: 'date-picker', params: { c: 'date-picker', defaultValue: '2026-06-15' } },
  { name: 'divider', params: { c: 'divider' } },
  { name: 'drawer', params: { c: 'drawer', open: '1' } },
  { name: 'footer', params: { c: 'footer' }, knownContrastNodes: 1 },
  { name: 'form', params: { c: 'form' } },
  { name: 'image', params: { c: 'image' } },
  { name: 'input', params: { c: 'input', placeholder: '搜索' } },
  { name: 'loading', params: { c: 'loading' } },
  { name: 'modal', params: { c: 'modal' } },
  { name: 'no-data', params: { c: 'no-data' } },
  { name: 'notification', params: { c: 'notification', message: '保存成功' } },
  { name: 'pagination', params: { c: 'pagination' }, knownContrastNodes: 1 },
  { name: 'progress', params: { c: 'progress', percent: '42' } },
  { name: 'radio', params: { c: 'radio' } },
  { name: 'rate', params: { c: 'rate', value: '3' } },
  { name: 'scrollbar', params: { c: 'scrollbar' } },
  { name: 'select', params: { c: 'select', ariaLabel: '选择岛屿' }, knownContrastNodes: 1 },
  { name: 'skeleton', params: { c: 'skeleton' } },
  { name: 'switch', params: { c: 'switch' } },
  { name: 'table', params: { c: 'table' } },
  { name: 'tabs', params: { c: 'tabs' }, knownContrastNodes: 2 },
  { name: 'tag', params: { c: 'tag', label: '标签' }, knownContrastNodes: 1 },
  { name: 'time', params: { c: 'time' }, knownContrastNodes: 2 },
  { name: 'time-picker', params: { c: 'time-picker', ariaLabel: '选择时间' }, knownContrastNodes: 1 },
  { name: 'title', params: { c: 'title', label: '章节' }, knownContrastNodes: 1 },
  { name: 'tooltip', params: { c: 'tooltip' } },
  { name: 'typewriter', params: { c: 'typewriter', noAutoPlay: '1' } },
  { name: 'upload', params: { c: 'upload' }, knownContrastNodes: 1 },
];

/** 把违规节点数按规则汇总。 */
function countByRule(violations: ViolationSummary[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const violation of violations) {
    counts[violation.id] = (counts[violation.id] ?? 0) + violation.nodes.length;
  }
  return counts;
}

test.describe('a11y 无障碍检查', () => {
  for (const item of CASES) {
    test(`${item.name}：无 axe 违规`, async ({ page }, testInfo) => {
      const fw = frameworkOf(testInfo);
      await openFixture(page, fw, item.params);
      // 交互组件挂载后可能有一帧的过渡（弹层、下拉），等稳定再扫
      await page.waitForTimeout(200);

      const violations = await analyzeA11y(page);
      const counts = countByRule(violations);
      const label = `${fw}/${item.name}`;
      const known = item.knownContrastNodes ?? 0;
      const actualContrast = counts['color-contrast'] ?? 0;

      // 1. 清单外的规则一律不允许
      const unexpected = violations.filter((violation) => violation.id !== 'color-contrast');
      expect(
        unexpected,
        formatViolations(label, unexpected),
      ).toEqual([]);

      // 2. 对比度：已知数量允许，多一个就失败
      expect(
        actualContrast,
        actualContrast > known
          ? `${formatViolations(
              `${label}（对比度新增 ${actualContrast - known} 个）`,
              violations.filter((violation) => violation.id === 'color-contrast'),
            )}`
          : '',
      ).toBeLessThanOrEqual(known);

      // 3. 清单不能腐烂：问题被修好了就要求删掉这条，避免豁免长期挂着
      if (known > 0 && actualContrast < known) {
        throw new Error(
          `[a11y:${label}] 已知对比度缺口是 ${known} 个，实际只有 ${actualContrast} 个。` +
            `\n若这些配色已经修好，请把该组件从 KNOWN_CONTRAST 里删掉（或调小数量）。`,
        );
      }
    });
  }
});

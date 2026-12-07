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
 * 对比度：全绿。2026-12-07 调整过一轮配色 token。原本照搬参考站时这里有
 * 15 处不达标（在参考站页面上跑同一套规则同样能复现，所以不是移植引入的），
 * 当时按组件记成 `knownContrastNodes` 清单并带双向防腐。产品确认后统一压深了
 * 配色，清单随之清空 —— 防腐机制逼着做了这一步，没有留下过期的豁免。
 *
 * 若将来因为加新组件或新状态又出现对比度缺口，请恢复同样的模式：显式列在
 * 用例里 + 双向防腐，而不是放宽规则或整体关掉 `color-contrast`。
 */

interface Case {
  /** 组件名，同时是失败信息里的标签 */
  name: string;
  /** fixture 查询参数 */
  params: Record<string, string>;
  /**
   * 已知对比度缺口：违规节点数。
   *
   * 保持字段是为了在「暂时不能改配色」时仍能记录——但必须带上数量，两条断言
   * （多出即失败、少于此数也失败）会防止清单腐烂。当前全部为 0/缺省。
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
  { name: 'avatar', params: { c: 'avatar', label: 'AB' } },
  { name: 'avatar-group', params: { c: 'avatar-group', maxCount: '2' } },
  { name: 'background', params: { c: 'background', type: 'grid' } },
  { name: 'back-top', params: { c: 'back-top', visibilityHeight: '100' } },
  { name: 'badge', params: { c: 'badge', count: '5', label: '消息' } },
  { name: 'button', params: { c: 'button' } },
  { name: 'calendar', params: { c: 'calendar' } },
  { name: 'card', params: { c: 'card' } },
  { name: 'carousel', params: { c: 'carousel' } },
  { name: 'chart', params: { c: 'chart' } },
  { name: 'checkbox', params: { c: 'checkbox', value: 'a,c' } },
  { name: 'code-block', params: { c: 'code-block', code: '<Button>Hi</Button>' } },
  { name: 'collapse', params: { c: 'collapse' } },
  { name: 'countdown', params: { c: 'countdown', size: 'small' } },
  { name: 'count-up', params: { c: 'count-up' } },
  { name: 'cursor', params: { c: 'cursor' } },
  { name: 'date-picker', params: { c: 'date-picker', defaultValue: '2026-06-15' } },
  { name: 'divider', params: { c: 'divider' } },
  { name: 'drawer', params: { c: 'drawer', open: '1' } },
  { name: 'footer', params: { c: 'footer' } },
  { name: 'form', params: { c: 'form' } },
  { name: 'image', params: { c: 'image' } },
  { name: 'input', params: { c: 'input', placeholder: '搜索' } },
  { name: 'loading', params: { c: 'loading' } },
  { name: 'modal', params: { c: 'modal' } },
  { name: 'no-data', params: { c: 'no-data' } },
  { name: 'notification', params: { c: 'notification', message: '保存成功' } },
  { name: 'pagination', params: { c: 'pagination' } },
  { name: 'progress', params: { c: 'progress', percent: '42' } },
  { name: 'radio', params: { c: 'radio' } },
  { name: 'rate', params: { c: 'rate', value: '3' } },
  { name: 'scrollbar', params: { c: 'scrollbar' } },
  { name: 'select', params: { c: 'select', ariaLabel: '选择岛屿' } },
  { name: 'skeleton', params: { c: 'skeleton' } },
  { name: 'switch', params: { c: 'switch' } },
  { name: 'table', params: { c: 'table' } },
  { name: 'tabs', params: { c: 'tabs' } },
  { name: 'tag', params: { c: 'tag', label: '标签' } },
  { name: 'time', params: { c: 'time' } },
  { name: 'time-picker', params: { c: 'time-picker', ariaLabel: '选择时间' } },
  { name: 'title', params: { c: 'title', label: '章节' } },
  { name: 'tooltip', params: { c: 'tooltip' } },
  { name: 'typewriter', params: { c: 'typewriter', noAutoPlay: '1' } },
  { name: 'upload', params: { c: 'upload' } },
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

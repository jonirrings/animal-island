import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';

/**
 * 无障碍检查的公共工具（PORTING-PLAN §8.4 完成定义第 4 条）。
 *
 * 为什么在 Playwright 里跑而不是像前身那样在 jsdom 里跑 axe：
 *
 * jsdom 不做布局、不解析 CSS，`color-contrast` 这类规则永远得关掉 —— 前身的
 * a11y 测试就因此关掉了它，而对比度恰恰是这套海岛配色最容易出问题的地方
 * （浅米底 + 半透明描边）。这里跑在真实 Chromium 上、样式也真的加载了，
 * 于是 `color-contrast` 可以保留，而且默认开启。
 *
 * 四框架各跑一遍是顺带的收益：四份实现输出同一份 DOM，无障碍问题也应该
 * 一致；某一框架漏写 `aria-*` 会在这里单独红出来。
 */

/**
 * 单组件页面不构成完整文档，这些页面级规则没有意义。
 *
 * 与「组件无障碍」无关的三类：
 *   - `landmark-one-main` / `region` / `bypass`：要求整页有 main、有跳转链接；
 *   - `page-has-heading-one` / `document-title` / `html-has-lang`：整页元信息，
 *     由站点负责，不在组件职责内（页面确实有 title 与 lang，但断言它们等于
 *     在测 fixture 的 HTML 模板）。
 *
 * 刻意**没有**关掉 `color-contrast` —— 见文件头。若某个组件确实需要豁免，
 * 写在该组件的用例里并说明原因，不要扩大这里的全局豁免。
 */
const DISABLED_RULES = [
  'landmark-one-main',
  'page-has-heading-one',
  'region',
  'bypass',
  'document-title',
  'html-has-lang',
  'html-lang-valid',
  'meta-viewport',
] as const;

/** WCAG 2.1 A + AA。与参考站的 a11y 口径一致。 */
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

export interface ViolationSummary {
  id: string;
  impact: string | null;
  help: string;
  nodes: { target: string; html: string }[];
}

/**
 * 跑 axe 并把结果整理成可读结构。
 *
 * 返回 `violations` 而不是直接断言，是为了让调用方决定断言口径（例如
 * 已知豁免清单的过滤）。格式化在这里做，失败信息才不会只剩一句
 * "expected 0, received 1"。
 */
export async function analyzeA11y(
  page: Page,
  options: { include?: string; exclude?: string[] } = {},
): Promise<ViolationSummary[]> {
  let builder = new AxeBuilder({ page }).withTags(TAGS).disableRules([...DISABLED_RULES]);

  if (options.include) builder = builder.include(options.include);
  for (const selector of options.exclude ?? []) builder = builder.exclude(selector);

  const results = await builder.analyze();

  return results.violations.map((violation) => ({
    id: violation.id,
    impact: violation.impact ?? null,
    help: violation.help,
    nodes: violation.nodes.slice(0, 5).map((node) => ({
      target: node.target.join(' '),
      // 截断：一条违规的 html 可能包含整棵子树，日志会失控
      html: node.html.length > 240 ? `${node.html.slice(0, 240)}…` : node.html,
    })),
  }));
}

/** 把违规列表格式化成多行字符串，断言失败时一眼能定位到规则与节点。 */
export function formatViolations(label: string, violations: ViolationSummary[]): string {
  if (violations.length === 0) return `[a11y:${label}] (no violations)`;
  const lines = violations.map((violation) => {
    const head = `  - [${violation.impact ?? 'unknown'}] ${violation.id}: ${violation.help}`;
    const nodes = violation.nodes.map(
      (node) => `      target: ${node.target}\n      html:   ${node.html}`,
    );
    return [head, ...nodes].join('\n');
  });
  return `[a11y:${label}] ${violations.length} violation(s):\n${lines.join('\n')}`;
}

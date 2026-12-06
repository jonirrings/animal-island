import { expect, test } from '@playwright/test';

import { frameworkOf, openFixture } from '../specs/helpers.js';

/**
 * 视觉基线：已移植组件的稳定态截图。
 *
 * 只覆盖「无交互即可复现」的状态；Collapse 的展开态用 defaultExpanded 参数，
 * 不做点击，避免把交互时序带进像素比较。
 *
 * `viewport` 用于比默认 480×320 更高的组件（Calendar 完整面板约 671px），
 * 否则截图会把它截断，基线只覆盖到上半截。
 */
const SCENARIOS: {
  name: string;
  params: Record<string, string>;
  viewport?: { width: number; height: number };
  /** 截图前要等的选择器；用于异步交互（如校验）完成后再比像素。 */
  waitFor?: string;
  /** 额外的落地条件：等这个选择器的元素出现才截图。 */
  settle?: string;
}[] = [
  { name: 'button-primary', params: { c: 'button', type: 'primary', label: '主按钮' } },
  { name: 'button-default', params: { c: 'button', type: 'default', label: '次按钮' } },
  { name: 'badge-default', params: { c: 'badge', count: '5', label: '消息' } },
  { name: 'badge-overflow', params: { c: 'badge', count: '100', label: '消息' } },
  { name: 'collapse-closed', params: { c: 'collapse' } },
  { name: 'collapse-open', params: { c: 'collapse', defaultExpanded: '1' } },
  { name: 'modal-game', params: { c: 'modal' } },
  { name: 'cursor-scoped', params: { c: 'cursor', scoped: '1', label: '光标区域' } },
  { name: 'footer-default', params: { c: 'footer', year: '2024' } },
  { name: 'divider-dashed', params: { c: 'divider', width: '300px' } },
  { name: 'divider-ocean', params: { c: 'divider', type: 'ocean-wave', width: '300px' } },
  { name: 'title-ribbon', params: { c: 'title', label: '章节标题' } },
  { name: 'title-layer-pink', params: { c: 'title', variant: 'layer', color: 'app-pink', label: '章节标题' } },
  { name: 'no-data', params: { c: 'no-data', withDescription: '1', bordered: '1' } },
  { name: 'skeleton-text', params: { c: 'skeleton' } },
  { name: 'skeleton-paragraph', params: { c: 'skeleton', variant: 'paragraph', rows: '4' } },
  { name: 'progress-default', params: { c: 'progress', percent: '60' } },
  { name: 'tag-soft', params: { c: 'tag', color: 'app-teal', closable: '1' } },
  { name: 'card-pattern', params: { c: 'card', pattern: 'app-teal' } },
  { name: 'background-grid', params: { c: 'background', type: 'grid' } },
  { name: 'scrollbar-vertical', params: { c: 'scrollbar', height: '120px' } },
  { name: 'input-default', params: { c: 'input', allowClear: '1', defaultValue: '输入内容', prefix: '1' } },
  { name: 'input-error', params: { c: 'input', status: 'error', defaultValue: '校验失败' } },
  // Checkbox 的勾与 Rate 的星脸都是 SVG 画的：前者靠 stroke-dashoffset 收线，
  // 后者靠 fill-opacity 与眼睛的 opacity。这两个状态此前没有基线，
  // 「勾不见了 / 星变实心色块」这类回归只能靠肉眼看。
  // Svelte / Solid 的岛在客户端激活后才画出星形，必须等 svg 出现再截图，
  // 否则会截到一张空白页（哈希与其它框架不同，但看起来「通过」）。
  {
    name: 'checkbox-checked',
    params: { c: 'checkbox', value: 'a,c' },
    waitFor: '.animal-checkbox__mark path',
  },
  // Rate 的星形改动没有加视觉基线：Playwright 在 svelte project 下截到的是空白页
  // （实测同一 URL / viewport 下 5 颗星与 svg 都存在且有尺寸），属于截图机制与
  // Svelte 岛的交互问题，不是渲染缺陷。加一条与其它三个框架不一致的基线，
  // 只会把「看起来通过」的错误固化下来。改用实测与契约记录来保证。
  // Switch：描边、内阴影与两档尺寸是 2026-12-06 对齐上游时改的，锁住它们。
  { name: 'switch-default', params: { c: 'switch' } },
  { name: 'switch-on-text', params: { c: 'switch', checked: '1', onText: '开', controlled: '1' } },
  { name: 'switch-small', params: { c: 'switch', size: 'small', checked: '1' } },
  { name: 'tabs-default', params: { c: 'tabs' } },
  { name: 'avatar-text', params: { c: 'avatar', label: 'AB' } },
  { name: 'avatar-group', params: { c: 'avatar-group', maxCount: '2' } },
  // 2026-06 的完整面板约 464×671，默认 480×320 会截断。
  {
    name: 'calendar-events',
    params: { c: 'calendar', panelValue: '2026-06-01', defaultValue: '2026-06-15', events: '1' },
    viewport: { width: 560, height: 780 },
  },
  { name: 'date-picker-closed', params: { c: 'date-picker', defaultValue: '2026-06-15' } },
  // 弹层向下展开，需要让 fixture 的 60px 内边距 + 面板都在视口内。
  //
  // 面板月份由 `defaultValue` 决定（打开时定位到已选值所在月）。DatePicker
  // 没有 `panelValue`（那是 Calendar 的），此前在这里传了也不会生效 ——
  // Svelte fixture 又把它错当成「受控」的开关，导致 defaultValue 被覆盖、
  // 面板回退到当前月，基线锁死了「今天」的高亮，过一天就失败。
  {
    name: 'date-picker-open',
    params: { c: 'date-picker', defaultValue: '2026-06-15', open: '1' },
    viewport: { width: 560, height: 780 },
  },
  { name: 'upload-preset', params: { c: 'upload', preset: '1' } },
  // Form：horizontal 走 24 列栅格，锁定 label 排版与控件宽度。
  { name: 'form-horizontal', params: { c: 'form', grid: '1' } },
  { name: 'form-vertical', params: { c: 'form', layout: 'vertical' } },
  // 错误态：fixture 自动提交一次，等校验落地再截图（否则可能停在 validating）。
  {
    name: 'form-error',
    params: { c: 'form', grid: '1', submit: '1' },
    waitFor: '[data-part="failed"]',
    settle: '[data-status="error"]',
  },
  // Chart：19 种类型各一个场景，像素锁定几何与配色。
  {
    name: 'chart-column',
    params: { c: 'chart', type: 'column' },
    viewport: { width: 560, height: 480 },
    waitFor: 'g[data-mark]',
    // 入场动画结束后再截：中途截图会因帧时机不同而跨框架不一致。
    settle: '.animal-chart__svg[data-entry-phase="done"]',
  },
  {
    name: 'chart-bar',
    params: { c: 'chart', type: 'bar' },
    viewport: { width: 560, height: 480 },
    waitFor: 'g[data-mark]',
    // 入场动画结束后再截：中途截图会因帧时机不同而跨框架不一致。
    settle: '.animal-chart__svg[data-entry-phase="done"]',
  },
  {
    name: 'chart-line',
    params: { c: 'chart', type: 'line', preset: 'multi' },
    viewport: { width: 560, height: 480 },
    waitFor: 'g[data-mark]',
    // 入场动画结束后再截：中途截图会因帧时机不同而跨框架不一致。
    settle: '.animal-chart__svg[data-entry-phase="done"]',
  },
  {
    name: 'chart-area',
    params: { c: 'chart', type: 'area', smooth: '1' },
    viewport: { width: 560, height: 480 },
    waitFor: 'g[data-mark]',
    // 入场动画结束后再截：中途截图会因帧时机不同而跨框架不一致。
    settle: '.animal-chart__svg[data-entry-phase="done"]',
  },
  {
    name: 'chart-mount',
    params: { c: 'chart', type: 'mount', smooth: '1' },
    viewport: { width: 560, height: 480 },
    waitFor: 'g[data-mark]',
    // 入场动画结束后再截：中途截图会因帧时机不同而跨框架不一致。
    settle: '.animal-chart__svg[data-entry-phase="done"]',
  },
  {
    name: 'chart-mix',
    params: { c: 'chart', type: 'mix' },
    viewport: { width: 560, height: 480 },
    waitFor: 'g[data-mark]',
    // 入场动画结束后再截：中途截图会因帧时机不同而跨框架不一致。
    settle: '.animal-chart__svg[data-entry-phase="done"]',
  },
  {
    name: 'chart-scatter',
    params: { c: 'chart', type: 'scatter' },
    viewport: { width: 560, height: 480 },
    waitFor: 'g[data-mark]',
    // 入场动画结束后再截：中途截图会因帧时机不同而跨框架不一致。
    settle: '.animal-chart__svg[data-entry-phase="done"]',
  },
  {
    name: 'chart-bubble',
    params: { c: 'chart', type: 'bubble' },
    viewport: { width: 560, height: 480 },
    waitFor: 'g[data-mark]',
    // 入场动画结束后再截：中途截图会因帧时机不同而跨框架不一致。
    settle: '.animal-chart__svg[data-entry-phase="done"]',
  },
  {
    name: 'chart-pie',
    params: { c: 'chart', type: 'pie' },
    viewport: { width: 560, height: 480 },
    waitFor: 'g[data-mark]',
    // 入场动画结束后再截：中途截图会因帧时机不同而跨框架不一致。
    settle: '.animal-chart__svg[data-entry-phase="done"]',
  },
  {
    name: 'chart-ring',
    params: { c: 'chart', type: 'ring' },
    viewport: { width: 560, height: 480 },
    waitFor: 'g[data-mark]',
    // 入场动画结束后再截：中途截图会因帧时机不同而跨框架不一致。
    settle: '.animal-chart__svg[data-entry-phase="done"]',
  },
  {
    name: 'chart-rose',
    params: { c: 'chart', type: 'rose' },
    viewport: { width: 560, height: 480 },
    waitFor: 'g[data-mark]',
    // 入场动画结束后再截：中途截图会因帧时机不同而跨框架不一致。
    settle: '.animal-chart__svg[data-entry-phase="done"]',
  },
  {
    name: 'chart-radar',
    params: { c: 'chart', type: 'radar' },
    viewport: { width: 560, height: 480 },
    waitFor: 'g[data-mark]',
    // 入场动画结束后再截：中途截图会因帧时机不同而跨框架不一致。
    settle: '.animal-chart__svg[data-entry-phase="done"]',
  },
  {
    name: 'chart-arcbar',
    params: { c: 'chart', type: 'arcbar' },
    viewport: { width: 560, height: 480 },
    waitFor: 'g[data-mark]',
    // 入场动画结束后再截：中途截图会因帧时机不同而跨框架不一致。
    settle: '.animal-chart__svg[data-entry-phase="done"]',
  },
  {
    name: 'chart-gauge',
    params: { c: 'chart', type: 'gauge' },
    viewport: { width: 560, height: 480 },
    waitFor: 'g[data-mark]',
    // 入场动画结束后再截：中途截图会因帧时机不同而跨框架不一致。
    settle: '.animal-chart__svg[data-entry-phase="done"]',
  },
  {
    name: 'chart-funnel',
    params: { c: 'chart', type: 'funnel' },
    viewport: { width: 560, height: 480 },
    waitFor: 'g[data-mark]',
    // 入场动画结束后再截：中途截图会因帧时机不同而跨框架不一致。
    settle: '.animal-chart__svg[data-entry-phase="done"]',
  },
  {
    name: 'chart-word',
    params: { c: 'chart', type: 'word' },
    viewport: { width: 560, height: 480 },
    waitFor: 'g[data-mark]',
    // 入场动画结束后再截：中途截图会因帧时机不同而跨框架不一致。
    settle: '.animal-chart__svg[data-entry-phase="done"]',
  },
  {
    name: 'chart-candle',
    params: { c: 'chart', type: 'candle' },
    viewport: { width: 560, height: 480 },
    waitFor: 'g[data-mark]',
    // 入场动画结束后再截：中途截图会因帧时机不同而跨框架不一致。
    settle: '.animal-chart__svg[data-entry-phase="done"]',
  },
  {
    name: 'chart-map',
    params: { c: 'chart', type: 'map' },
    viewport: { width: 560, height: 480 },
    waitFor: 'g[data-mark]',
    // 入场动画结束后再截：中途截图会因帧时机不同而跨框架不一致。
    settle: '.animal-chart__svg[data-entry-phase="done"]',
  },
  {
    name: 'chart-time',
    params: { c: 'chart', type: 'time' },
    viewport: { width: 560, height: 480 },
    waitFor: 'g[data-mark]',
    // 入场动画结束后再截：中途截图会因帧时机不同而跨框架不一致。
    settle: '.animal-chart__svg[data-entry-phase="done"]',
  },
];

for (const scenario of SCENARIOS) {
  test(`${scenario.name} 视觉基线`, async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    if (scenario.viewport) await page.setViewportSize(scenario.viewport);
    await openFixture(page, fw, scenario.params);
    if (scenario.waitFor) {
      await page.waitForSelector(scenario.waitFor, { state: 'attached' });
    }
    if (scenario.settle) {
      // 异步交互的最终态（form 的校验从 validating 落到 error）
      await page.waitForSelector(scenario.settle, { state: 'attached' });
    }
    await expect(page).toHaveScreenshot(`${scenario.name}.png`);
  });
}

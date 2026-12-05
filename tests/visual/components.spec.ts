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
  { name: 'tabs-default', params: { c: 'tabs' } },
  { name: 'avatar-text', params: { c: 'avatar', label: 'AB' } },
  { name: 'avatar-group', params: { c: 'avatar-group', maxCount: '2' } },
  // 2026-06 的完整面板约 464×671，默认 480×320 会截断。
  {
    name: 'calendar-events',
    params: { c: 'calendar', defaultPanelValue: '2026-06-01', defaultValue: '2026-06-15', events: '1' },
    viewport: { width: 560, height: 780 },
  },
  { name: 'date-picker-closed', params: { c: 'date-picker', defaultValue: '2026-06-15' } },
  // 弹层向下展开，需要让 fixture 的 60px 内边距 + 面板都在视口内。
  {
    name: 'date-picker-open',
    params: { c: 'date-picker', defaultValue: '2026-06-15', defaultPanelValue: '2026-06-01', open: '1' },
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
  },
];

for (const scenario of SCENARIOS) {
  test(`${scenario.name} 视觉基线`, async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    if (scenario.viewport) await page.setViewportSize(scenario.viewport);
    await openFixture(page, fw, scenario.params);
    if (scenario.waitFor) {
      await page.waitForSelector(scenario.waitFor, { state: 'attached' });
      // help 文案出现后还有一次重渲染（validating → error）
      await page.waitForFunction(
        (selector) =>
          document.querySelector(selector) !== null &&
          document.querySelectorAll('[data-status="error"]').length > 0,
        scenario.waitFor,
      );
    }
    await expect(page).toHaveScreenshot(`${scenario.name}.png`);
  });
}

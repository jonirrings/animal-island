import { expect, test } from '@playwright/test';

import { frameworkOf, openFixture } from '../specs/helpers.js';

/**
 * 视觉基线：已移植组件的稳定态截图。
 *
 * 只覆盖「无交互即可复现」的状态；Collapse 的展开态用 defaultExpanded 参数，
 * 不做点击，避免把交互时序带进像素比较。
 */
const SCENARIOS: { name: string; params: Record<string, string> }[] = [
  { name: 'button-primary', params: { c: 'button', type: 'primary', label: '主按钮' } },
  { name: 'button-default', params: { c: 'button', type: 'default', label: '次按钮' } },
  { name: 'badge-default', params: { c: 'badge', count: '5', label: '消息' } },
  { name: 'badge-overflow', params: { c: 'badge', count: '100', label: '消息' } },
  { name: 'collapse-closed', params: { c: 'collapse' } },
  { name: 'collapse-open', params: { c: 'collapse', defaultExpanded: '1' } },
  { name: 'modal-game', params: { c: 'modal' } },
  { name: 'cursor-scoped', params: { c: 'cursor', scoped: '1', label: '光标区域' } },
];

for (const scenario of SCENARIOS) {
  test(`${scenario.name} 视觉基线`, async ({ page }, testInfo) => {
    const fw = frameworkOf(testInfo);
    await openFixture(page, fw, scenario.params);
    await expect(page).toHaveScreenshot(`${scenario.name}.png`);
  });
}

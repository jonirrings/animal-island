import { expect, test, type Page, type TestInfo } from '@playwright/test';

/**
 * 契约测试的公共工具。
 *
 * 只断言契约白名单内的东西：角色、可访问名、aria-*、类名集合、data-*、
 * 元素顺序、键盘行为（§8.3）。禁止整段 HTML 快照。
 */

export type Framework = 'react' | 'vue' | 'solid' | 'svelte';

/**
 * 取当前 project 对应的框架。
 *
 * `framework` 选项的类型由 `./playwright-options.d.ts` 通过 module augmentation 补上。
 * 它仍是可选的（`use` 是 Partial），所以这里显式报错而不是静默返回 undefined ——
 * 配置里漏写 `framework` 应当立刻失败，而不是拼出一个 `/undefined/` 地址。
 */
export function frameworkOf(testInfo: TestInfo): Framework {
  const framework = testInfo.project.use.framework;
  if (!framework) {
    throw new Error(`project ${testInfo.project.name} 没有配置 use.framework`);
  }
  return framework;
}

/** 取当前 project 的框架名，拼出 fixture 地址。 */
export function fixtureUrl(framework: Framework, params: Record<string, string> = {}): string {
  const search = new URLSearchParams(params);
  const query = search.toString();
  return `/${framework}/${query ? `?${query}` : ''}`;
}

export async function openFixture(
  page: Page,
  framework: Framework,
  params: Record<string, string> = {},
): Promise<void> {
  await page.goto(fixtureUrl(framework, params));
  // 等客户端挂载完成：三个组件都至少会渲染一个带 animal- 类名的元素。
  await page.waitForSelector('[class*="animal-"]', { state: 'attached' });
}

/** 读取元素上某个布尔型 data 属性的「存在即真」语义。 */
export async function hasDataAttr(
  page: Page,
  selector: string,
  attribute: string,
): Promise<boolean> {
  return page.locator(selector).first().evaluate((el, attr) => el.hasAttribute(attr), attribute);
}

/** 取元素的完整 class 字符串，用于「类名顺序固定」的断言。 */
export async function classOf(page: Page, selector: string): Promise<string> {
  return (await page.locator(selector).first().getAttribute('class')) ?? '';
}

export { expect, test };

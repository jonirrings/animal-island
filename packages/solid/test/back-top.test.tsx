import { describe, expect, it, vi } from 'vite-plus/test';

import { BackTop } from '../src/back-top/index.js';
import { click, flush, mount, queryPart } from './helpers.js';

/** 造一个可控的滚动容器，避免依赖 jsdom 里不可用的 layout。 */
function makeScroller(initialTop = 0): HTMLDivElement {
  const element = document.createElement('div');
  let top = initialTop;
  Object.defineProperty(element, 'scrollTop', {
    configurable: true,
    get: () => top,
    set: (value: number) => {
      top = value;
    },
  });
  return element;
}

const rootOf = (container: HTMLElement) => queryPart<HTMLButtonElement>(container, 'root')!;

/** 改滚动位置并派发 scroll，随后冲刷 Solid 的更新队列。 */
function scrollTo(element: HTMLElement, top: number): void {
  element.scrollTop = top;
  element.dispatchEvent(new Event('scroll'));
  flush();
}

describe('BackTop', () => {
  it('root 是原生 button，类名与契约一致', () => {
    const { container } = mount(() => <BackTop />);
    const root = rootOf(container);

    expect(root.tagName).toBe('BUTTON');
    expect(root.getAttribute('type')).toBe('button');
    expect(root.className).toBe('animal-back-top');
  });

  it('默认隐藏：不带 data-visible，aria-label 来自内置文案', () => {
    const element = makeScroller(0);
    const { container } = mount(() => <BackTop target={() => element} />);
    const root = rootOf(container);

    expect(root.hasAttribute('data-visible')).toBe(false);
    expect(root.getAttribute('aria-label')).toBe('返回顶部');
  });

  it('图标 part 的类名与 aria-hidden', () => {
    const { container } = mount(() => <BackTop />);
    const icon = queryPart(container, 'icon')!;

    expect(icon.getAttribute('class')).toBe('animal-back-top__icon');
    expect(icon.getAttribute('aria-hidden')).toBe('true');
  });

  it('滚动超过 visibilityHeight 后带上 data-visible，回落则移除', () => {
    const element = makeScroller(0);
    const { container } = mount(() => (
      <BackTop target={() => element} visibilityHeight={200} />
    ));
    const root = rootOf(container);

    expect(root.hasAttribute('data-visible')).toBe(false);

    scrollTo(element, 201);
    expect(root.hasAttribute('data-visible')).toBe(true);

    scrollTo(element, 100);
    expect(root.hasAttribute('data-visible')).toBe(false);
  });

  it('挂载时已经在阈值以上则立刻可见', () => {
    const element = makeScroller(500);
    const { container } = mount(() => (
      <BackTop target={() => element} visibilityHeight={400} />
    ));

    expect(rootOf(container).hasAttribute('data-visible')).toBe(true);
  });

  it('点击后滚动归零并回调 onClick', () => {
    const element = makeScroller(600);
    const onClick = vi.fn();
    const { container } = mount(() => (
      <BackTop target={() => element} duration={0} onClick={onClick} />
    ));
    const root = rootOf(container);

    click(root);

    expect(element.scrollTop).toBe(0);
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(onClick.mock.calls[0]![0]).toBeInstanceOf(MouseEvent);
  });

  it('使用方 class 追加在内置类名之后', () => {
    const { container } = mount(() => <BackTop class="mine" />);
    expect(rootOf(container).className).toBe('animal-back-top mine');
  });

  it('messages 可覆盖无障碍文案', () => {
    const { container } = mount(() => (
      <BackTop messages={{ ariaLabel: 'Back to top' }} />
    ));
    expect(rootOf(container).getAttribute('aria-label')).toBe('Back to top');
  });

  it('卸载时解绑 scroll 监听', () => {
    const element = makeScroller(0);
    const add = vi.spyOn(element, 'addEventListener');
    const remove = vi.spyOn(element, 'removeEventListener');

    const { dispose } = mount(() => (
      <BackTop target={() => element} visibilityHeight={100} />
    ));
    const listener = add.mock.calls.find(([type]) => type === 'scroll')?.[1];

    expect(listener).toBeTypeOf('function');
    dispose();
    expect(remove).toHaveBeenCalledWith('scroll', listener);

    add.mockRestore();
    remove.mockRestore();
  });
});

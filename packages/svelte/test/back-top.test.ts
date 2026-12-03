import { fireEvent, render } from '@testing-library/svelte';
import { tick } from 'svelte';
import { describe, expect, it, vi } from 'vite-plus/test';

import { BackTop } from '../src/back-top/index.js';

interface ScrollTargetStub {
  element: HTMLElement;
  scrollTo(top: number): void;
}

/**
 * 自制滚动容器：jsdom 的 scrollTop 恒为 0，用 defineProperty 换成可写值，
 * 再手动派发 scroll 事件驱动 BackTop 的可见性同步。
 */
function createScrollTarget(initialTop = 0): ScrollTargetStub {
  const element = document.createElement('div');
  let scrollTop = initialTop;

  Object.defineProperty(element, 'scrollTop', {
    configurable: true,
    get: () => scrollTop,
    set: (value: number) => {
      scrollTop = value;
    },
  });

  return {
    element,
    scrollTo(top: number) {
      scrollTop = top;
      element.dispatchEvent(new Event('scroll'));
    },
  };
}

describe('BackTop', () => {
  it('root 是原生 button，带契约类名，默认隐藏且无障碍名默认「返回顶部」', async () => {
    const { container } = render(BackTop, { props: {} });
    await tick();

    const root = container.querySelector('[data-part="root"]') as HTMLButtonElement;

    expect(root.tagName).toBe('BUTTON');
    expect(root.getAttribute('type')).toBe('button');
    expect(root.className).toBe('animal-back-top');
    expect(root.hasAttribute('data-visible')).toBe(false);
    expect(root.getAttribute('aria-label')).toBe('返回顶部');
  });

  it('icon part 使用契约类名并标记 aria-hidden', async () => {
    const { container } = render(BackTop, { props: {} });
    await tick();

    const icon = container.querySelector('[data-part="icon"]')!;

    // icon 是一个固定尺寸的 span 盒子，内部才是图标 svg：
    // 这样 part 的存在与几何不依赖图标包如何渲染内部节点。
    expect(icon.tagName.toLowerCase()).toBe('span');
    expect(icon.getAttribute('class')).toBe('animal-back-top__icon');
    expect(icon.getAttribute('aria-hidden')).toBe('true');
  });

  it('滚动超过 visibilityHeight 后带 data-visible，回落则移除', async () => {
    const target = createScrollTarget();
    const { container } = render(BackTop, {
      props: { target: () => target.element, visibilityHeight: 100 },
    });
    await tick();

    const root = container.querySelector('[data-part="root"]')!;
    expect(root.hasAttribute('data-visible')).toBe(false);

    target.scrollTo(101);
    await tick();
    expect(root.hasAttribute('data-visible')).toBe(true);

    target.scrollTo(100);
    await tick();
    expect(root.hasAttribute('data-visible')).toBe(false);
  });

  it('挂载时已在阈值以上则立刻可见', async () => {
    const target = createScrollTarget(500);
    const { container } = render(BackTop, {
      props: { target: () => target.element, visibilityHeight: 400 },
    });
    await tick();

    expect(container.querySelector('[data-part="root"]')!.hasAttribute('data-visible')).toBe(true);
  });

  it('点击后滚动位置归零并回调 onClick（duration=0）', async () => {
    const target = createScrollTarget(800);
    const onClick = vi.fn();
    const { container } = render(BackTop, {
      props: { target: () => target.element, duration: 0, onClick },
    });
    await tick();

    const root = container.querySelector('[data-part="root"]')!;
    expect(root.hasAttribute('data-visible')).toBe(true);

    await fireEvent.click(root);

    expect(target.element.scrollTop).toBe(0);
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(onClick.mock.calls[0]![0]).toBeInstanceOf(MouseEvent);
  });

  it('使用方 className 与 class 依次追加在内置类名之后', async () => {
    const { container } = render(BackTop, {
      props: { className: 'custom', class: 'klass' },
    });
    await tick();

    expect(container.querySelector('[data-part="root"]')!.className).toBe(
      'animal-back-top custom klass',
    );
  });

  it('messages 可覆盖 ariaLabel', async () => {
    const { container } = render(BackTop, {
      props: { messages: { ariaLabel: 'Back to top' } },
    });
    await tick();

    expect(container.querySelector('[data-part="root"]')!.getAttribute('aria-label')).toBe(
      'Back to top',
    );
  });

  it('卸载时解绑 scroll 监听', async () => {
    const target = createScrollTarget();
    const addSpy = vi.spyOn(target.element, 'addEventListener');
    const removeSpy = vi.spyOn(target.element, 'removeEventListener');

    const { unmount } = render(BackTop, { props: { target: () => target.element } });
    await tick();

    expect(addSpy).toHaveBeenCalledWith('scroll', expect.any(Function), { passive: true });
    const scrollHandler = addSpy.mock.calls.find(([type]) => type === 'scroll')![1];

    unmount();
    await tick();

    expect(removeSpy).toHaveBeenCalledWith('scroll', scrollHandler);
  });
});

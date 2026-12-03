import { act, fireEvent, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vite-plus/test';

import { BackTop } from '../src/back-top/index.js';

/** 造一个可控的滚动容器，避免依赖 jsdom 里不可用的 layout。 */
function makeScroller(initialTop = 0) {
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

const scroll = (element: HTMLElement) => {
  element.dispatchEvent(new Event('scroll'));
};

describe('BackTop', () => {
  it('root 是原生 button，类名与契约一致', () => {
    const { container } = render(<BackTop />);
    const root = container.querySelector('[data-part="root"]')!;

    expect(root.tagName).toBe('BUTTON');
    expect(root.getAttribute('type')).toBe('button');
    expect(root.className).toBe('animal-back-top');
  });

  it('默认隐藏：不带 data-visible，aria-label 来自内置文案', () => {
    const { container } = render(
      <BackTop target={() => makeScroller(0)} />,
    );
    const root = container.querySelector('[data-part="root"]')!;

    expect(root.hasAttribute('data-visible')).toBe(false);
    expect(root.getAttribute('aria-label')).toBe('返回顶部');
  });

  it('图标 part 的类名与 aria-hidden', () => {
    const { container } = render(<BackTop />);
    const icon = container.querySelector('[data-part="icon"]')!;

    expect(icon.getAttribute('class')).toBe('animal-back-top__icon');
    expect(icon.getAttribute('aria-hidden')).toBe('true');
  });

  it('滚动超过 visibilityHeight 后带上 data-visible', () => {
    const element = makeScroller(0);
    const { container } = render(<BackTop target={() => element} visibilityHeight={200} />);
    const root = container.querySelector('[data-part="root"]')!;

    expect(root.hasAttribute('data-visible')).toBe(false);

    act(() => {
      element.scrollTop = 201;
      scroll(element);
    });
    expect(root.hasAttribute('data-visible')).toBe(true);

    act(() => {
      element.scrollTop = 100;
      scroll(element);
    });
    expect(root.hasAttribute('data-visible')).toBe(false);
  });

  it('挂在时已经在阈值以上则立刻可见', () => {
    const element = makeScroller(500);
    const { container } = render(<BackTop target={() => element} visibilityHeight={400} />);

    expect(container.querySelector('[data-part="root"]')!.hasAttribute('data-visible')).toBe(true);
  });

  it('点击后滚动归零并回调 onClick', () => {
    const element = makeScroller(600);
    const onClick = vi.fn();
    const { container } = render(
      <BackTop target={() => element} duration={0} onClick={onClick} />,
    );

    fireEvent.click(container.querySelector('[data-part="root"]')!);

    expect(element.scrollTop).toBe(0);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('duration<=0 时直接跳转，不做动画', () => {
    const element = makeScroller(800);
    const { container } = render(<BackTop target={() => element} duration={0} />);

    fireEvent.click(container.querySelector('[data-part="root"]')!);
    expect(element.scrollTop).toBe(0);
  });

  it('使用方 className 追加在内置类名之后', () => {
    const { container } = render(<BackTop className="mine" />);
    expect(container.querySelector('[data-part="root"]')!.className).toBe('animal-back-top mine');
  });

  it('messages 可覆盖无障碍文案', () => {
    const { container } = render(<BackTop messages={{ ariaLabel: 'Back to top' }} />);
    expect(container.querySelector('[data-part="root"]')!.getAttribute('aria-label')).toBe(
      'Back to top',
    );
  });

  it('卸载时解绑 scroll 监听', () => {
    const element = makeScroller(0);
    const add = vi.spyOn(element, 'addEventListener');
    const remove = vi.spyOn(element, 'removeEventListener');

    const { unmount } = render(<BackTop target={() => element} visibilityHeight={100} />);
    const listener = add.mock.calls.find(([type]) => type === 'scroll')?.[1];

    expect(listener).toBeTypeOf('function');
    unmount();
    expect(remove).toHaveBeenCalledWith('scroll', listener);

    add.mockRestore();
    remove.mockRestore();
  });

  it('卸载时取消进行中的滚动动画', () => {
    const element = makeScroller(600);
    const cancel = vi.fn();
    // duration>0 才会走 rAF 分支；用 stub 拦住真实动画，只关心是否被取消。
    const raf = vi.spyOn(window, 'requestAnimationFrame').mockReturnValue(1);
    const caf = vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});

    const { container, unmount } = render(<BackTop target={() => element} duration={300} />);
    fireEvent.click(container.querySelector('[data-part="root"]')!);
    unmount();

    expect(raf).toHaveBeenCalled();
    expect(caf).toHaveBeenCalled();
    void cancel;

    raf.mockRestore();
    caf.mockRestore();
  });
});

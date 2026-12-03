import { describe, expect, it, vi } from 'vite-plus/test';

import {
  getScrollTop,
  isWindowTarget,
  prefersReducedMotion,
  scrollToTop,
  setScrollTop,
} from '../src/scroll.js';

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

describe('isWindowTarget', () => {
  it('识别 window', () => {
    expect(isWindowTarget(window)).toBe(true);
  });

  it('元素不是 window', () => {
    expect(isWindowTarget(makeScroller())).toBe(false);
  });
});

describe('getScrollTop / setScrollTop', () => {
  it('元素读写 scrollTop', () => {
    const element = makeScroller(120);
    expect(getScrollTop(element)).toBe(120);

    setScrollTop(element, 30);
    expect(getScrollTop(element)).toBe(30);
  });
});

describe('prefersReducedMotion', () => {
  it('跟随 matchMedia 结果', () => {
    const original = window.matchMedia;
    window.matchMedia = ((query: string) => ({
      matches: query.includes('reduce'),
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    })) as unknown as typeof window.matchMedia;

    expect(prefersReducedMotion()).toBe(true);
    window.matchMedia = original;
  });
});

describe('scrollToTop', () => {
  it('duration<=0 时同步跳到顶部并回调', () => {
    const element = makeScroller(500);
    const onDone = vi.fn();

    scrollToTop(element, { duration: 0, onDone });

    expect(element.scrollTop).toBe(0);
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('已经在顶部时直接回调，不排动画', () => {
    const element = makeScroller(0);
    const onDone = vi.fn();
    const raf = vi.spyOn(window, 'requestAnimationFrame');

    scrollToTop(element, { duration: 300, onDone });

    expect(onDone).toHaveBeenCalledTimes(1);
    expect(raf).not.toHaveBeenCalled();
    raf.mockRestore();
  });

  it('返回的取消函数会停掉 rAF', () => {
    const element = makeScroller(500);
    const raf = vi.spyOn(window, 'requestAnimationFrame').mockReturnValue(7);
    const caf = vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});

    const cancel = scrollToTop(element, { duration: 300 });
    cancel();

    expect(caf).toHaveBeenCalledWith(7);
    raf.mockRestore();
    caf.mockRestore();
  });

  it('动画逐帧把位置推向 0', () => {
    const element = makeScroller(1000);
    let callback: FrameRequestCallback | undefined;
    const raf = vi
      .spyOn(window, 'requestAnimationFrame')
      .mockImplementation((cb: FrameRequestCallback) => {
        callback = cb;
        return 1;
      });

    const now = vi.spyOn(performance, 'now').mockReturnValue(0);
    scrollToTop(element, { duration: 100 });

    // 第一帧前进一半时间：位置应严格落在 (0, 1000) 之间。
    now.mockReturnValue(50);
    callback?.(50);
    expect(element.scrollTop).toBeGreaterThan(0);
    expect(element.scrollTop).toBeLessThan(1000);

    // 末帧到 0。
    now.mockReturnValue(100);
    callback?.(100);
    expect(element.scrollTop).toBe(0);

    raf.mockRestore();
    now.mockRestore();
  });
});

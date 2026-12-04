import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';

import { pushBackground } from '../src/pushBackground.js';

function appendChild(tag: string, style = ''): HTMLElement {
  const element = document.createElement(tag);
  element.setAttribute('style', style);
  document.body.appendChild(element);
  return element;
}

describe('pushBackground', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    document.body.innerHTML = '';
  });

  afterEach(() => {
    vi.useRealTimers();
    document.body.innerHTML = '';
  });

  it('缩小普通子元素，跳过 script 与 fixed 定位', () => {
    const page = appendChild('div');
    const script = appendChild('script');
    const fixed = appendChild('div', 'position: fixed');

    const restore = pushBackground();
    vi.advanceTimersByTime(20);

    expect(page.style.transform).toBe('scale(0.94)');
    expect(page.style.borderRadius).toBe('14px');
    expect(page.style.overflow).toBe('hidden');
    expect(page.style.willChange).toBe('transform');
    expect(script.style.transform).toBe('');
    expect(fixed.style.transform).toBe('');

    restore();
  });

  it('恢复函数还原原内联样式', () => {
    const page = appendChild('div', 'transform: rotate(1deg); border-radius: 4px');

    const restore = pushBackground();
    vi.advanceTimersByTime(20);
    expect(page.style.transform).toBe('scale(0.94)');

    restore();
    // 几何属性先恢复，transition 在下一帧恢复。
    expect(page.style.transform).toBe('rotate(1deg)');
    expect(page.style.borderRadius).toBe('4px');

    vi.advanceTimersByTime(20);
    expect(page.style.transition).toBe('');
    expect(page.style.willChange).toBe('');
  });

  it('isIgnored 可以跳过调用方自己的节点', () => {
    const page = appendChild('div');
    const portal = appendChild('div');
    portal.setAttribute('data-animal-drawer-portal', '');

    const restore = pushBackground({
      isIgnored: (element) => element.hasAttribute('data-animal-drawer-portal'),
    });
    vi.advanceTimersByTime(20);

    expect(page.style.transform).toBe('scale(0.94)');
    expect(portal.style.transform).toBe('');

    restore();
  });

  it('减少动效时完全不施加', () => {
    const page = appendChild('div');

    const restore = pushBackground({ reducedMotion: true });

    expect(page.style.transform).toBe('');
    restore();
  });

  it('重复调用恢复函数是幂等的', () => {
    const page = appendChild('div', 'transform: none');

    const restore = pushBackground();
    vi.advanceTimersByTime(20);

    restore();
    page.style.transform = 'scale(2)';
    restore();

    // 第二次调用不应把元素再次改回原值（它已经被用户改过）。
    expect(page.style.transform).toBe('scale(2)');
  });

  it('可以注入 body：传 null 时是空操作', () => {
    const restore = pushBackground({ getBody: () => null });
    expect(() => restore()).not.toThrow();
  });

  it('自定义缩放与圆角', () => {
    const page = appendChild('div');

    const restore = pushBackground({ scale: 0.9, radius: 8 });
    vi.advanceTimersByTime(20);

    expect(page.style.transform).toBe('scale(0.9)');
    expect(page.style.borderRadius).toBe('8px');

    restore();
  });
});

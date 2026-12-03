import { act, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';

import { Loading } from '../src/loading/index.js';

describe('Loading', () => {
  it('snow 形态：root 类名、role 与 50 片雪花', () => {
    const { container } = render(<Loading />);
    const root = container.querySelector('[data-part="root"]')!;

    expect(root.getAttribute('role')).toBe('status');
    expect(root.className).toContain('animal-loading--snow');
    expect(container.querySelectorAll('[data-part="flake"]')).toHaveLength(50);
    expect(container.querySelector('[data-part="snow"]')).not.toBeNull();
    expect(container.querySelector('[data-part="vignette"]')).not.toBeNull();
    expect(container.querySelector('[data-part="sailboat"]')).toBeNull();
  });

  it('雪花参数是确定性的，两次渲染逐位一致', () => {
    const first = render(<Loading />);
    const second = render(<Loading />);

    const read = (root: HTMLElement) =>
      [...root.querySelectorAll('[data-part="flake"]')].map((flake) => flake.getAttribute('style'));

    expect(read(first.container)).toEqual(read(second.container));
  });

  it('circle 形态：渲染帆船且不渲染雪花', () => {
    const { container } = render(<Loading type="circle" />);
    const root = container.querySelector('[data-part="root"]')!;

    expect(root.className).toContain('animal-loading--circle');
    expect(container.querySelector('[data-part="flake"]')).toBeNull();
    expect(container.querySelector('.animal-loading__boat')).not.toBeNull();
    expect(container.querySelector('.animal-loading__wave')).not.toBeNull();
  });

  it('showBoat=false 时 circle 形态不渲染帆船', () => {
    const { container } = render(<Loading type="circle" showBoat={false} />);
    expect(container.querySelector('.animal-loading__boat')).toBeNull();
    expect(container.querySelector('[data-part="root"]')).not.toBeNull();
  });

  it('有 tip 时渲染提示，无 tip 时只留读屏文案', () => {
    const withTip = render(<Loading tip="正在加载岛屿" />);
    expect(withTip.container.querySelector('[data-part="tip"]')!.textContent).toBe('正在加载岛屿');
    expect(withTip.container.querySelector('[data-part="srOnly"]')).toBeNull();

    const withoutTip = render(<Loading />);
    expect(withoutTip.container.querySelector('[data-part="tip"]')).toBeNull();
    expect(withoutTip.container.querySelector('[data-part="srOnly"]')!.textContent).toBe('加载中');
  });

  it('active=false 且未显示过时不渲染任何节点', () => {
    const { container } = render(<Loading active={false} />);
    expect(container.querySelector('[data-part="root"]')).toBeNull();
  });

  it('zIndex 写到内联样式上', () => {
    const { container } = render(<Loading zIndex={1234} />);
    expect((container.querySelector('[data-part="root"]') as HTMLElement).style.zIndex).toBe('1234');
  });

  describe('显隐时序', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it('delay>0 时先不渲染，到点后再出现', () => {
      const { container } = render(<Loading delay={200} />);
      expect(container.querySelector('[data-part="root"]')).toBeNull();

      act(() => vi.advanceTimersByTime(200));
      expect(container.querySelector('[data-part="root"]')).not.toBeNull();
    });

    it('active 转 false 先进入 data-exiting，fadeDuration 后才卸载', () => {
      const { container, rerender } = render(<Loading fadeDuration={0.6} />);
      expect(container.querySelector('[data-part="root"]')).not.toBeNull();

      rerender(<Loading active={false} fadeDuration={0.6} />);
      const exiting = container.querySelector('[data-part="root"]')!;
      expect(exiting.hasAttribute('data-exiting')).toBe(true);

      act(() => vi.advanceTimersByTime(600));
      expect(container.querySelector('[data-part="root"]')).toBeNull();
    });

    it('circle 形态退出时挂 data-masking 而不是 data-exiting', () => {
      const { container, rerender } = render(<Loading type="circle" />);
      rerender(<Loading type="circle" active={false} />);

      const root = container.querySelector('[data-part="root"]')!;
      expect(root.hasAttribute('data-masking')).toBe(true);
      expect(root.hasAttribute('data-exiting')).toBe(false);
    });
  });
});

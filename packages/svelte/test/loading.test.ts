import { render } from '@testing-library/svelte';
import { createRawSnippet, flushSync } from 'svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';

import { Loading } from '../src/loading/index.js';

const flakeStyles = (root: HTMLElement) =>
  Array.from(root.querySelectorAll('[data-part="flake"]')).map((flake) =>
    flake.getAttribute('style'),
  );

describe('Loading', () => {
  it('snow 形态：root 类名、role 与 50 片雪花', () => {
    const { container } = render(Loading, { props: {} });
    const root = container.querySelector('[data-part="root"]')!;

    expect(root.getAttribute('role')).toBe('status');
    expect(root.className).toContain('animal-loading--snow');
    expect(container.querySelectorAll('[data-part="flake"]')).toHaveLength(50);
    expect(container.querySelector('[data-part="snow"]')).not.toBeNull();
    expect(container.querySelector('[data-part="vignette"]')).not.toBeNull();
    expect(container.querySelector('[data-part="sailboat"]')).toBeNull();
  });

  it('雪花参数是确定性的，两次渲染逐位一致', () => {
    const first = render(Loading, { props: {} });
    const second = render(Loading, { props: {} });

    expect(flakeStyles(first.container)).toEqual(flakeStyles(second.container));
  });

  it('circle 形态：渲染帆船且不渲染雪花，插画不带任何 id', () => {
    const { container } = render(Loading, { props: { type: 'circle' } });
    const root = container.querySelector('[data-part="root"]')!;
    const sailboat = container.querySelector('[data-part="sailboat"]')!;

    expect(root.className).toContain('animal-loading--circle');
    expect(container.querySelector('[data-part="flake"]')).toBeNull();
    expect(sailboat.getAttribute('class')).toBe('animal-loading__sailboat');
    expect(container.querySelector('[data-part="boat"]')).not.toBeNull();

    const wave = container.querySelector('[data-part="wave"]')!;
    expect(wave.getAttribute('style')).toContain('--animal-sailboat-wave-scroll:28.74px');
    expect(wave.querySelectorAll('path')).toHaveLength(4);
    expect(container.querySelectorAll('[id]')).toHaveLength(0);
  });

  it('showBoat=false 时 circle 形态不渲染帆船', () => {
    const { container } = render(Loading, { props: { type: 'circle', showBoat: false } });

    expect(container.querySelector('.animal-loading__boat')).toBeNull();
    expect(container.querySelector('[data-part="sailboat"]')).toBeNull();
    expect(container.querySelector('[data-part="root"]')).not.toBeNull();
  });

  it('有 tip 时渲染提示，无 tip 时只留读屏文案', () => {
    const withTip = render(Loading, { props: { tip: '正在加载岛屿' } });
    expect(withTip.container.querySelector('[data-part="tip"]')!.textContent).toBe('正在加载岛屿');
    expect(withTip.container.querySelector('[data-part="srOnly"]')).toBeNull();

    const snippet = createRawSnippet(() => ({ render: () => '<span>富文本提示</span>' }));
    const withSnippet = render(Loading, { props: { tip: snippet } });
    expect(withSnippet.container.querySelector('[data-part="tip"]')!.textContent).toBe('富文本提示');

    const withoutTip = render(Loading, { props: {} });
    expect(withoutTip.container.querySelector('[data-part="tip"]')).toBeNull();
    expect(withoutTip.container.querySelector('[data-part="srOnly"]')!.textContent).toBe('加载中');
  });

  it('active=false 且未显示过时不渲染任何节点', () => {
    const { container } = render(Loading, { props: { active: false } });

    expect(container.querySelector('[data-part="root"]')).toBeNull();
  });

  it('类名顺序：块 → 形态 → 使用方类名，zIndex 写到内联样式上', () => {
    const { container } = render(Loading, {
      props: { type: 'circle', zIndex: 1234, className: 'custom', class: 'klass' },
    });
    const root = container.querySelector('[data-part="root"]') as HTMLElement;

    expect(root.className).toBe('animal-loading animal-loading--circle custom klass');
    expect(root.style.zIndex).toBe('1234');
  });

  describe('显隐时序', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it('delay>0 时先不渲染，到点后再出现', () => {
      const { container } = render(Loading, { props: { delay: 200 } });
      flushSync();
      expect(container.querySelector('[data-part="root"]')).toBeNull();

      vi.advanceTimersByTime(200);
      flushSync();
      expect(container.querySelector('[data-part="root"]')).not.toBeNull();
    });

    it('active 转 false 先进入 data-exiting，fadeDuration 后才卸载', () => {
      const { container, rerender } = render(Loading, { props: { fadeDuration: 0.6 } });
      flushSync();
      expect(container.querySelector('[data-part="root"]')).not.toBeNull();

      rerender({ active: false, fadeDuration: 0.6 });
      flushSync();

      const exiting = container.querySelector('[data-part="root"]')!;
      expect(exiting.hasAttribute('data-exiting')).toBe(true);
      expect(exiting.getAttribute('style')).toMatch(/transition-duration:\s*0\.6s/);

      vi.advanceTimersByTime(600);
      flushSync();
      expect(container.querySelector('[data-part="root"]')).toBeNull();
    });

    it('circle 形态退出时挂 data-masking 而不是 data-exiting，并写入覆盖对角线的半径', () => {
      const { container, rerender } = render(Loading, { props: { type: 'circle' } });
      flushSync();

      rerender({ type: 'circle', active: false });
      flushSync();

      const root = container.querySelector('[data-part="root"]') as HTMLElement;
      expect(root.hasAttribute('data-masking')).toBe(true);
      expect(root.hasAttribute('data-exiting')).toBe(false);

      const inline = root.getAttribute('style') ?? '';
      expect(inline).toMatch(/--animal-loading-mask-duration:\s*0\.6s/);
      expect(inline).toMatch(/--animal-loading-mask-r:\s*\d+px/);
      expect(inline).not.toMatch(/--animal-loading-mask-r:\s*0px/);

      vi.advanceTimersByTime(600);
      flushSync();
      expect(container.querySelector('[data-part="root"]')).toBeNull();
    });
  });
});

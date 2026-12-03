import { createSignal } from 'solid-js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';

import { Loading } from '../src/loading/index.js';
import { flush, mount } from './helpers.js';

describe('Loading', () => {
  it('snow 形态：root 类名、role 与 50 片雪花', () => {
    const { container } = mount(() => <Loading />);
    const root = container.querySelector('[data-part="root"]')!;

    expect(root.getAttribute('role')).toBe('status');
    expect(root.className).toBe('animal-loading animal-loading--snow');
    expect(container.querySelectorAll('[data-part="flake"]')).toHaveLength(50);
    expect(container.querySelector('[data-part="snow"]')).not.toBeNull();
    expect(container.querySelector('[data-part="vignette"]')).not.toBeNull();
    expect(container.querySelector('[data-part="sailboat"]')).toBeNull();
  });

  it('雪花参数是确定性的，两次渲染逐位一致', () => {
    const first = mount(() => <Loading />);
    const second = mount(() => <Loading />);

    const read = (root: HTMLElement) =>
      [...root.querySelectorAll('[data-part="flake"]')].map((flake) => flake.getAttribute('style'));

    expect(read(first.container)).toEqual(read(second.container));
  });

  it('circle 形态：渲染帆船且不渲染雪花', () => {
    const { container } = mount(() => <Loading type="circle" />);
    const root = container.querySelector('[data-part="root"]')!;

    expect(root.className).toBe('animal-loading animal-loading--circle');
    expect(container.querySelector('[data-part="flake"]')).toBeNull();
    expect(container.querySelector('[data-part="sailboat"]')!.className).toBe(
      'animal-loading__sailboat',
    );
    expect(container.querySelector('[data-part="boat"]')!.getAttribute('class')).toBe(
      'animal-loading__boat',
    );
    expect(container.querySelector('[data-part="wave"]')!.getAttribute('class')).toBe(
      'animal-loading__wave',
    );
    // 四条波浪 path 直接平铺，不生成任何 id
    expect(container.querySelectorAll('[data-part="wave"] path')).toHaveLength(4);
    expect(container.querySelector('[id]')).toBeNull();
  });

  it('波浪的滚动距离由自定义属性下发', () => {
    const { container } = mount(() => <Loading type="circle" />);
    const wave = container.querySelector<SVGGElement>('[data-part="wave"]')!;

    expect(wave.style.getPropertyValue('--animal-sailboat-wave-scroll')).toBe('28.74px');
  });

  it('showBoat=false 时 circle 形态不渲染帆船', () => {
    const { container } = mount(() => <Loading type="circle" showBoat={false} />);
    expect(container.querySelector('[data-part="boat"]')).toBeNull();
    expect(container.querySelector('[data-part="root"]')).not.toBeNull();
  });

  it('有 tip 时渲染提示，无 tip 时只留读屏文案', () => {
    const withTip = mount(() => <Loading tip="正在加载岛屿" />);
    expect(withTip.container.querySelector('[data-part="tip"]')!.textContent).toBe('正在加载岛屿');
    expect(withTip.container.querySelector('[data-part="srOnly"]')).toBeNull();

    const withoutTip = mount(() => <Loading />);
    expect(withoutTip.container.querySelector('[data-part="tip"]')).toBeNull();
    expect(withoutTip.container.querySelector('[data-part="srOnly"]')!.textContent).toBe('加载中');
  });

  it('active=false 且未显示过时不渲染任何节点', () => {
    const { container } = mount(() => <Loading active={false} />);
    expect(container.querySelector('[data-part="root"]')).toBeNull();
  });

  it('zIndex 写到内联样式上', () => {
    const { container } = mount(() => <Loading zIndex={1234} />);
    expect((container.querySelector('[data-part="root"]') as HTMLElement).style.zIndex).toBe('1234');
  });

  describe('显隐时序', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it('delay>0 时先不渲染，到点后再出现', () => {
      const { container } = mount(() => <Loading delay={200} />);
      expect(container.querySelector('[data-part="root"]')).toBeNull();

      vi.advanceTimersByTime(200);
      flush();
      expect(container.querySelector('[data-part="root"]')).not.toBeNull();
    });

    it('active 转 false 先进入 data-exiting，fadeDuration 后才卸载', () => {
      const [active, setActive] = createSignal(true);
      const { container } = mount(() => <Loading active={active()} fadeDuration={0.6} />);
      expect(container.querySelector('[data-part="root"]')).not.toBeNull();

      setActive(false);
      flush();

      const exiting = container.querySelector('[data-part="root"]')!;
      expect(exiting.hasAttribute('data-exiting')).toBe(true);
      expect(exiting.hasAttribute('data-masking')).toBe(false);

      vi.advanceTimersByTime(600);
      flush();
      expect(container.querySelector('[data-part="root"]')).toBeNull();
    });

    it('circle 形态退出时挂 data-masking 而不是 data-exiting，并写入对角线半径', () => {
      const [active, setActive] = createSignal(true);
      const { container } = mount(() => <Loading type="circle" active={active()} />);

      setActive(false);
      flush();

      const root = container.querySelector<HTMLElement>('[data-part="root"]')!;
      expect(root.hasAttribute('data-masking')).toBe(true);
      expect(root.hasAttribute('data-exiting')).toBe(false);
      // jsdom 没有布局，退回 window.innerWidth / innerHeight：ceil(hypot(1024, 768) / 2) + 50
      expect(root.style.getPropertyValue('--animal-loading-mask-r')).toBe('690px');
      expect(root.style.getPropertyValue('--animal-loading-mask-duration')).toBe('0.6s');
    });

    it('淡出途中恢复 active 会取消卸载并移除 data-exiting', () => {
      const [active, setActive] = createSignal(true);
      const { container } = mount(() => <Loading active={active()} fadeDuration={0.6} />);

      setActive(false);
      flush();
      expect(container.querySelector('[data-part="root"]')!.hasAttribute('data-exiting')).toBe(true);

      setActive(true);
      flush();
      expect(container.querySelector('[data-part="root"]')!.hasAttribute('data-exiting')).toBe(false);

      vi.advanceTimersByTime(600);
      flush();
      expect(container.querySelector('[data-part="root"]')).not.toBeNull();
    });
  });
});

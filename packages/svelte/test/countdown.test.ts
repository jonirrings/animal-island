import { render } from '@testing-library/svelte';
import { createRawSnippet, flushSync, mount, unmount } from 'svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';

import { Countdown } from '../src/countdown/index.js';

const NOW = new Date('2024-01-01T00:00:00.000Z').getTime();
/** 距离 NOW 还有 seconds 秒的结束时刻 */
const at = (seconds: number) => NOW + seconds * 1_000;

const rootOf = (container: HTMLElement) =>
  container.querySelector('[data-part="root"]') as HTMLElement;
const groupOf = (container: HTMLElement) =>
  container.querySelector('[data-part="group"]') as HTMLElement;
const srOnlyOf = (container: HTMLElement) =>
  container.querySelector('[data-part="srOnly"]') as HTMLElement;

describe('Countdown', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('挂载前是等宽的 -- 占位串，挂载后才写入真实剩余时间', () => {
    const target = document.createElement('div');
    document.body.appendChild(target);

    const app = mount(Countdown, { target, props: { value: at(65) } });
    try {
      // mount 后、effect 首次 flush 前：仍是与服务端一致的占位串
      expect(target.getAttribute('role')).toBeNull();
      expect(target.innerHTML).toContain('role="timer"');
      expect(target.innerHTML).toContain('aria-live="off"');
      expect(target.innerHTML).toContain('--:--:--');

      flushSync();
      expect(target.innerHTML).toContain('00:01:05');
      expect(target.innerHTML).not.toContain('--:--:--');
    } finally {
      flushSync(() => unmount(app));
      target.remove();
    }
  });

  it('挂载后写入真实剩余时间，数字组对读屏隐藏', () => {
    const { container } = render(Countdown, { props: { value: at(65) } });
    flushSync();

    const root = rootOf(container);
    expect(root.getAttribute('role')).toBe('timer');
    expect(root.getAttribute('aria-live')).toBe('off');
    expect(root.className).toBe('animal-countdown animal-countdown--middle animal-countdown--default');

    const group = groupOf(container);
    expect(group.getAttribute('aria-hidden')).toBe('true');
    expect(container.querySelectorAll('[data-part="unit"]')).toHaveLength(3);
    expect(container.querySelectorAll('[data-part="digitCell"]')).toHaveLength(6);
    expect(container.querySelectorAll('[data-part="digitFace"]')).toHaveLength(120);
    expect(srOnlyOf(container).textContent).toBe('00:01:05');
  });

  it('每 250ms 更新剩余毫秒并触发 onChange，读屏文本随秒数变化', () => {
    const onChange = vi.fn();
    const { container } = render(Countdown, { props: { value: at(65), onChange } });
    flushSync();

    expect(onChange).toHaveBeenLastCalledWith(65_000);

    vi.advanceTimersByTime(1_000);
    flushSync();

    expect(onChange).toHaveBeenLastCalledWith(64_000);
    expect(srOnlyOf(container).textContent).toBe('00:01:04');
    // 4 次 250ms tick
    expect(onChange.mock.calls.length).toBeGreaterThanOrEqual(4);
  });

  it('归零后停表并只触发一次 onFinish', () => {
    const onFinish = vi.fn();
    const { container } = render(Countdown, { props: { value: at(1), onFinish } });
    flushSync();

    vi.advanceTimersByTime(1_000);
    flushSync();

    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(srOnlyOf(container).textContent).toBe('00:00:00');

    vi.advanceTimersByTime(5_000);
    flushSync();
    expect(onFinish).toHaveBeenCalledTimes(1);
  });

  it('format 里的字面量原样渲染，冒号与普通分隔符分开', () => {
    const { container } = render(Countdown, { props: { value: at(3_725), format: 'DD 天 HH:mm:ss' } });
    flushSync();

    expect(srOnlyOf(container).textContent).toBe('00 天 01:02:05');
    expect(container.querySelectorAll('[data-part="colon"]')).toHaveLength(2);
    expect(container.querySelectorAll('[data-part="sep"]')).toHaveLength(1);
    expect(container.querySelectorAll('[data-part="unit"]')).toHaveLength(4);
  });

  it('size / variant 走修饰符类名，bordered 走 data-*', () => {
    const { container } = render(Countdown, {
      props: {
        value: at(65),
        size: 'small',
        variant: 'island',
        bordered: true,
        className: 'custom',
        class: 'klass',
      },
    });
    const root = rootOf(container);

    expect(root.className).toBe(
      'animal-countdown animal-countdown--small animal-countdown--island custom klass',
    );
    expect(root.hasAttribute('data-bordered')).toBe(true);
  });

  it('reminder=true 用内置 60 秒规则；数组则完全替换并取最小阈值', () => {
    const builtin = render(Countdown, { props: { value: at(30), reminder: true } });
    flushSync();
    const builtinRoot = rootOf(builtin.container);
    expect(builtinRoot.hasAttribute('data-reminding')).toBe(true);
    expect(builtinRoot.getAttribute('style')).toMatch(
      /--animal-countdown-reminder-color:\s*#c77c34/,
    );

    const custom = render(Countdown, {
      props: {
        value: at(4),
        reminder: [
          { seconds: 30, color: '#111111' },
          { seconds: 5, color: '#222222' },
        ],
      },
    });
    flushSync();
    expect(rootOf(custom.container).getAttribute('style')).toMatch(
      /--animal-countdown-reminder-color:\s*#222222/,
    );
  });

  it('shake 到阈值后挂 data-shaking，进入急促档再挂 data-urgent', () => {
    // jsdom 没有 IntersectionObserver：契约要求退化为「视为可见、一直播放」
    vi.stubGlobal('IntersectionObserver', undefined);

    const normal = render(Countdown, { props: { value: at(5), shake: true } });
    flushSync();
    const normalRoot = rootOf(normal.container);
    const normalGroup = groupOf(normal.container);

    expect(normalRoot.hasAttribute('data-shaking')).toBe(true);
    expect(normalRoot.hasAttribute('data-urgent')).toBe(false);
    expect(normalGroup.getAttribute('style')).toMatch(/animation-play-state:\s*running/);
    expect(normalRoot.getAttribute('style')).toMatch(/--countdown-shake-duration:\s*600ms/);

    const urgent = render(Countdown, { props: { value: at(2), shake: true } });
    flushSync();
    expect(rootOf(urgent.container).hasAttribute('data-urgent')).toBe(true);

    const calm = render(Countdown, { props: { value: at(30), shake: true } });
    flushSync();
    expect(rootOf(calm.container).hasAttribute('data-shaking')).toBe(false);
  });

  it('IntersectionObserver 判定离屏时暂停抖动，进入视口后恢复', () => {
    let callback: IntersectionObserverCallback | null = null;
    class MockIntersectionObserver {
      constructor(next: IntersectionObserverCallback) {
        callback = next;
      }
      observe() {}
      unobserve() {}
      disconnect() {}
      takeRecords(): IntersectionObserverEntry[] {
        return [];
      }
    }
    vi.stubGlobal('IntersectionObserver', MockIntersectionObserver);

    const { container } = render(Countdown, { props: { value: at(5), shake: true } });
    flushSync();

    const group = groupOf(container);
    expect(group.getAttribute('style')).toMatch(/animation-play-state:\s*paused/);

    flushSync(() => {
      callback!([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver);
    });
    expect(group.getAttribute('style')).toMatch(/animation-play-state:\s*running/);
  });

  it('prefix 支持纯文本与 snippet', () => {
    const text = render(Countdown, { props: { value: at(65), prefix: '剩余' } });
    expect(text.container.querySelector('[data-part="prefix"]')!.textContent).toBe('剩余');

    const snippet = createRawSnippet(() => ({ render: () => '<b>剩余</b>' }));
    const rich = render(Countdown, { props: { value: at(65), prefix: snippet } });
    expect(rich.container.querySelector('[data-part="prefix"]')!.textContent).toBe('剩余');
    expect(rich.container.querySelector('[data-part="prefix"] b')).not.toBeNull();
  });

  it('数字变化时向下滚动；回绕时瞬移到下一循环再继续滚', () => {
    const { container } = render(Countdown, { props: { value: at(10) } });
    flushSync();

    const secondsUnit = container.querySelectorAll('[data-part="unit"]')[2] as HTMLElement;
    const strips = secondsUnit.querySelectorAll('[data-part="digitStrip"]');
    expect((strips[1] as HTMLElement).style.transform).toBe('translateY(0%)');

    vi.advanceTimersByTime(1_000);
    flushSync();

    // 10 → 09：个位从 0 回绕到 9，瞬移到下一循环的 9（pos=9）再继续滚
    expect(srOnlyOf(container).textContent).toBe('00:00:09');
    expect((strips[0] as HTMLElement).style.transform).toBe('translateY(0%)');
    expect((strips[1] as HTMLElement).style.transform).toBe('translateY(-45%)');
  });
});

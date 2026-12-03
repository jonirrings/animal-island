import { render } from '@testing-library/svelte';
import { createRawSnippet, flushSync } from 'svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';

import type { CountUpRenderState } from '../src/count-up/index.js';
import { CountUp } from '../src/count-up/index.js';

type FrameCallback = (time: number) => void;

let frames: FrameCallback[] = [];
let nextFrameId = 0;

/** 手动驱动 rAF 的一帧：执行排在最前面的回调并同步刷新 DOM。 */
function frame(time: number) {
  const callback = frames.shift();
  expect(callback).toBeTypeOf('function');
  callback!(time);
  flushSync();
}

const rootOf = (container: HTMLElement) =>
  container.querySelector('[data-part="root"]') as HTMLElement;
const numberText = (container: HTMLElement) =>
  container.querySelector('[data-part="number"]')!.textContent;
const srOnlyText = (container: HTMLElement) =>
  container.querySelector('[data-part="srOnly"]')!.textContent;

describe('CountUp', () => {
  beforeEach(() => {
    frames = [];
    nextFrameId = 0;
    vi.stubGlobal('requestAnimationFrame', (callback: FrameCallback) => {
      frames.push(callback);
      nextFrameId += 1;
      return nextFrameId;
    });
    vi.stubGlobal('cancelAnimationFrame', vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('默认外观：root 类名、role=status，初始展示 start', () => {
    const { container } = render(CountUp, { props: { end: 100 } });
    const root = rootOf(container);

    expect(root.className).toBe('animal-count-up animal-count-up--middle animal-count-up--default');
    expect(root.getAttribute('role')).toBe('status');
    expect(numberText(container)).toBe('0');
    expect(container.querySelector('[data-part="plate"]')!.getAttribute('aria-hidden')).toBe(
      'true',
    );
    expect(root.hasAttribute('data-counting')).toBe(false);
  });

  it('size / variant / bordered / className 按契约输出', () => {
    const { container } = render(CountUp, {
      props: {
        end: 10,
        size: 'large',
        variant: 'island',
        bordered: true,
        className: 'custom',
        class: 'klass',
      },
    });
    const root = rootOf(container);

    expect(root.className).toBe(
      'animal-count-up animal-count-up--large animal-count-up--island custom klass',
    );
    expect(root.hasAttribute('data-bordered')).toBe(true);
  });

  it('duration=0 直接到位，onComplete 收到 0 秒', () => {
    const onComplete = vi.fn();
    const { container } = render(CountUp, {
      props: { end: 42, duration: 0, isCounting: true, onComplete },
    });
    flushSync();

    expect(numberText(container)).toBe('42');
    expect(srOnlyText(container)).toBe('42');
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(0);
    expect(rootOf(container).hasAttribute('data-counting')).toBe(false);
  });

  it('rAF 时间轴按缓动插值，只在文案变化时提交，结束后播报最终值', () => {
    const onUpdate = vi.fn();
    const onComplete = vi.fn();
    const { container } = render(CountUp, {
      props: {
        start: 0,
        end: 100,
        duration: 1,
        easing: 'linear',
        isCounting: true,
        onUpdate,
        onComplete,
      },
    });
    flushSync();

    expect(rootOf(container).hasAttribute('data-counting')).toBe(true);
    // 计数中不打扰读屏
    expect(srOnlyText(container)).toBe('');

    frame(0); // 首帧只记录时间基准
    expect(numberText(container)).toBe('0');

    frame(500);
    expect(numberText(container)).toBe('50');

    frame(1_000);
    expect(numberText(container)).toBe('100');
    expect(onComplete).toHaveBeenCalledWith(1);
    expect(onUpdate.mock.calls.map((call) => call[0])).toEqual([50, 100]);
    expect(rootOf(container).hasAttribute('data-counting')).toBe(false);
    expect(srOnlyText(container)).toBe('100');
  });

  it('默认小数位取 start / end 较大者，千分位与自定义分隔符生效', () => {
    const { container } = render(CountUp, {
      props: {
        end: 1_234.5,
        duration: 0,
        isCounting: true,
        thousandsSeparator: ',',
      },
    });
    flushSync();

    expect(numberText(container)).toBe('1,234.5');
    expect(srOnlyText(container)).toBe('1,234.5');

    const custom = render(CountUp, {
      props: {
        end: 1_234.5,
        duration: 0,
        isCounting: true,
        thousandsSeparator: '.',
        decimalSeparator: ',',
      },
    });
    flushSync();
    expect(numberText(custom.container)).toBe('1.234,5');
  });

  it('formatter 完全接管数字格式化', () => {
    const { container } = render(CountUp, {
      props: {
        end: 1_200,
        duration: 0,
        isCounting: true,
        formatter: (value: number) => `¥${value.toFixed(0)}`,
      },
    });
    flushSync();

    expect(numberText(container)).toBe('¥1200');
    // 读屏文本仍走默认格式，不经过 formatter
    expect(srOnlyText(container)).toBe('1200');
  });

  it('prefix / suffix 渲染在数字两侧', () => {
    const { container } = render(CountUp, {
      props: { start: 5, end: 5, prefix: '¥', suffix: '元' },
    });
    const affixes = Array.from(container.querySelectorAll('[data-part="affix"]')).map(
      (node) => node.textContent,
    );

    expect(affixes).toEqual(['¥', '元']);
    expect(numberText(container)).toBe('5');
  });

  it('celebrate 渲染光环 / 星芒 / 贴纸，900ms 后自动摘掉', () => {
    vi.useFakeTimers();
    const { container } = render(CountUp, {
      props: { end: 10, duration: 0, isCounting: true, celebrate: { text: '完成' } },
    });
    flushSync();

    const root = rootOf(container);
    expect(root.hasAttribute('data-celebrating')).toBe(true);
    expect(container.querySelectorAll('[data-part="ring"]')).toHaveLength(2);
    expect(container.querySelectorAll('[data-part="sparkle"]')).toHaveLength(4);
    expect(container.querySelector('[data-part="badge"]')!.textContent).toBe('完成');

    vi.advanceTimersByTime(900);
    flushSync();
    expect(root.hasAttribute('data-celebrating')).toBe(false);
    expect(container.querySelector('[data-part="effects"]')).toBeNull();
  });

  it('onComplete 返回 shouldRepeat 时按 delay 重播，newStartAt 作为新起点', async () => {
    const onComplete = vi
      .fn()
      .mockReturnValueOnce({ shouldRepeat: true, delay: 0, newStartAt: 50 });

    const { container } = render(CountUp, {
      props: { start: 0, end: 100, duration: 1, isCounting: true, onComplete },
    });
    flushSync();

    frame(0);
    frame(1_000);
    expect(numberText(container)).toBe('100');
    expect(onComplete).toHaveBeenCalledTimes(1);

    // delay=0 的重播计时器走真实 setTimeout，等它落一次宏任务再刷新
    await new Promise((resolve) => setTimeout(resolve, 5));
    flushSync();

    // 重播从 newStartAt 重新开始
    expect(numberText(container)).toBe('50');
    expect(rootOf(container).hasAttribute('data-counting')).toBe(true);
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('children 是带参数的 snippet：收到 { value, reset }，reset 重设展示值', () => {
    let received: CountUpRenderState | undefined;

    const num = createRawSnippet<[CountUpRenderState]>((getState) => {
      received = getState();
      return {
        render: () => `<span data-testid="custom-number">${getState().value}</span>`,
      };
    });

    const { container } = render(CountUp, { props: { end: 100, children: num } });
    flushSync();

    expect(container.querySelector('[data-testid="custom-number"]')!.textContent).toBe('0');
    expect(received?.reset).toBeTypeOf('function');

    flushSync(() => received!.reset(42));

    expect(srOnlyText(container)).toBe('42');
    // 原始 snippet 的 HTML 不会自我更新，但 state 仍会重新传入下一次渲染；
    // 读屏文本与真实的组件状态已经同步。
    expect(received?.value).toBe(0);
  });

  it('isCounting=false 时保持起始值，不排 rAF', () => {
    const { container } = render(CountUp, { props: { start: 7, end: 100 } });
    flushSync();

    expect(numberText(container)).toBe('7');
    expect(frames).toHaveLength(0);
    expect(srOnlyText(container)).toBe('7');
  });
});

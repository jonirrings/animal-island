import { createSignal } from 'solid-js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';

import { CountUp } from '../src/count-up/index.js';
import { click, flush, mount } from './helpers.js';

/** 数字块的文案（number part 的 textContent）。 */
const numberText = (container: HTMLElement) =>
  container.querySelector('[data-part="number"]')!.textContent;

const srOnlyText = (container: HTMLElement) =>
  container.querySelector('[data-part="srOnly"]')!.textContent;

/**
 * 用可控的 rAF 桩推进时间轴：返回的函数入参是这一帧的时间戳。
 * 每帧结束后同步冲刷 Solid 的更新队列。
 */
function installFrames(): (timestamp: number) => void {
  let queued: FrameRequestCallback | null = null;
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    queued = callback;
    return 1;
  });
  vi.stubGlobal('cancelAnimationFrame', () => {
    queued = null;
  });

  return (timestamp: number) => {
    const callback = queued;
    queued = null;
    callback?.(timestamp);
    flush();
  };
}

describe('CountUp', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('root 是 status，带尺寸与外观修饰符', () => {
    const { container } = mount(() => <CountUp end={100} size="large" variant="island" />);
    const root = container.querySelector('[data-part="root"]')!;

    expect(root.getAttribute('role')).toBe('status');
    expect(root.className).toBe('animal-count-up animal-count-up--large animal-count-up--island');
  });

  it('未开始计数时显示起始值', () => {
    const { container } = mount(() => <CountUp start={7} end={100} />);
    expect(numberText(container)).toBe('7');
  });

  it('duration=0 时直接到位，并带 data-celebrating（celebrate）', () => {
    const { container } = mount(() => <CountUp end={1_234} duration={0} isCounting celebrate />);
    expect(numberText(container)).toBe('1234');
    expect(container.querySelector('[data-part="root"]')!.hasAttribute('data-celebrating')).toBe(
      true,
    );
  });

  it('千分位与小数位按 props 格式化', () => {
    const { container } = mount(() => (
      <CountUp
        end={1_234.5}
        duration={0}
        isCounting
        decimalPlaces={1}
        thousandsSeparator=","
        decimalSeparator="."
      />
    ));
    expect(numberText(container)).toBe('1,234.5');
  });

  it('缺省小数位取 start / end 中较大的那个', () => {
    const { container } = mount(() => <CountUp start={0.25} end={10} duration={0} isCounting />);
    expect(numberText(container)).toBe('10.00');
  });

  it('formatter 完全接管数字渲染', () => {
    const { container } = mount(() => (
      <CountUp end={42} duration={0} isCounting formatter={(value) => `#${value}#`} />
    ));
    expect(numberText(container)).toBe('#42#');
  });

  it('prefix / suffix 渲染为 affix，且在数字两侧', () => {
    const { container } = mount(() => (
      <CountUp end={9} duration={0} isCounting prefix="¥" suffix="分" />
    ));
    const plate = container.querySelector('[data-part="plate"]')!;
    const children = [...plate.children];

    expect(children.map((node) => node.getAttribute('data-part'))).toEqual([
      'affix',
      'number',
      'affix',
    ]);
    expect(children[0].textContent).toBe('¥');
    expect(children[2].textContent).toBe('分');
  });

  it('数字块对辅助技术隐藏，读屏文本单独播报最终值', () => {
    const { container } = mount(() => <CountUp end={1_000} duration={0} isCounting />);

    expect(container.querySelector('[data-part="plate"]')!.getAttribute('aria-hidden')).toBe('true');
    expect(srOnlyText(container)).toBe('1000');
  });

  it('celebrate 传对象时渲染贴纸文案', () => {
    const { container } = mount(() => (
      <CountUp end={100} duration={0} isCounting celebrate={{ text: '新纪录！' }} />
    ));

    expect(container.querySelector('[data-part="badge"]')!.textContent).toBe('新纪录！');
    expect(container.querySelectorAll('[data-part="ring"]')).toHaveLength(2);
    expect(container.querySelectorAll('[data-part="sparkle"]')).toHaveLength(4);
  });

  it('未 celebrate 时不渲染动效层', () => {
    const { container } = mount(() => <CountUp end={100} duration={0} isCounting />);
    expect(container.querySelector('[data-part="effects"]')).toBeNull();
  });

  it('children 渲染函数收到 value 与 reset', () => {
    const seen: number[] = [];
    const { container } = mount(() => (
      <CountUp start={2} end={8}>
        {(state) => {
          seen.push(state.value);
          return (
            <button type="button" onClick={() => state.reset(4)}>
              {state.value}
            </button>
          );
        }}
      </CountUp>
    ));

    expect(seen.at(-1)).toBe(2);
    expect(numberText(container)).toBe('2');

    click(container.querySelector('button')!);
    expect(seen.at(-1)).toBe(4);
    expect(numberText(container)).toBe('4');
  });

  it('bordered 走 data-bordered', () => {
    const { container } = mount(() => <CountUp end={1} bordered />);
    expect(container.querySelector('[data-part="root"]')!.hasAttribute('data-bordered')).toBe(true);
  });

  it('计数期间带 data-counting、读屏留空，结束后播报最终值', () => {
    const frame = installFrames();
    const onComplete = vi.fn();
    const onUpdate = vi.fn();
    const { container } = mount(() => (
      <CountUp end={10} duration={1} isCounting easing="linear" onComplete={onComplete} onUpdate={onUpdate} />
    ));
    const root = container.querySelector('[data-part="root"]')!;

    expect(root.hasAttribute('data-counting')).toBe(true);
    expect(numberText(container)).toBe('0');
    expect(srOnlyText(container)).toBe('');

    frame(0); // 首帧只记录时间基准
    expect(numberText(container)).toBe('0');

    frame(500);
    expect(numberText(container)).toBe('5');
    expect(srOnlyText(container)).toBe('');

    frame(1_000);
    expect(numberText(container)).toBe('10');
    expect(root.hasAttribute('data-counting')).toBe(false);
    expect(srOnlyText(container)).toBe('10');
    expect(onUpdate).toHaveBeenLastCalledWith(10);
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(1);
  });

  it('isCounting 改回 false 暂停并保留当前值，再开启从暂停处继续', () => {
    const frame = installFrames();
    const [counting, setCounting] = createSignal(true);

    const { container } = mount(() => (
      <CountUp end={10} duration={1} isCounting={counting()} easing="linear" />
    ));

    frame(0);
    frame(500);
    expect(numberText(container)).toBe('5');

    setCounting(false);
    flush();
    expect(container.querySelector('[data-part="root"]')!.hasAttribute('data-counting')).toBe(false);
    expect(numberText(container)).toBe('5');

    setCounting(true);
    flush();
    expect(numberText(container)).toBe('5');

    frame(1_000); // 恢复后的首帧只重新记录时间基准
    frame(1_500); // 时间轴保留（已走 500ms），再补 500ms 走完
    expect(numberText(container)).toBe('10');
  });

  it('updateInterval 量化时间轴，取值只在间隔边界变化', () => {
    const frame = installFrames();
    const { container } = mount(() => (
      <CountUp end={10} duration={1} isCounting easing="linear" updateInterval={0.4} />
    ));

    frame(0);
    frame(300);
    expect(numberText(container)).toBe('0');

    frame(500);
    expect(numberText(container)).toBe('4');

    frame(700);
    expect(numberText(container)).toBe('4');

    frame(1_000);
    expect(numberText(container)).toBe('10');
  });

  describe('动效时序', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it('celebrate 状态在 900ms 后摘掉', () => {
      const { container } = mount(() => (
        <CountUp end={100} duration={0} isCounting celebrate />
      ));
      const root = container.querySelector('[data-part="root"]')!;

      expect(root.hasAttribute('data-celebrating')).toBe(true);
      expect(container.querySelector('[data-part="effects"]')).not.toBeNull();

      vi.advanceTimersByTime(900);
      flush();

      expect(root.hasAttribute('data-celebrating')).toBe(false);
      expect(container.querySelector('[data-part="effects"]')).toBeNull();
    });

    it('onComplete 返回 shouldRepeat 时按 delay 从 newStartAt 重播', () => {
      const frame = installFrames();
      const onComplete = vi.fn(() => ({
        shouldRepeat: true,
        delay: 0.5,
        newStartAt: 3,
      }));

      const { container } = mount(() => (
        <CountUp
          start={3}
          end={10}
          duration={1}
          isCounting
          easing="linear"
          onComplete={onComplete}
        />
      ));

      frame(0);
      frame(500);
      frame(1_000);
      expect(onComplete).toHaveBeenCalledTimes(1);
      expect(numberText(container)).toBe('10');

      vi.advanceTimersByTime(500);
      flush();

      // 重播从 newStartAt 重新起步
      expect(numberText(container)).toBe('3');

      frame(1_000);
      frame(2_000);
      expect(numberText(container)).toBe('10');
      expect(onComplete).toHaveBeenCalledTimes(2);
    });
  });

  it('没有 rAF 的环境退化为静态展示', () => {
    vi.stubGlobal('requestAnimationFrame', undefined);
    vi.stubGlobal('cancelAnimationFrame', undefined);

    const { container } = mount(() => <CountUp end={10} duration={1} isCounting />);
    const root = container.querySelector('[data-part="root"]')!;

    expect(root.hasAttribute('data-counting')).toBe(false);
    expect(srOnlyText(container)).toBe('0');
  });
});

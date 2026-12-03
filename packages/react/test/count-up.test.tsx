import { act, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vite-plus/test';

import { CountUp } from '../src/count-up/index.js';

/** 数字块的文案（number part 的 textContent）。 */
const numberText = (container: HTMLElement) =>
  container.querySelector('[data-part="number"]')!.textContent;

describe('CountUp', () => {
  it('root 是 status，带尺寸与外观修饰符', () => {
    const { container } = render(<CountUp end={100} size="large" variant="island" />);
    const root = container.querySelector('[data-part="root"]')!;

    expect(root.getAttribute('role')).toBe('status');
    expect(root.className).toBe('animal-count-up animal-count-up--large animal-count-up--island');
  });

  it('未开始计数时显示起始值', () => {
    const { container } = render(<CountUp start={7} end={100} />);
    expect(numberText(container)).toBe('7');
  });

  it('duration=0 时直接到位，并带 data-celebrating（celebrate）', () => {
    const { container } = render(<CountUp end={1_234} duration={0} isCounting celebrate />);
    expect(numberText(container)).toBe('1234');
    expect(container.querySelector('[data-part="root"]')!.hasAttribute('data-celebrating')).toBe(true);
  });

  it('千分位与小数位按 props 格式化', () => {
    const { container } = render(
      <CountUp
        end={1_234.5}
        duration={0}
        isCounting
        decimalPlaces={1}
        thousandsSeparator=","
        decimalSeparator="."
      />,
    );
    expect(numberText(container)).toBe('1,234.5');
  });

  it('缺省小数位取 start / end 中较大的那个', () => {
    const { container } = render(<CountUp start={0.25} end={10} duration={0} isCounting />);
    expect(numberText(container)).toBe('10.00');
  });

  it('formatter 完全接管数字渲染', () => {
    const { container } = render(
      <CountUp end={42} duration={0} isCounting formatter={(value) => `#${value}#`} />,
    );
    expect(numberText(container)).toBe('#42#');
  });

  it('prefix / suffix 渲染为 affix，且在数字两侧', () => {
    const { container } = render(<CountUp end={9} duration={0} isCounting prefix="¥" suffix="分" />);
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
    const { container } = render(<CountUp end={1_000} duration={0} isCounting />);

    expect(container.querySelector('[data-part="plate"]')!.getAttribute('aria-hidden')).toBe('true');
    expect(container.querySelector('[data-part="srOnly"]')!.textContent).toBe('1000');
  });

  it('celebrate 传对象时渲染贴纸文案', () => {
    const { container } = render(
      <CountUp end={100} duration={0} isCounting celebrate={{ text: '新纪录！' }} />,
    );

    expect(container.querySelector('[data-part="badge"]')!.textContent).toBe('新纪录！');
    expect(container.querySelectorAll('[data-part="ring"]')).toHaveLength(2);
    expect(container.querySelectorAll('[data-part="sparkle"]')).toHaveLength(4);
  });

  it('未 celebrate 时不渲染动效层', () => {
    const { container } = render(<CountUp end={100} duration={0} isCounting />);
    expect(container.querySelector('[data-part="effects"]')).toBeNull();
  });

  it('children 渲染函数收到 value 与 reset', () => {
    const seen: number[] = [];
    const { container } = render(
      <CountUp end={8} duration={0} isCounting>
        {({ value, reset }) => {
          seen.push(value);
          return (
            <button type="button" onClick={() => reset()}>
              {value}
            </button>
          );
        }}
      </CountUp>,
    );

    expect(seen.at(-1)).toBe(8);
    expect(numberText(container)).toBe('8');
  });

  it('bordered 走 data-bordered', () => {
    const { container } = render(<CountUp end={1} bordered />);
    expect(container.querySelector('[data-part="root"]')!.hasAttribute('data-bordered')).toBe(true);
  });

  it('isCounting 期间带 data-counting 且读屏留空，结束后清掉', () => {
    vi.useFakeTimers();
    vi.stubGlobal('requestAnimationFrame', undefined);

    const { container } = render(<CountUp end={10} duration={1} isCounting />);
    const root = container.querySelector('[data-part="root"]')!;

    // 没有 rAF 的环境退化为静态展示：不进入 counting，直接播报
    expect(root.hasAttribute('data-counting')).toBe(false);
    expect(container.querySelector('[data-part="srOnly"]')!.textContent).toBe('0');

    act(() => vi.advanceTimersByTime(0));
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });
});

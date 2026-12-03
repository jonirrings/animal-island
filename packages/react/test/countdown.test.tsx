import { act, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';

import { Countdown } from '../src/countdown/index.js';

/** 固定一个「现在」，让剩余时间可预测。 */
const NOW = new Date('2026-12-03T12:00:00Z').getTime();

describe('Countdown', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });
  afterEach(() => vi.useRealTimers());

  it('root 是 timer，带尺寸与外观修饰符', () => {
    const { container } = render(<Countdown value={NOW + 3_661_000} size="small" variant="island" />);
    const root = container.querySelector('[data-part="root"]')!;

    expect(root.getAttribute('role')).toBe('timer');
    expect(root.getAttribute('aria-live')).toBe('off');
    expect(root.className).toBe('animal-countdown animal-countdown--small animal-countdown--island');
  });

  it('默认 HH:mm:ss 渲染 3 个数字单元、6 个数字位、120 个数字面', () => {
    const { container } = render(<Countdown value={NOW + 3_661_000} />);

    expect(container.querySelectorAll('[data-part="unit"]')).toHaveLength(3);
    expect(container.querySelectorAll('[data-part="digitCell"]')).toHaveLength(6);
    expect(container.querySelectorAll('[data-part="digitFace"]')).toHaveLength(120);
    // HH 与 mm 之间、mm 与 ss 之间各一个冒号
    expect(container.querySelectorAll('[data-part="colon"]')).toHaveLength(2);
  });

  it('读屏文本是完整格式化串，数字组对辅助技术隐藏', () => {
    const { container } = render(<Countdown value={NOW + 3_661_000} />);

    expect(container.querySelector('[data-part="group"]')!.getAttribute('aria-hidden')).toBe('true');
    expect(container.querySelector('[data-part="srOnly"]')!.textContent).toBe('01:01:01');
  });

  it('format 支持天与自定义字面量', () => {
    const { container } = render(
      <Countdown value={NOW + (86_400 + 3_600) * 1_000} format="DD 天 HH 小时" />,
    );

    // DD 与 HH 各两位 → 4 个数字位；字面量原样保留
    expect(container.querySelectorAll('[data-part="digitCell"]')).toHaveLength(4);
    expect(container.querySelector('[data-part="srOnly"]')!.textContent).toBe('01 天 01 小时');
  });

  it('prefix 渲染在数字组之前', () => {
    const { container } = render(<Countdown value={NOW + 60_000} prefix="距离结束" />);
    const root = container.querySelector('[data-part="root"]')!;

    expect(root.firstElementChild!.getAttribute('data-part')).toBe('prefix');
    expect(root.firstElementChild!.textContent).toBe('距离结束');
  });

  it('bordered 走 data-bordered', () => {
    const { container } = render(<Countdown value={NOW + 60_000} bordered />);
    expect(container.querySelector('[data-part="root"]')!.hasAttribute('data-bordered')).toBe(true);
  });

  it('剩余 5 秒且 reminder=true 时命中 10 秒档的红色', () => {
    const { container } = render(<Countdown value={NOW + 5_000} reminder />);
    const root = container.querySelector('[data-part="root"]') as HTMLElement;

    expect(root.hasAttribute('data-reminding')).toBe(true);
    expect(root.style.getPropertyValue('--animal-countdown-reminder-color')).toBe(
      'var(--animal-error-color, #e05a5a)',
    );
  });

  it('多条提醒规则命中时取阈值最小的那条', () => {
    const { container } = render(
      <Countdown
        value={NOW + 5_000}
        reminder={[
          { seconds: 30, color: 'rgb(1, 2, 3)' },
          { seconds: 10, color: 'rgb(9, 9, 9)' },
        ]}
      />,
    );

    expect(
      (container.querySelector('[data-part="root"]') as HTMLElement).style.getPropertyValue(
        '--animal-countdown-reminder-color',
      ),
    ).toBe('rgb(9, 9, 9)');
  });

  it('剩余时间充裕时不进入提醒态', () => {
    const { container } = render(<Countdown value={NOW + 3_600_000} reminder />);
    expect(container.querySelector('[data-part="root"]')!.hasAttribute('data-reminding')).toBe(false);
  });

  it('shake=true 时剩余 5 秒内带 data-shaking，3 秒内再加 data-urgent', () => {
    const calm = render(<Countdown value={NOW + 60_000} shake />);
    expect(calm.container.querySelector('[data-part="root"]')!.hasAttribute('data-shaking')).toBe(false);

    const shaking = render(<Countdown value={NOW + 5_000} shake />);
    expect(shaking.container.querySelector('[data-part="root"]')!.hasAttribute('data-shaking')).toBe(true);
    expect(shaking.container.querySelector('[data-part="root"]')!.hasAttribute('data-urgent')).toBe(false);

    const urgent = render(<Countdown value={NOW + 2_000} shake />);
    expect(urgent.container.querySelector('[data-part="root"]')!.hasAttribute('data-urgent')).toBe(true);
  });

  it('按 250ms 推进剩余时间，数字随之变化', () => {
    const { container } = render(<Countdown value={NOW + 3_000} />);
    expect(container.querySelector('[data-part="srOnly"]')!.textContent).toBe('00:00:03');

    act(() => vi.advanceTimersByTime(1_000));
    expect(container.querySelector('[data-part="srOnly"]')!.textContent).toBe('00:00:02');
  });

  it('归零时 onFinish 只触发一次，onChange 收到 0', () => {
    const onFinish = vi.fn();
    const onChange = vi.fn();
    render(<Countdown value={NOW + 1_000} onFinish={onFinish} onChange={onChange} />);

    expect(onChange).toHaveBeenLastCalledWith(1_000);

    act(() => vi.advanceTimersByTime(1_500));
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenLastCalledWith(0);

    // 归零后停表，不再产生回调
    act(() => vi.advanceTimersByTime(1_000));
    expect(onFinish).toHaveBeenCalledTimes(1);
  });
});

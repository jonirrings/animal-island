import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';

import { Time } from '../src/time/index.js';
import { flush, mount, queryPart } from './helpers.js';

const part = (container: HTMLElement, name: string) =>
  queryPart<HTMLElement>(container, name);

describe('Time', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    // 本地时间构造，避免测试机时区影响：星期一 09:30。
    vi.setSystemTime(new Date(2026, 5, 8, 9, 30, 0));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('root 是 div，role=timer 与 aria-live=off', () => {
    const { container } = mount(() => <Time />);
    const root = part(container, 'root')!;

    expect(root.tagName).toBe('DIV');
    expect(root.getAttribute('role')).toBe('timer');
    expect(root.getAttribute('aria-live')).toBe('off');
    expect(root.className).toBe('animal-time animal-time--default');
  });

  it('渲染 HH:MM、星期与月日', () => {
    const { container } = mount(() => <Time />);

    expect(part(container, 'clock')!.textContent).toBe('09:30');
    expect(part(container, 'weekday')!.textContent).toBe('Monday');
    expect(part(container, 'monthDay')!.textContent).toBe('Jun 8');
    expect(part(container, 'dot')!.textContent).toBe('·');
  });

  it('locale="zh-cn" 输出中文星期与月日', () => {
    const { container } = mount(() => <Time locale="zh-cn" />);

    expect(part(container, 'weekday')!.textContent).toBe('星期一');
    expect(part(container, 'monthDay')!.textContent).toBe('6月8日');
  });

  it('weekdayFormat / dateFormat 按 token 输出', () => {
    const { container } = mount(() => (
      <Time weekdayFormat="ddd" dateFormat="YYYY/MM/DD" />
    ));

    expect(part(container, 'weekday')!.textContent).toBe('Mon');
    expect(part(container, 'monthDay')!.textContent).toBe('2026/06/08');
  });

  it('每秒刷新，跨分钟后更新显示', () => {
    const { container } = mount(() => <Time />);

    vi.advanceTimersByTime(60_000);
    flush();

    expect(part(container, 'clock')!.textContent).toBe('09:31');
  });

  it('卸载时清除定时器', () => {
    const mounted = mount(() => <Time />);
    expect(vi.getTimerCount()).toBe(1);

    mounted.dispose();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('class 合并，原生属性透传', () => {
    const { container } = mount(() => (
      <Time class="mine" aria-label="岛屿时间" id="island-clock" />
    ));
    const root = part(container, 'root')!;

    expect(root.className).toBe('animal-time animal-time--default mine');
    expect(root.getAttribute('aria-label')).toBe('岛屿时间');
    expect(root.getAttribute('id')).toBe('island-clock');
  });

  it('默认变体没有 game 才有的 part', () => {
    const { container } = mount(() => <Time />);

    expect(part(container, 'date')).not.toBeNull();
    expect(part(container, 'divider')).toBeNull();
    expect(part(container, 'gameDate')).toBeNull();
  });

  describe('game 变体', () => {
    it('竖排结构：clock + divider + gameDate', () => {
      const { container } = mount(() => <Time variant="game" />);

      expect(part(container, 'root')!.className).toBe('animal-time animal-time--game');
      expect(part(container, 'clock')!.textContent).toBe('09:30');
      expect(part(container, 'divider')).not.toBeNull();
      expect(part(container, 'gameMonthDay')!.textContent).toBe('Jun 8');
      expect(part(container, 'gameWeekday')!.textContent).toBe('Monday');
      expect(part(container, 'date')).toBeNull();
    });

    it('分割线对读屏隐藏', () => {
      const { container } = mount(() => <Time variant="game" />);
      expect(part(container, 'divider')!.getAttribute('aria-hidden')).toBe('true');
    });

    it('格式与 locale 同样生效', () => {
      const { container } = mount(() => (
        <Time variant="game" locale="zh-cn" weekdayFormat="ddd" dateFormat="YYYY/MM/DD" />
      ));

      expect(part(container, 'gameMonthDay')!.textContent).toBe('2026/06/08');
      expect(part(container, 'gameWeekday')!.textContent).toBe('周一');
    });
  });
});

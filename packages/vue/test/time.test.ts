import { enableAutoUnmount, mount } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { nextTick } from 'vue';

import { Time } from '../src/time/index.js';

enableAutoUnmount(afterEach);

const part = (wrapper: ReturnType<typeof mount>, name: string) =>
  wrapper.find<HTMLElement>(`[data-part="${name}"]`);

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
    const wrapper = mount(Time);
    const root = part(wrapper, 'root');

    expect(root.element.tagName).toBe('DIV');
    expect(root.attributes('role')).toBe('timer');
    expect(root.attributes('aria-live')).toBe('off');
    expect(root.classes()).toEqual(['animal-time', 'animal-time--default']);
  });

  it('渲染 HH:MM、星期与月日', async () => {
    const wrapper = mount(Time);
    await nextTick();

    expect(part(wrapper, 'clock').text()).toBe('09:30');
    expect(part(wrapper, 'weekday').text()).toBe('Monday');
    expect(part(wrapper, 'monthDay').text()).toBe('Jun 8');
    expect(part(wrapper, 'dot').text()).toBe('·');
  });

  it('locale="zh-cn" 输出中文星期与月日', async () => {
    const wrapper = mount(Time, { props: { locale: 'zh-cn' } });
    await nextTick();

    expect(part(wrapper, 'weekday').text()).toBe('星期一');
    expect(part(wrapper, 'monthDay').text()).toBe('6月8日');
  });

  it('weekdayFormat / dateFormat 按 token 输出', async () => {
    const wrapper = mount(Time, {
      props: { weekdayFormat: 'ddd', dateFormat: 'YYYY/MM/DD' },
    });
    await nextTick();

    expect(part(wrapper, 'weekday').text()).toBe('Mon');
    expect(part(wrapper, 'monthDay').text()).toBe('2026/06/08');
  });

  it('每秒刷新，跨分钟后更新显示', async () => {
    const wrapper = mount(Time);

    vi.advanceTimersByTime(60_000);
    await nextTick();

    expect(part(wrapper, 'clock').text()).toBe('09:31');
  });

  it('卸载时清除定时器', () => {
    const wrapper = mount(Time);
    expect(vi.getTimerCount()).toBe(1);

    wrapper.unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('class 合并，原生属性透传', () => {
    const wrapper = mount(Time, {
      attrs: { class: 'mine', 'aria-label': '岛屿时间', id: 'island-clock' },
    });
    const root = part(wrapper, 'root');

    expect(root.classes()).toEqual(['animal-time', 'animal-time--default', 'mine']);
    expect(root.attributes('aria-label')).toBe('岛屿时间');
    expect(root.attributes('id')).toBe('island-clock');
  });

  it('默认变体没有 game 才有的 part', () => {
    const wrapper = mount(Time);

    expect(wrapper.find('[data-part="date"]').exists()).toBe(true);
    expect(wrapper.find('[data-part="divider"]').exists()).toBe(false);
    expect(wrapper.find('[data-part="gameDate"]').exists()).toBe(false);
  });

  describe('game 变体', () => {
    it('竖排结构：clock + divider + gameDate', async () => {
      const wrapper = mount(Time, { props: { variant: 'game' } });
      await nextTick();

      expect(part(wrapper, 'root').classes()).toEqual(['animal-time', 'animal-time--game']);
      expect(part(wrapper, 'clock').text()).toBe('09:30');
      expect(wrapper.find('[data-part="divider"]').exists()).toBe(true);
      expect(part(wrapper, 'gameMonthDay').text()).toBe('Jun 8');
      expect(part(wrapper, 'gameWeekday').text()).toBe('Monday');
      expect(wrapper.find('[data-part="date"]').exists()).toBe(false);
    });

    it('分割线对读屏隐藏', () => {
      const wrapper = mount(Time, { props: { variant: 'game' } });
      expect(part(wrapper, 'divider').attributes('aria-hidden')).toBe('true');
    });

    it('格式与 locale 同样生效', async () => {
      const wrapper = mount(Time, {
        props: {
          variant: 'game',
          locale: 'zh-cn',
          weekdayFormat: 'ddd',
          dateFormat: 'YYYY/MM/DD',
        },
      });
      await nextTick();

      expect(part(wrapper, 'gameMonthDay').text()).toBe('2026/06/08');
      expect(part(wrapper, 'gameWeekday').text()).toBe('周一');
    });
  });
});

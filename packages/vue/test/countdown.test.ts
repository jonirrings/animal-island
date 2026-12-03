import { enableAutoUnmount, mount } from '@vue/test-utils';
import { nextTick } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';

import { Countdown } from '../src/countdown/index.js';

enableAutoUnmount(afterEach);

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2024-01-01T00:00:00.000Z'));
  // jsdom 默认没有 IntersectionObserver：抖动退化为一直播放，便于断言。
  vi.stubGlobal('IntersectionObserver', undefined);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('Countdown', () => {
  it('首帧渲染等宽占位串，挂载后写入真实剩余时间', async () => {
    const wrapper = mount(Countdown, { props: { value: Date.now() + 65_000 } });

    const srOnly = () => wrapper.find('[data-part="srOnly"]').text();
    const group = () => wrapper.find('[data-part="group"]');

    expect(group().text()).toBe('--:--:--');
    expect(srOnly()).toBe('--:--:--');

    await nextTick();

    expect(group().text()).not.toBe('--:--:--');
    expect(srOnly()).toBe('00:01:05');
  });

  it('root 类名 / data-* / role=timer，数字组 aria-hidden', async () => {
    const wrapper = mount(Countdown, {
      props: { value: Date.now() + 65_000, bordered: true, size: 'small', variant: 'island' },
    });
    await nextTick();

    expect(wrapper.classes()).toEqual([
      'animal-countdown',
      'animal-countdown--small',
      'animal-countdown--island',
    ]);
    expect(wrapper.attributes('data-part')).toBe('root');
    expect(wrapper.attributes('data-bordered')).toBe('');
    expect(wrapper.attributes('role')).toBe('timer');
    expect(wrapper.attributes('aria-live')).toBe('off');

    const group = wrapper.find('[data-part="group"]');
    expect(group.classes()).toEqual(['animal-countdown__group']);
    expect(group.attributes('aria-hidden')).toBe('true');
    expect(wrapper.find('[data-part="srOnly"]').classes()).toEqual([
      'animal-countdown__sr-only',
    ]);
    expect(wrapper.find('[data-part="srOnly"]').attributes('aria-hidden')).toBeUndefined();
  });

  it('每位数字是 digitCell > digitStrip > digitFace ×20', async () => {
    const wrapper = mount(Countdown, { props: { value: Date.now() + 65_000 } });
    await nextTick();

    const cells = wrapper.findAll('[data-part="digitCell"]');
    expect(cells).toHaveLength(6);
    expect(wrapper.findAll('[data-part="unit"]')).toHaveLength(3);
    expect(cells[0]?.classes()).toEqual(['animal-countdown__digit-cell']);

    const strip = cells[0]?.find('[data-part="digitStrip"]');
    expect(strip?.classes()).toEqual(['animal-countdown__digit-strip']);
    expect(strip?.attributes('style')).toContain('translateY(0%)');
    expect(strip?.findAll('[data-part="digitFace"]')).toHaveLength(20);
    expect(strip?.find('[data-part="digitFace"]').classes()).toEqual([
      'animal-countdown__digit-face',
    ]);
  });

  it('数字回绕时先瞬移到下一循环再继续向下滚', async () => {
    const wrapper = mount(Countdown, { props: { value: Date.now() + 10_000 } });
    await nextTick();

    const secondStrip = wrapper
      .findAll('[data-part="digitCell"]')[5]
      ?.find('[data-part="digitStrip"]');
    expect(secondStrip?.attributes('style')).toContain('translateY(0%)');

    await vi.advanceTimersByTimeAsync(1_000);
    await nextTick();

    // 10 → 09：个位 0 → 9 回绕，从下一循环的 0 瞬移后滚到 9（9 × 5%）
    expect(secondStrip?.attributes('style')).toContain('translateY(-45%)');
  });

  it('format 支持字面量，并对冒号 / 其他分隔符使用不同 part', async () => {
    const wrapper = mount(Countdown, {
      props: {
        value: Date.now() + (86_400 + 2 * 3_600 + 3 * 60 + 4) * 1_000,
        format: 'DD 天 HH:mm:ss',
      },
    });
    await nextTick();

    expect(wrapper.find('[data-part="srOnly"]').text()).toBe('01 天 02:03:04');
    expect(wrapper.findAll('[data-part="sep"]')).toHaveLength(1);
    expect(wrapper.findAll('[data-part="colon"]')).toHaveLength(2);
    expect(wrapper.find('[data-part="sep"]').element.textContent).toBe(' 天 ');
    expect(wrapper.find('[data-part="colon"]').classes()).toEqual([
      'animal-countdown__colon',
    ]);
  });

  it('prefix 渲染为独立 part', () => {
    const wrapper = mount(Countdown, {
      props: { value: Date.now() + 65_000, prefix: '剩余' },
    });

    expect(wrapper.find('[data-part="prefix"]').classes()).toEqual([
      'animal-countdown__prefix',
    ]);
    expect(wrapper.find('[data-part="prefix"]').text()).toBe('剩余');
  });

  it('每 250ms 触发 onChange，归零停表并只触发一次 onFinish', async () => {
    const onChange = vi.fn();
    const onFinish = vi.fn();
    mount(Countdown, {
      props: { value: Date.now() + 500, onChange, onFinish },
    });

    expect(onChange).toHaveBeenLastCalledWith(500);

    await vi.advanceTimersByTimeAsync(250);
    expect(onChange).toHaveBeenLastCalledWith(250);

    await vi.advanceTimersByTimeAsync(250);
    expect(onChange).toHaveBeenLastCalledWith(0);
    expect(onFinish).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(2_000);
    expect(onFinish).toHaveBeenCalledTimes(1);
  });

  it('reminder=true 在剩余 10 秒切到最小阈值的内置提醒色', async () => {
    const wrapper = mount(Countdown, {
      props: { value: Date.now() + 11_000, reminder: true },
    });
    await nextTick();

    // 11 秒已命中 60 秒的橙色档
    expect(wrapper.attributes('data-reminding')).toBe('');
    expect(
      (wrapper.element as HTMLElement).style.getPropertyValue(
        '--animal-countdown-reminder-color',
      ),
    ).toBe('#c77c34');

    await vi.advanceTimersByTimeAsync(1_000);
    await nextTick();

    // 10 秒时同时命中 60 / 10 两档，取阈值最小的红色
    expect(wrapper.attributes('data-reminding')).toBe('');
    expect(
      (wrapper.element as HTMLElement).style.getPropertyValue(
        '--animal-countdown-reminder-color',
      ),
    ).toBe('var(--animal-error-color, #e05a5a)');
  });

  it('reminder 数组完全替换内置规则', async () => {
    const wrapper = mount(Countdown, {
      props: {
        value: Date.now() + 6_000,
        reminder: [{ seconds: 5, color: 'rgb(1, 2, 3)' }],
      },
    });
    await nextTick();

    expect(wrapper.attributes('data-reminding')).toBeUndefined();

    await vi.advanceTimersByTimeAsync(1_000);
    await nextTick();

    expect(wrapper.attributes('data-reminding')).toBe('');
    expect(
      (wrapper.element as HTMLElement).style.getPropertyValue(
        '--animal-countdown-reminder-color',
      ),
    ).toBe('rgb(1, 2, 3)');
  });

  it('shake 进入抖动档，剩余 3 秒再进入 urgent，无 IO 时视为可见', async () => {
    const wrapper = mount(Countdown, {
      props: { value: Date.now() + 5_000, shake: true },
    });
    await nextTick();

    expect(wrapper.attributes('data-shaking')).toBe('');
    expect(wrapper.attributes('data-urgent')).toBeUndefined();
    expect(
      (wrapper.find('[data-part="group"]').element as HTMLElement).style.animationPlayState,
    ).toBe('running');

    await vi.advanceTimersByTimeAsync(2_000);
    await nextTick();

    expect(wrapper.attributes('data-urgent')).toBe('');
  });

  it('IntersectionObserver 离屏时暂停抖动，回到视口恢复', async () => {
    let observerCallback: IntersectionObserverCallback | undefined;
    class FakeIntersectionObserver {
      constructor(callback: IntersectionObserverCallback) {
        observerCallback = callback;
      }
      observe() {}
      disconnect() {}
    }
    vi.stubGlobal('IntersectionObserver', FakeIntersectionObserver);

    const wrapper = mount(Countdown, {
      props: { value: Date.now() + 5_000, shake: true },
    });
    await nextTick();

    const group = () => wrapper.find('[data-part="group"]').element as HTMLElement;
    expect(group().style.animationPlayState).toBe('paused');

    observerCallback?.(
      [{ isIntersecting: true } as IntersectionObserverEntry],
      {} as IntersectionObserver,
    );
    await nextTick();
    expect(group().style.animationPlayState).toBe('running');

    observerCallback?.(
      [{ isIntersecting: false } as IntersectionObserverEntry],
      {} as IntersectionObserver,
    );
    await nextTick();
    expect(group().style.animationPlayState).toBe('paused');
  });

  it('value 变化时用新 deadline 重新起表', async () => {
    const onChange = vi.fn();
    const wrapper = mount(Countdown, {
      props: { value: Date.now() + 10_000, onChange },
    });
    await nextTick();

    await wrapper.setProps({ value: Date.now() + 2_000 });
    await nextTick();

    expect(onChange).toHaveBeenLastCalledWith(2_000);
    expect(wrapper.find('[data-part="srOnly"]').text()).toBe('00:00:02');
  });
});

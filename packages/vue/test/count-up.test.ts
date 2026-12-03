import { enableAutoUnmount, mount } from '@vue/test-utils';
import { h, nextTick } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';

import { CountUp } from '../src/count-up/index.js';
import type { CountUpRenderState } from '../src/count-up/index.js';

enableAutoUnmount(afterEach);

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

/** 可手动推进的 rAF，避免依赖真实时间。 */
function stubFrames() {
  const frames = new Map<number, FrameRequestCallback>();
  let nextId = 0;

  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    const id = nextId + 1;
    nextId = id;
    frames.set(id, callback);
    return id;
  });
  vi.stubGlobal('cancelAnimationFrame', (id: number) => {
    frames.delete(id);
  });

  return {
    tick(timestamp: number) {
      let first: [number, FrameRequestCallback] | undefined;
      for (const entry of frames) {
        first = entry;
        break;
      }
      if (!first) return;
      frames.delete(first[0]);
      first[1](timestamp);
    },
    pending: () => frames.size,
  };
}

describe('CountUp', () => {
  it('root 类名 / role / 默认格式化与 srOnly', () => {
    const wrapper = mount(CountUp, { props: { end: 1234 } });

    expect(wrapper.classes()).toEqual([
      'animal-count-up',
      'animal-count-up--middle',
      'animal-count-up--default',
    ]);
    expect(wrapper.attributes('data-part')).toBe('root');
    expect(wrapper.attributes('role')).toBe('status');
    expect(wrapper.attributes('data-counting')).toBeUndefined();
    expect(wrapper.attributes('data-celebrating')).toBeUndefined();
    expect(wrapper.attributes('data-bordered')).toBeUndefined();

    expect(wrapper.find('[data-part="plateWrap"]').classes()).toEqual([
      'animal-count-up__plate-wrap',
    ]);
    expect(wrapper.find('[data-part="plate"]').classes()).toEqual(['animal-count-up__plate']);
    expect(wrapper.find('[data-part="plate"]').attributes('aria-hidden')).toBe('true');
    expect(wrapper.find('[data-part="number"]').classes()).toEqual([
      'animal-count-up__number',
    ]);
    expect(wrapper.find('[data-part="number"]').text()).toBe('0');
    expect(wrapper.find('[data-part="srOnly"]').classes()).toEqual([
      'animal-count-up__sr-only',
    ]);
    expect(wrapper.find('[data-part="srOnly"]').text()).toBe('0');
  });

  it('小数位 / 千分位 / prefix / suffix / bordered 按契约输出', async () => {
    const wrapper = mount(CountUp, {
      props: {
        end: 1234.5,
        decimalPlaces: 2,
        thousandsSeparator: ',',
        prefix: '¥',
        suffix: '元',
        size: 'large',
        variant: 'island',
        bordered: true,
      },
    });
    await nextTick();

    expect(wrapper.classes()).toEqual([
      'animal-count-up',
      'animal-count-up--large',
      'animal-count-up--island',
    ]);
    expect(wrapper.attributes('data-bordered')).toBe('');
    expect(wrapper.find('[data-part="number"]').text()).toBe('0.00');
    expect(wrapper.findAll('[data-part="affix"]').map((node) => node.text())).toEqual([
      '¥',
      '元',
    ]);

    (wrapper.vm as unknown as { reset: (value?: number) => void }).reset(1234.5);
    await nextTick();

    expect(wrapper.find('[data-part="number"]').text()).toBe('1,234.50');
    expect(wrapper.find('[data-part="srOnly"]').text()).toBe('1,234.50');
  });

  it('formatter 完全接管数字文案', async () => {
    const wrapper = mount(CountUp, {
      props: { end: 99, formatter: (value: number) => `${value.toFixed(0)}%` },
    });
    await nextTick();

    expect(wrapper.find('[data-part="number"]').text()).toBe('0%');
  });

  it('rAF 时间轴按缓动推进，只在结束时提交终点并播报最终值', async () => {
    vi.useFakeTimers();
    const frames = stubFrames();
    const onUpdate = vi.fn();
    const onComplete = vi.fn();

    const wrapper = mount(CountUp, {
      props: {
        start: 0,
        end: 100,
        duration: 1,
        isCounting: true,
        easing: 'linear',
        onUpdate,
        onComplete,
      },
    });
    await nextTick();

    expect(wrapper.attributes('data-counting')).toBe('');
    expect(wrapper.find('[data-part="srOnly"]').text()).toBe('');
    expect(frames.pending()).toBe(1);

    frames.tick(0);
    await nextTick();
    frames.tick(500);
    await nextTick();

    expect(wrapper.find('[data-part="number"]').text()).toBe('50');
    expect(onUpdate).toHaveBeenLastCalledWith(50);

    frames.tick(1_000);
    await nextTick();

    expect(wrapper.find('[data-part="number"]').text()).toBe('100');
    expect(wrapper.attributes('data-counting')).toBeUndefined();
    expect(onUpdate).toHaveBeenLastCalledWith(100);
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith(1);
    expect(wrapper.find('[data-part="srOnly"]').text()).toBe('100');
  });

  it('isCounting 改回 false 暂停并保留当前值，再开启从暂停处继续', async () => {
    const frames = stubFrames();
    const wrapper = mount(CountUp, {
      props: { start: 0, end: 100, duration: 1, isCounting: true, easing: 'linear' },
    });
    await nextTick();

    frames.tick(0);
    await nextTick();
    frames.tick(400);
    await nextTick();
    expect(wrapper.find('[data-part="number"]').text()).toBe('40');

    await wrapper.setProps({ isCounting: false });
    expect(wrapper.attributes('data-counting')).toBeUndefined();
    expect(frames.pending()).toBe(0);

    await wrapper.setProps({ isCounting: true });
    expect(wrapper.attributes('data-counting')).toBe('');
    expect(frames.pending()).toBe(1);

    frames.tick(900);
    await nextTick();
    frames.tick(1_500);
    await nextTick();

    expect(wrapper.find('[data-part="number"]').text()).toBe('100');
  });

  it('duration=0 直接到位并触发 onComplete(0)', async () => {
    vi.useFakeTimers();
    const onComplete = vi.fn();
    const wrapper = mount(CountUp, {
      props: { end: 42, duration: 0, isCounting: true, onComplete },
    });
    await nextTick();

    expect(wrapper.find('[data-part="number"]').text()).toBe('42');
    expect(wrapper.attributes('data-counting')).toBeUndefined();
    expect(wrapper.find('[data-part="srOnly"]').text()).toBe('42');
    expect(onComplete).toHaveBeenCalledWith(0);
  });

  it('celebrate 渲染 effects / ring ×2 / sparkle ×4 / 贴纸，900ms 后摘掉', async () => {
    vi.useFakeTimers();
    const wrapper = mount(CountUp, {
      props: { end: 7, duration: 0, isCounting: true, celebrate: { text: '完成' } },
    });
    await nextTick();

    expect(wrapper.attributes('data-celebrating')).toBe('');
    const effects = wrapper.find('[data-part="effects"]');
    expect(effects.classes()).toEqual(['animal-count-up__effects']);
    expect(effects.attributes('aria-hidden')).toBe('true');
    expect(wrapper.findAll('[data-part="ring"]')).toHaveLength(2);
    expect(wrapper.findAll('[data-part="sparkle"]')).toHaveLength(4);
    expect(wrapper.find('[data-part="badge"]').text()).toBe('完成');

    await vi.advanceTimersByTimeAsync(900);
    await nextTick();

    expect(wrapper.attributes('data-celebrating')).toBeUndefined();
    expect(wrapper.find('[data-part="effects"]').exists()).toBe(false);
  });

  it('onComplete 返回 shouldRepeat 时按 delay 重播', async () => {
    vi.useFakeTimers();
    const onComplete = vi.fn(() => ({ shouldRepeat: true, delay: 0.5, newStartAt: 0 }));

    mount(CountUp, {
      props: { start: 0, end: 5, duration: 0, isCounting: true, onComplete },
    });
    await nextTick();

    expect(onComplete).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(499);
    expect(onComplete).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(1);
    await nextTick();
    expect(onComplete).toHaveBeenCalledTimes(2);
  });

  it('children 是作用域插槽，收到 { value, reset } 并完全接管数字渲染', async () => {
    let state: CountUpRenderState | undefined;
    const wrapper = mount(CountUp, {
      props: { end: 100 },
      slots: {
        default: (slotState: CountUpRenderState) => {
          state = slotState;
          return h('span', { class: 'custom-number' }, `v=${slotState.value}`);
        },
      },
    });
    await nextTick();

    expect(wrapper.find('[data-part="number"]').text()).toBe('v=0');
    expect(wrapper.find('.custom-number').exists()).toBe(true);

    state?.reset(50);
    await nextTick();

    expect(wrapper.find('[data-part="number"]').text()).toBe('v=50');
  });
});

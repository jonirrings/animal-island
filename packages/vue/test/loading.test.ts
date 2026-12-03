import { enableAutoUnmount, mount } from '@vue/test-utils';
import { nextTick } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';

import { Loading } from '../src/loading/index.js';

enableAutoUnmount(afterEach);

afterEach(() => {
  vi.useRealTimers();
});

describe('Loading', () => {
  it('默认 snow：root 类名、雪花数量与 part 类名', () => {
    const wrapper = mount(Loading);

    expect(wrapper.classes()).toEqual(['animal-loading', 'animal-loading--snow']);
    expect(wrapper.attributes('data-part')).toBe('root');
    expect(wrapper.attributes('role')).toBe('status');
    expect(wrapper.element.style.zIndex).toBe('3000');

    expect(wrapper.find('[data-part="snow"]').classes()).toEqual(['animal-loading__snow']);
    expect(wrapper.findAll('[data-part="flake"]')).toHaveLength(50);
    expect(wrapper.find('[data-part="flake"]').classes()).toEqual(['animal-loading__flake']);
    expect(wrapper.find('[data-part="flake"]').attributes('style')).toContain('animation-duration');
    expect(wrapper.find('[data-part="vignette"]').classes()).toEqual([
      'animal-loading__vignette',
    ]);
    expect(wrapper.find('[data-part="srOnly"]').classes()).toEqual([
      'animal-loading__sr-only',
    ]);
    expect(wrapper.find('[data-part="srOnly"]').text()).toBe('加载中');
  });

  it('tip 存在时渲染 tip，不渲染 srOnly；class/style 合并在内置类名之后', () => {
    const wrapper = mount(Loading, {
      props: { tip: '拼命加载中', zIndex: 1234 },
      attrs: { class: 'my-loading', style: { color: 'red' } },
    });

    const root = wrapper.element as HTMLElement;
    expect(root.className).toBe('animal-loading animal-loading--snow my-loading');
    expect(root.style.zIndex).toBe('1234');
    expect(root.style.color).toBe('red');

    expect(wrapper.find('[data-part="tip"]').classes()).toEqual(['animal-loading__tip']);
    expect(wrapper.find('[data-part="tip"]').text()).toBe('拼命加载中');
    expect(wrapper.find('[data-part="srOnly"]').exists()).toBe(false);
  });

  it('active=false 时首帧不渲染', () => {
    const wrapper = mount(Loading, { props: { active: false } });

    expect(wrapper.find('[data-part="root"]').exists()).toBe(false);
  });

  it('delay 之前不显示，延迟结束后显示', async () => {
    vi.useFakeTimers();
    const wrapper = mount(Loading, { props: { delay: 200 } });

    expect(wrapper.find('[data-part="root"]').exists()).toBe(false);

    await vi.advanceTimersByTimeAsync(199);
    await nextTick();
    expect(wrapper.find('[data-part="root"]').exists()).toBe(false);

    await vi.advanceTimersByTimeAsync(1);
    await nextTick();
    expect(wrapper.find('[data-part="root"]').exists()).toBe(true);
  });

  it('active 改回 false：data-exiting + 淡出时长，到时卸载', async () => {
    vi.useFakeTimers();
    const wrapper = mount(Loading, { props: { fadeDuration: 0.4 } });

    await wrapper.setProps({ active: false });

    const root = wrapper.find('[data-part="root"]');
    expect(root.attributes('data-exiting')).toBe('');
    expect((root.element as HTMLElement).style.transitionDuration).toBe('0.4s');

    await vi.advanceTimersByTimeAsync(399);
    await nextTick();
    expect(wrapper.find('[data-part="root"]').exists()).toBe(true);

    await vi.advanceTimersByTimeAsync(1);
    await nextTick();
    expect(wrapper.find('[data-part="root"]').exists()).toBe(false);
  });

  it('淡出途中恢复 active 会取消卸载', async () => {
    vi.useFakeTimers();
    const wrapper = mount(Loading, { props: { fadeDuration: 0.6 } });

    await wrapper.setProps({ active: false });
    await vi.advanceTimersByTimeAsync(200);
    await wrapper.setProps({ active: true });
    await vi.advanceTimersByTimeAsync(1_000);
    await nextTick();

    expect(wrapper.find('[data-part="root"]').exists()).toBe(true);
    expect(wrapper.find('[data-part="root"]').attributes('data-exiting')).toBeUndefined();
  });

  it('circle：帆船插画零 id，四条波浪 path，波浪滚动距离由内联变量下发', () => {
    const wrapper = mount(Loading, { props: { type: 'circle' } });

    expect(wrapper.classes()).toEqual(['animal-loading', 'animal-loading--circle']);
    expect(wrapper.find('[data-part="snow"]').exists()).toBe(false);
    expect(wrapper.find('[data-part="vignette"]').exists()).toBe(false);

    expect(wrapper.find('[data-part="sailboat"]').classes()).toEqual([
      'animal-loading__sailboat',
    ]);
    expect(wrapper.find('.animal-loading__boat').exists()).toBe(true);
    expect(wrapper.find('.animal-loading__wave').exists()).toBe(true);
    expect(wrapper.findAll('.animal-loading__wave path')).toHaveLength(4);
    expect(wrapper.find('.animal-loading__wave').attributes('style')).toContain(
      '--animal-sailboat-wave-scroll: 28.74px',
    );

    const html = wrapper.html();
    expect(wrapper.find('clipPath').exists()).toBe(false);
    expect(wrapper.find('use').exists()).toBe(false);
    expect(html).not.toContain('<clipPath');
    expect(html).not.toContain('<use');
    expect(html).not.toContain(' id="');
  });

  it('showBoat=false 时 circle 只留遮罩', () => {
    const wrapper = mount(Loading, { props: { type: 'circle', showBoat: false } });

    expect(wrapper.find('[data-part="sailboat"]').exists()).toBe(false);
    expect(wrapper.attributes('data-part')).toBe('root');
  });

  it('circle 退出时 data-masking 并由 JS 写入覆盖对角线的半径', async () => {
    vi.useFakeTimers();
    const wrapper = mount(Loading, { props: { type: 'circle', fadeDuration: 0.5 } });

    await wrapper.setProps({ active: false });
    await nextTick();

    const root = wrapper.find('[data-part="root"]');
    expect(root.attributes('data-exiting')).toBe('');
    expect(root.attributes('data-masking')).toBe('');

    const element = root.element as HTMLElement;
    expect(element.style.getPropertyValue('--animal-loading-mask-duration')).toBe('0.5s');
    const radius = Number.parseFloat(
      element.style.getPropertyValue('--animal-loading-mask-r'),
    );
    expect(radius).toBeGreaterThan(0);
  });
});

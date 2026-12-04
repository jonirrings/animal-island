import { enableAutoUnmount, mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import { h, nextTick } from 'vue';

import { Carousel } from '../src/carousel/index.js';

enableAutoUnmount(afterEach);

const items = () => [
  h('div', null, '海滩'),
  h('div', null, '广场'),
  h('div', null, '博物馆'),
];

const activeSlide = (wrapper: ReturnType<typeof mount>) =>
  wrapper.find('[data-part="slide"][data-active]');

describe('Carousel', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('region 与 slide 的语义符合契约', () => {
    const wrapper = mount(Carousel, { props: { items: items() } });
    const root = wrapper.find('[data-part="root"]');

    expect(root.element.tagName).toBe('SECTION');
    expect(root.attributes('role')).toBe('region');
    expect(root.attributes('aria-roledescription')).toBe('carousel');
    expect(root.attributes('aria-label')).toBe('轮播图');
    expect(root.attributes('tabindex')).toBe('0');
    expect(root.classes()).toEqual(['animal-carousel']);

    const slides = wrapper.findAll('[data-part="slide"]');
    expect(slides).toHaveLength(3);
    expect(slides[0].attributes('aria-label')).toBe('第 1 张，共 3 张');
    expect(slides[0].attributes('aria-hidden')).toBe('false');
    expect(slides[0].attributes('data-active')).toBe('');
    expect(slides[1].attributes('aria-hidden')).toBe('true');
    expect(slides[1].attributes('data-active')).toBeUndefined();
  });

  it('点击箭头与圆点切换', async () => {
    const wrapper = mount(Carousel, { props: { items: items() } });

    await wrapper.find('[data-part="next"]').trigger('click');
    expect(wrapper.emitted('change')).toEqual([[1]]);
    expect(activeSlide(wrapper).text()).toBe('广场');

    await wrapper.findAll('[data-part="dot"]')[2].trigger('click');
    expect(wrapper.emitted('change')).toEqual([[1], [2]]);
    expect(activeSlide(wrapper).text()).toBe('博物馆');

    await wrapper.find('[data-part="prev"]').trigger('click');
    expect(wrapper.emitted('change')!.at(-1)).toEqual([1]);

    const dot = wrapper.findAll('[data-part="dot"]')[1];
    expect(dot.attributes('aria-current')).toBe('true');
    expect(dot.attributes('data-active')).toBe('');
  });

  it('受控 activeIndex 不自行改变', async () => {
    const wrapper = mount(Carousel, { props: { items: items(), activeIndex: 0 } });

    await wrapper.find('[data-part="next"]').trigger('click');
    expect(wrapper.emitted('change')).toEqual([[1]]);
    expect(activeSlide(wrapper).text()).toBe('海滩');
  });

  it('方向键、Home 与 End 导航', async () => {
    const wrapper = mount(Carousel, { props: { items: items() } });
    const root = wrapper.find('[data-part="root"]');

    await root.trigger('keydown', { key: 'ArrowRight' });
    expect(activeSlide(wrapper).text()).toBe('广场');

    await root.trigger('keydown', { key: 'End' });
    expect(activeSlide(wrapper).text()).toBe('博物馆');

    await root.trigger('keydown', { key: 'ArrowRight' });
    expect(activeSlide(wrapper).text()).toBe('海滩');

    await root.trigger('keydown', { key: 'ArrowLeft' });
    expect(activeSlide(wrapper).text()).toBe('博物馆');

    await root.trigger('keydown', { key: 'Home' });
    expect(activeSlide(wrapper).text()).toBe('海滩');
  });

  it('父级 preventDefault 后不再处理按键', async () => {
    const wrapper = mount(Carousel, {
      props: { items: items() },
      attrs: {
        onKeydown: (event: KeyboardEvent) => {
          if (event.key === 'ArrowRight') event.preventDefault();
        },
      },
    });

    await wrapper.find('[data-part="root"]').trigger('keydown', { key: 'ArrowRight' });
    expect(activeSlide(wrapper).text()).toBe('海滩');
  });

  it('autoplay 按间隔切换', async () => {
    vi.useFakeTimers();
    const wrapper = mount(Carousel, {
      props: { items: items(), autoplay: true, interval: 2_000 },
    });

    vi.advanceTimersByTime(2_000);
    await nextTick();
    expect(wrapper.emitted('change')).toEqual([[1]]);
    expect(activeSlide(wrapper).text()).toBe('广场');
  });

  it('interval 低于 1000ms 时按 1000ms 处理', async () => {
    vi.useFakeTimers();
    const wrapper = mount(Carousel, {
      props: { items: items(), autoplay: true, interval: 10 },
    });

    vi.advanceTimersByTime(999);
    await nextTick();
    expect(wrapper.emitted('change')).toBeUndefined();

    vi.advanceTimersByTime(1);
    await nextTick();
    expect(wrapper.emitted('change')).toEqual([[1]]);
  });

  it('焦点进入后暂停，并可从播放控制恢复', async () => {
    vi.useFakeTimers();
    const wrapper = mount(Carousel, {
      props: { items: items(), autoplay: true, interval: 1_000 },
    });
    const root = wrapper.find('[data-part="root"]');

    await root.trigger('focusin');
    expect(wrapper.find('[data-part="rotationControl"]').attributes('aria-label')).toBe(
      '继续自动播放',
    );

    vi.advanceTimersByTime(3_000);
    await nextTick();
    expect(wrapper.emitted('change')).toBeUndefined();

    await wrapper.find('[data-part="rotationControl"]').trigger('click');
    expect(wrapper.find('[data-part="rotationControl"]').attributes('aria-label')).toBe(
      '暂停自动播放',
    );

    vi.advanceTimersByTime(1_000);
    await nextTick();
    expect(wrapper.emitted('change')).toEqual([[1]]);
  });

  it('鼠标悬停暂停，离开后恢复', async () => {
    vi.useFakeTimers();
    const wrapper = mount(Carousel, {
      props: { items: items(), autoplay: true, interval: 1_000 },
    });
    const root = wrapper.find('[data-part="root"]');

    await root.trigger('mouseenter');
    vi.advanceTimersByTime(2_000);
    await nextTick();
    expect(wrapper.emitted('change')).toBeUndefined();

    await root.trigger('mouseleave');
    vi.advanceTimersByTime(1_000);
    await nextTick();
    expect(wrapper.emitted('change')).toEqual([[1]]);
  });

  it('非循环模式在边界禁用箭头', async () => {
    const wrapper = mount(Carousel, { props: { items: items(), loop: false } });

    expect(wrapper.find('[data-part="prev"]').attributes('disabled')).toBeDefined();
    await wrapper.findAll('[data-part="dot"]')[2].trigger('click');
    expect(wrapper.find('[data-part="next"]').attributes('disabled')).toBeDefined();
  });

  it('可隐藏箭头与圆点，单张内容不渲染控制器', async () => {
    const wrapper = mount(Carousel, {
      props: { items: items(), showArrows: false, showDots: false },
    });
    expect(wrapper.find('[data-part="prev"]').exists()).toBe(false);
    expect(wrapper.find('[data-part="dots"]').exists()).toBe(false);

    await wrapper.setProps({ items: [h('div', null, '海滩')] });
    expect(wrapper.find('[data-part="prev"]').exists()).toBe(false);
    expect(wrapper.find('[data-part="dots"]').exists()).toBe(false);
  });

  it('messages 可覆盖无障碍文案与模板', () => {
    const wrapper = mount(Carousel, {
      props: {
        items: items(),
        messages: {
          ariaLabel: '岛屿照片',
          slideLabel: 'Slide {index} of {total}',
          next: 'Next',
        },
      },
    });

    expect(wrapper.find('[data-part="root"]').attributes('aria-label')).toBe('岛屿照片');
    expect(wrapper.find('[data-part="slide"]').attributes('aria-label')).toBe('Slide 1 of 3');
    expect(wrapper.find('[data-part="next"]').attributes('aria-label')).toBe('Next');
  });
});

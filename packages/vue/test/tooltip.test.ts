import { enableAutoUnmount, mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import { nextTick } from 'vue';

import { Tooltip } from '../src/tooltip/index.js';

enableAutoUnmount(afterEach);

type Wrapper = ReturnType<typeof mount>;

const part = (wrapper: Wrapper, name: string) =>
  wrapper.find<HTMLElement>(`[data-part="${name}"]`);

const mountWithButton = (props: Record<string, unknown> = {}) =>
  mount(Tooltip, {
    props: { title: '提示', ...props },
    slots: { default: '<button type="button">悬停</button>' },
  });

describe('Tooltip', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('root 是 div，触发元素包在 trigger part 里', () => {
    const wrapper = mountWithButton();
    const root = part(wrapper, 'root');
    const trigger = part(wrapper, 'trigger');

    expect(root.element.tagName).toBe('DIV');
    expect(root.classes()).toEqual(['animal-tooltip']);
    expect(trigger.classes()).toEqual(['animal-tooltip__trigger']);
    expect(trigger.find('button').text()).toBe('悬停');
  });

  it('初始为 closed：data-state、aria-hidden 与 aria-describedby 一致', () => {
    const wrapper = mountWithButton();
    const bubble = part(wrapper, 'bubble');

    expect(bubble.attributes('data-state')).toBe('closed');
    expect(bubble.attributes('aria-hidden')).toBe('true');
    expect(bubble.attributes('role')).toBe('tooltip');
    expect(part(wrapper, 'trigger').attributes('aria-describedby')).toBeUndefined();
    expect(part(wrapper, 'content').text()).toBe('提示');
  });

  it('hover 显示，离开后延迟 100ms 隐藏', async () => {
    vi.useFakeTimers();
    const wrapper = mountWithButton();
    const trigger = part(wrapper, 'trigger');
    const bubble = part(wrapper, 'bubble');

    await trigger.trigger('mouseenter');
    expect(bubble.attributes('data-state')).toBe('open');
    expect(bubble.attributes('aria-hidden')).toBe('false');
    expect(trigger.attributes('aria-describedby')).toBe(bubble.attributes('id'));

    await trigger.trigger('mouseleave');
    await nextTick();
    expect(bubble.attributes('data-state')).toBe('open');

    vi.advanceTimersByTime(100);
    await nextTick();
    expect(bubble.attributes('data-state')).toBe('closed');
    expect(trigger.attributes('aria-describedby')).toBeUndefined();
  });

  it('鼠标从触发元素移到气泡不会闪烁', async () => {
    vi.useFakeTimers();
    const wrapper = mountWithButton();
    const trigger = part(wrapper, 'trigger');
    const bubble = part(wrapper, 'bubble');

    await trigger.trigger('mouseenter');
    await trigger.trigger('mouseleave');
    await bubble.trigger('mouseenter');

    vi.advanceTimersByTime(100);
    await nextTick();
    expect(bubble.attributes('data-state')).toBe('open');
  });

  it('trigger="focus" 在聚焦时显示、失焦时隐藏', async () => {
    vi.useFakeTimers();
    const wrapper = mountWithButton({ trigger: 'focus' });
    const trigger = part(wrapper, 'trigger');
    const bubble = part(wrapper, 'bubble');

    await trigger.trigger('focusin');
    expect(bubble.attributes('data-state')).toBe('open');

    await trigger.trigger('focusout');
    vi.advanceTimersByTime(100);
    await nextTick();
    expect(bubble.attributes('data-state')).toBe('closed');
  });

  it('trigger="click" 每次点击切换', async () => {
    vi.useFakeTimers();
    const wrapper = mountWithButton({ trigger: 'click' });
    const trigger = part(wrapper, 'trigger');
    const bubble = part(wrapper, 'bubble');

    await trigger.trigger('click');
    expect(bubble.attributes('data-state')).toBe('open');

    await trigger.trigger('click');
    expect(bubble.attributes('data-state')).toBe('closed');
  });

  it('placement 决定气泡的修饰符类名', () => {
    const wrapper = mountWithButton({ placement: 'bottom-start' });

    expect(part(wrapper, 'bubble').classes()).toEqual([
      'animal-tooltip__bubble',
      'animal-tooltip__bubble--bottom-start',
      'animal-tooltip__bubble--bordered',
    ]);
  });

  it('bordered=false 换成 borderless 修饰符', () => {
    const wrapper = mountWithButton({ bordered: false });

    expect(part(wrapper, 'bubble').classes()).toContain('animal-tooltip__bubble--borderless');
    expect(part(wrapper, 'bubble').classes()).not.toContain('animal-tooltip__bubble--bordered');
  });

  it('island 变体渲染有机轮廓 SVG，clip-path 指向自己的 clipPath', () => {
    const wrapper = mountWithButton({ variant: 'island' });
    const bubble = part(wrapper, 'bubble');
    const body = part(wrapper, 'islandBody');
    const svg = part(wrapper, 'islandSvg');
    const content = part(wrapper, 'islandContent');

    expect(bubble.classes()).toContain('animal-tooltip__bubble--island');
    expect(body.classes()).toEqual(['animal-tooltip__island-body']);
    expect(svg.find('clipPath').exists()).toBe(true);
    expect(svg.find('path').exists()).toBe(true);

    const clipId = svg.find('clipPath').attributes('id')!;
    expect(clipId).toMatch(/^animal-tooltip-clip-/);
    expect(content.attributes('style')).toContain(clipId);
    expect(part(wrapper, 'content').text()).toBe('提示');
  });

  it('island + borderless 不画描边路径', () => {
    const wrapper = mountWithButton({ variant: 'island', bordered: false });

    expect(part(wrapper, 'islandSvg').find('path[stroke]').exists()).toBe(false);
  });

  it('className 追加在 root 之后，其余属性透传到 root', () => {
    const wrapper = mountWithButton({ className: 'mine', 'aria-label': '岛屿提示', id: 'tip-root' });
    const root = part(wrapper, 'root');

    expect(root.classes()).toEqual(['animal-tooltip', 'mine']);
    expect(root.attributes('aria-label')).toBe('岛屿提示');
    expect(root.attributes('id')).toBe('tip-root');
  });

  it('title 插槽优先于 title prop', () => {
    const wrapper = mount(Tooltip, {
      props: { title: 'prop 文案' },
      slots: {
        default: '<button type="button">悬停</button>',
        title: '<strong>插槽文案</strong>',
      },
    });

    expect(part(wrapper, 'content').find('strong').text()).toBe('插槽文案');
  });

  it('卸载时清理未触发的隐藏定时器', async () => {
    vi.useFakeTimers();
    const wrapper = mountWithButton();

    await part(wrapper, 'trigger').trigger('mouseenter');
    await part(wrapper, 'trigger').trigger('mouseleave');

    wrapper.unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});

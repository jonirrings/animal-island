import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vite-plus/test';

import { Badge } from '../src/badge/index.js';

const indicator = (wrapper: ReturnType<typeof mount>) =>
  wrapper.find('[data-part="indicator"]');

describe('Badge', () => {
  it('indicator 类名顺序固定：块 → size → circle → color', () => {
    const wrapper = mount(Badge, { props: { count: 5 } });

    expect(indicator(wrapper).classes()).toEqual([
      'animal-badge__indicator',
      'animal-badge--medium',
      'animal-badge--circle',
      'animal-badge--color-app-red',
    ]);
  });

  it('数字封顶为 99+，且不再判为正圆', () => {
    const wrapper = mount(Badge, { props: { count: 100 } });

    expect(indicator(wrapper).text()).toBe('99+');
    expect(indicator(wrapper).classes()).not.toContain('animal-badge--circle');
  });

  it('dot 用 data-dot 表达，不产生 --dot 类名', () => {
    const wrapper = mount(Badge, { props: { count: 5, dot: true } });

    expect(indicator(wrapper).attributes('data-dot')).toBe('');
    expect(indicator(wrapper).classes()).not.toContain('animal-badge--dot');
  });

  it('无默认插槽时 root 带 data-standalone', () => {
    const wrapper = mount(Badge, { props: { count: 5 } });

    expect(wrapper.attributes('data-standalone')).toBe('');
  });

  it('有默认插槽时不带 data-standalone', () => {
    const wrapper = mount(Badge, { props: { count: 5 }, slots: { default: '消息' } });

    expect(wrapper.attributes('data-standalone')).toBeUndefined();
    expect(wrapper.text()).toContain('消息');
  });

  it('count 为 0 默认隐藏，showZero 时显示', () => {
    const hidden = mount(Badge, { props: { count: 0 } });
    expect(indicator(hidden).exists()).toBe(false);

    const shown = mount(Badge, { props: { count: 0, showZero: true } });
    expect(indicator(shown).text()).toBe('0');
  });

  it('#count 插槽优先于 count prop', () => {
    const wrapper = mount(Badge, { props: { count: 5 }, slots: { count: 'new' } });

    expect(indicator(wrapper).text()).toBe('new');
  });

  it('title 用未封顶的真实数值，且不落到根元素', () => {
    const wrapper = mount(Badge, { props: { count: 100 } });

    expect(indicator(wrapper).attributes('title')).toBe('100');
    expect(wrapper.attributes('title')).toBeUndefined();
  });
});

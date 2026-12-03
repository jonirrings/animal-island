import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vite-plus/test';

import { Card } from '../src/card/index.js';

describe('Card', () => {
  it('类名顺序：块 → type → color → pattern', () => {
    const wrapper = mount(Card, {
      props: { type: 'dashed', color: 'app-blue', pattern: 'purple' },
      slots: { default: '内容' },
    });

    expect(wrapper.classes()).toEqual([
      'animal-card',
      'animal-card--dashed',
      'animal-card--color-app-blue',
      'animal-card--pattern-purple',
    ]);
  });

  it('默认值不产生多余修饰符', () => {
    const wrapper = mount(Card, { slots: { default: '内容' } });

    expect(wrapper.classes()).toEqual(['animal-card', 'animal-card--default']);
  });

  it('hoverable 用 data-hoverable', () => {
    const wrapper = mount(Card, { props: { hoverable: true }, slots: { default: '内容' } });

    expect(wrapper.attributes('data-hoverable')).toBe('');
    expect(wrapper.classes()).not.toContain('animal-card--hoverable');
  });
});

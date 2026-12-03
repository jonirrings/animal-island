import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vite-plus/test';

import { Title } from '../src/title/index.js';

describe('Title', () => {
  it('根元素类名顺序：块 → size → variant', () => {
    const wrapper = mount(Title, { slots: { default: '标题' } });

    expect(wrapper.classes()).toEqual([
      'animal-title',
      'animal-title--middle',
      'animal-title--ribbon',
    ]);
  });

  it('ribbon 的装饰层齐全且 aria-hidden', () => {
    const wrapper = mount(Title, { slots: { default: '标题' } });
    const ribbon = wrapper.find('[data-part="ribbon"]');

    expect(ribbon.findAll('[aria-hidden="true"]').length).toBe(5);
    expect(wrapper.find('[data-part="ribbonText"]').text()).toBe('标题');
  });

  it('layer 只有 layer > layerFront', () => {
    const wrapper = mount(Title, { props: { variant: 'layer' }, slots: { default: '标题' } });

    expect(wrapper.find('[data-part="layerFront"]').text()).toBe('标题');
    expect(wrapper.find('[data-part="ribbon"]').exists()).toBe(false);
  });

  it('color 非 default 时颜色类名落在装饰层', () => {
    const wrapper = mount(Title, { props: { color: 'app-pink' }, slots: { default: '标题' } });

    expect(wrapper.find('[data-part="ribbon"]').classes()).toEqual([
      'animal-title__ribbon',
      'animal-title--color-app-pink',
    ]);
  });
});

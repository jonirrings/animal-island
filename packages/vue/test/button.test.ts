import { mount } from '@vue/test-utils';
import { h } from 'vue';
import { describe, expect, it, vi } from 'vite-plus/test';

import { Button } from '../src/button/index.js';

describe('Button', () => {
  it('默认类名按 type → size 顺序输出', () => {
    const wrapper = mount(Button, { slots: { default: '确定' } });

    expect(wrapper.element.tagName).toBe('BUTTON');
    expect(wrapper.classes()).toEqual(['animal-btn', 'animal-btn--default', 'animal-btn--middle']);
  });

  it('修饰符顺序固定：type → size → danger → ghost → block', () => {
    const wrapper = mount(Button, {
      props: { type: 'primary', size: 'small', danger: true, ghost: true, block: true },
      slots: { default: '删除' },
    });

    expect(wrapper.classes()).toEqual([
      'animal-btn',
      'animal-btn--primary',
      'animal-btn--small',
      'animal-btn--danger',
      'animal-btn--ghost',
      'animal-btn--block',
    ]);
  });

  it('使用方 class 排在内置类名之后', () => {
    const wrapper = mount(Button, {
      attrs: { class: 'my-btn' },
      slots: { default: 'x' },
    });
    const classes = wrapper.classes();

    expect(classes).toContain('animal-btn');
    expect(classes[classes.length - 1]).toBe('my-btn');
  });

  it('根元素带 data-part="root"', () => {
    const wrapper = mount(Button, { slots: { default: 'x' } });

    expect(wrapper.attributes('data-part')).toBe('root');
  });

  it('loading 用 data-loading 表达，不产生 --loading 类名', () => {
    const wrapper = mount(Button, { props: { loading: true }, slots: { default: '加载' } });

    expect(wrapper.attributes('data-loading')).toBe('');
    expect(wrapper.classes()).not.toContain('animal-btn--loading');
    expect(wrapper.find('.animal-btn__loading-icon').exists()).toBe(true);
    expect(wrapper.find('[data-part="loadingIcon"]').exists()).toBe(true);
  });

  it('icon 与 loadingIcon 互斥：loading 时只渲染 loading 图标', () => {
    const wrapper = mount(Button, {
      props: { loading: true, icon: h('i', { class: 'custom-icon' }) },
      slots: { default: 'x' },
    });

    expect(wrapper.find('.custom-icon').exists()).toBe(false);
    expect(wrapper.find('[data-part="icon"]').exists()).toBe(false);
    expect(wrapper.find('[data-part="loadingIcon"]').exists()).toBe(true);
  });

  it('icon 渲染在 animal-btn__icon 里', () => {
    const wrapper = mount(Button, {
      props: { icon: h('i', { class: 'custom-icon' }, 'i') },
      slots: { default: 'x' },
    });

    expect(wrapper.find('[data-part="icon"] .custom-icon').exists()).toBe(true);
  });

  it('disabled 同时输出原生属性与 data-disabled', () => {
    const wrapper = mount(Button, { props: { disabled: true }, slots: { default: 'x' } });

    expect(wrapper.attributes('disabled')).toBeDefined();
    expect(wrapper.attributes('data-disabled')).toBe('');
  });

  it('children 包在 animal-btn__label 里', () => {
    const wrapper = mount(Button, { slots: { default: '文字' } });

    expect(wrapper.find('.animal-btn__label').text()).toBe('文字');
    expect(wrapper.find('.animal-btn__label').attributes('data-part')).toBe('label');
  });

  it('htmlType 映射到原生 type', () => {
    const wrapper = mount(Button, { props: { htmlType: 'submit' }, slots: { default: '提交' } });

    expect(wrapper.attributes('type')).toBe('submit');
  });

  it('点击事件透传给使用方', async () => {
    const onClick = vi.fn();
    const wrapper = mount(Button, {
      attrs: { onClick },
      slots: { default: 'x' },
    });

    await wrapper.trigger('click');

    expect(onClick).toHaveBeenCalledTimes(1);
  });
});

import { mount } from '@vue/test-utils';
import { h } from 'vue';
import { describe, expect, it, vi } from 'vite-plus/test';

import { Avatar, AvatarGroup } from '../src/avatar/index.js';

describe('Avatar', () => {
  it('根元素类名与 data-part', () => {
    const wrapper = mount(Avatar, { slots: { default: 'AB' } });

    expect(wrapper.classes()).toEqual(['animal-avatar']);
    expect(wrapper.attributes('data-part')).toBe('root');
  });

  it('shape=square 输出修饰符', () => {
    const wrapper = mount(Avatar, { props: { shape: 'square' }, slots: { default: 'AB' } });

    expect(wrapper.classes()).toEqual(['animal-avatar', 'animal-avatar--shape-square']);
  });

  it('预设尺寸与字号写在内联样式里', () => {
    const wrapper = mount(Avatar, { props: { size: 'large' }, slots: { default: 'AB' } });
    const style = wrapper.attributes('style') ?? '';

    expect(style).toContain('width: 48px');
    expect(style).toContain('font-size: 20px');
  });

  it('文字头像不带 role=img', () => {
    const wrapper = mount(Avatar, { slots: { default: 'AB' } });

    expect(wrapper.attributes('role')).toBeUndefined();
  });

  it('纯图标头像带 role=img 与 aria-label', () => {
    const wrapper = mount(Avatar);

    expect(wrapper.attributes('role')).toBe('img');
    expect(wrapper.attributes('aria-label')).toBe('avatar');
    expect(wrapper.attributes('data-placeholder')).toBe('');
  });

  it('有图时渲染 img 与 alt', () => {
    const wrapper = mount(Avatar, { props: { src: '/a.png', alt: '头像' } });
    const img = wrapper.find('[data-part="img"]');

    expect(img.attributes('src')).toBe('/a.png');
    expect(img.attributes('alt')).toBe('头像');
  });

  it('图片加载失败回退到占位内容', async () => {
    const wrapper = mount(Avatar, { props: { src: '/broken.png' }, slots: { default: 'FB' } });

    await wrapper.find('[data-part="img"]').trigger('error');
    expect(wrapper.find('[data-part="img"]').exists()).toBe(false);
    expect(wrapper.find('[data-part="string"]').text()).toBe('FB');
  });

  it('onError 返回 false 时保持图片', async () => {
    const onError = vi.fn(() => false);
    const wrapper = mount(Avatar, { props: { src: '/broken.png', onError } });

    await wrapper.find('[data-part="img"]').trigger('error');
    expect(onError).toHaveBeenCalledTimes(1);
    expect(wrapper.find('[data-part="img"]').exists()).toBe(true);
  });

  it('icon 优先于 children', () => {
    const wrapper = mount(Avatar, {
      props: { icon: h('span', 'ICON') },
      slots: { default: 'TEXT' },
    });

    expect(wrapper.find('[data-part="string"]').text()).toBe('ICON');
  });
});

describe('AvatarGroup', () => {
  it('超出 maxCount 折叠为 +N', () => {
    const wrapper = mount(AvatarGroup, {
      props: { maxCount: 2 },
      slots: { default: () => [h(Avatar, null, () => 'A'), h(Avatar, null, () => 'B'), h(Avatar, null, () => 'C')] },
    });

    expect(wrapper.findAll('.animal-avatar')).toHaveLength(2);
    expect(wrapper.find('[data-part="more"]').text()).toBe('+1');
  });

  it('组级 size 注入到未显式指定的子头像', () => {
    const wrapper = mount(AvatarGroup, {
      props: { size: 'small' },
      slots: { default: () => [h(Avatar, null, () => 'A')] },
    });
    const style = wrapper.find('.animal-avatar').attributes('style') ?? '';

    expect(style).toContain('width: 32px');
  });
});

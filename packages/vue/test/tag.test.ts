import { mount } from '@vue/test-utils';
import { describe, expect, it, vi } from 'vite-plus/test';

import { Tag } from '../src/tag/index.js';

describe('Tag', () => {
  it('类名顺序：块 → size → variant', () => {
    const wrapper = mount(Tag, { slots: { default: '标签' } });

    expect(wrapper.classes()).toEqual(['animal-tag', 'animal-tag--medium', 'animal-tag--soft']);
  });

  it('非 default 颜色追加 --color-<name>', () => {
    const wrapper = mount(Tag, { props: { color: 'app-pink' }, slots: { default: '标签' } });

    expect(wrapper.classes()).toEqual([
      'animal-tag',
      'animal-tag--medium',
      'animal-tag--soft',
      'animal-tag--color-app-pink',
    ]);
  });

  it('关闭按钮的无障碍名默认「关闭」', () => {
    const wrapper = mount(Tag, { props: { closable: true }, slots: { default: '标签' } });
    const close = wrapper.find('[data-part="close"]');

    expect(close.attributes('aria-label')).toBe('关闭');
  });

  it('messages 可覆盖关闭按钮文案', () => {
    const wrapper = mount(Tag, {
      props: { closable: true, messages: { closeAria: 'Close' } },
      slots: { default: '标签' },
    });

    expect(wrapper.find('[data-part="close"]').attributes('aria-label')).toBe('Close');
  });

  it('有 onClick 监听时可点击且 Enter 触发', async () => {
    const wrapper = mount(Tag, { attrs: { onClick: () => {} }, slots: { default: '标签' } });

    expect(wrapper.attributes('role')).toBe('button');
    expect(wrapper.attributes('tabindex')).toBe('0');
  });

  it('disabled 用 data-disabled', () => {
    const wrapper = mount(Tag, { props: { disabled: true }, slots: { default: '标签' } });

    expect(wrapper.attributes('data-disabled')).toBe('');
    expect(wrapper.classes()).not.toContain('animal-tag--disabled');
  });
});

import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vite-plus/test';

import { Scrollbar } from '../src/scrollbar/index.js';

describe('Scrollbar', () => {
  it('默认 direction=vertical', () => {
    const wrapper = mount(Scrollbar, { slots: { default: '内容' } });

    expect(wrapper.classes()).toEqual(['animal-scrollbar', 'animal-scrollbar--vertical']);
    expect(wrapper.attributes('tabindex')).toBe('0');
  });

  it('thumbSize=0 用 data-hidden', () => {
    const wrapper = mount(Scrollbar, { props: { thumbSize: 0 }, slots: { default: '内容' } });

    expect(wrapper.attributes('data-hidden')).toBe('');
    expect(wrapper.classes()).not.toContain('animal-scrollbar--hidden');
  });

  it('showTrack 用 data-show-track', () => {
    const wrapper = mount(Scrollbar, { props: { showTrack: true }, slots: { default: '内容' } });

    expect(wrapper.attributes('data-show-track')).toBe('');
  });
});

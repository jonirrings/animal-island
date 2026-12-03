import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vite-plus/test';

import { Background } from '../src/background/index.js';

describe('Background', () => {
  it('默认类型是 default', () => {
    const wrapper = mount(Background, { slots: { default: '内容' } });

    expect(wrapper.classes()).toEqual(['animal-background', 'animal-background--default']);
  });

  it('场景图类型只输出 data-scene', () => {
    const wrapper = mount(Background, { props: { type: 'coffee-break' }, slots: { default: '内容' } });

    expect(wrapper.attributes('data-scene')).toBe('coffee-break');
    expect(wrapper.attributes('style')).toBeUndefined();
  });
});

import { mount } from '@vue/test-utils';
import { h } from 'vue';
import { describe, expect, it } from 'vite-plus/test';

import { Divider } from '../src/divider/index.js';

describe('Divider', () => {
  it('默认类型是 dashed-brown', () => {
    const wrapper = mount(Divider);

    expect(wrapper.classes()).toEqual(['animal-divider', 'animal-divider--dashed-brown']);
    expect(wrapper.attributes('data-part')).toBe('root');
  });

  it('ocean-wave 渲染 aria-hidden 的波层', () => {
    const wrapper = mount(Divider, { props: { type: 'ocean-wave' } });
    const wave = wrapper.find('[data-part="wave"]');

    expect(wave.classes()).toEqual(['animal-divider__wave']);
    expect(wave.attributes('aria-hidden')).toBe('true');
  });

  it('icon 模式带 data-icon 并至少渲染一组', async () => {
    const Icon = { render: () => h('span', '◆') };
    const wrapper = mount(Divider, { props: { icon: Icon } });

    expect(wrapper.attributes('data-icon')).toBe('');
    expect(wrapper.find('.animal-divider--icon').exists()).toBe(true);
    expect(wrapper.findAll('[data-part="iconCycle"]').length).toBeGreaterThanOrEqual(1);
  });
});

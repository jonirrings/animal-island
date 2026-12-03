import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vite-plus/test';

import { Footer } from '../src/footer/index.js';

describe('Footer', () => {
  it('输出 animal-footer 类名与 data-part', () => {
    const wrapper = mount(Footer);

    expect(wrapper.classes()).toEqual(['animal-footer']);
    expect(wrapper.attributes('data-part')).toBe('root');
  });

  it('内容格式为 `© {year} {text}`', () => {
    const wrapper = mount(Footer, { props: { year: 2024, text: '保留所有权利' } });

    expect(wrapper.text()).toBe('© 2024 保留所有权利');
  });

  it('使用方 class 排在内置类名之后', () => {
    const wrapper = mount(Footer, { attrs: { class: 'my-footer' } });

    expect(wrapper.classes()).toEqual(['animal-footer', 'my-footer']);
  });
});

import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vite-plus/test';

import { NoData } from '../src/no-data/index.js';

describe('NoData', () => {
  it('根元素类名顺序：块 → size → variant', () => {
    const wrapper = mount(NoData);

    expect(wrapper.classes()).toEqual([
      'animal-no-data',
      'animal-no-data--medium',
      'animal-no-data--default',
    ]);
  });

  it('默认标题按 variant 取文案', () => {
    expect(mount(NoData).find('[data-part="title"]').text()).toBe('暂无数据');
    expect(mount(NoData, { props: { variant: 'search' } }).find('[data-part="title"]').text()).toBe(
      '没有找到相关结果',
    );
  });

  it('title=null 隐藏标题', () => {
    const wrapper = mount(NoData, { props: { title: null } });

    expect(wrapper.find('[data-part="title"]').exists()).toBe(false);
  });

  it('bordered 用 data-bordered 表达，不产生 --bordered 类名', () => {
    const wrapper = mount(NoData, { props: { bordered: true } });

    expect(wrapper.attributes('data-bordered')).toBe('');
    expect(wrapper.classes()).not.toContain('animal-no-data--bordered');
  });

  it('extra 优先于默认插槽', () => {
    const wrapper = mount(NoData, {
      props: { extra: '重试' },
      slots: { default: '简写' },
    });

    expect(wrapper.find('[data-part="actions"]').text()).toBe('重试');
  });
});

import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vite-plus/test';

import { Skeleton, SkeletonAvatar, SkeletonButton, SkeletonInput } from '../src/skeleton/index.js';

describe('Skeleton', () => {
  it('根元素类名与 data-part', () => {
    const wrapper = mount(Skeleton);

    expect(wrapper.classes()).toEqual(['animal-skeleton', 'animal-skeleton--text']);
    expect(wrapper.attributes('data-part')).toBe('root');
  });

  it('active 用 data-active 表达', () => {
    const wrapper = mount(Skeleton, { props: { active: false } });

    expect(wrapper.attributes('data-active')).toBeUndefined();
    expect(wrapper.classes()).not.toContain('animal-skeleton--active');
  });

  it('paragraph 按 rows 渲染行', () => {
    const wrapper = mount(Skeleton, { props: { variant: 'paragraph', rows: 4 } });

    expect(wrapper.findAll('[data-part="line"]').length).toBe(4);
  });

  it('loading=false 且传了插槽时直接渲染插槽', () => {
    const wrapper = mount(Skeleton, {
      props: { loading: false },
      slots: { default: '<p>内容</p>' },
    });

    expect(wrapper.find('[data-part="root"]').exists()).toBe(false);
    expect(wrapper.find('p').text()).toBe('内容');
  });

  it('三个预设共用 animal-skeleton block', () => {
    expect(mount(SkeletonButton).classes()).toEqual(['animal-skeleton', 'animal-skeleton--btn']);
    expect(mount(SkeletonInput).classes()).toEqual(['animal-skeleton', 'animal-skeleton--input']);
    expect(mount(SkeletonAvatar).classes()).toEqual(['animal-skeleton', 'animal-skeleton--avatar']);
  });
});

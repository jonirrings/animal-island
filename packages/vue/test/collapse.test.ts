import { mount } from '@vue/test-utils';
import { describe, expect, it, vi } from 'vite-plus/test';

import { Collapse } from '../src/collapse/index.js';

function rootOf(wrapper: ReturnType<typeof mount>) {
  return wrapper.find('[data-part="root"]');
}

describe('Collapse', () => {
  it('非受控：默认收起，点击后展开', async () => {
    const wrapper = mount(Collapse, { props: { question: '问题', answer: '答案' } });
    const header = wrapper.find('[data-part="header"]');

    expect(rootOf(wrapper).attributes('data-state')).toBe('closed');
    expect(header.attributes('aria-expanded')).toBe('false');

    await header.trigger('click');

    expect(rootOf(wrapper).attributes('data-state')).toBe('open');
    expect(header.attributes('aria-expanded')).toBe('true');
  });

  it('非受控：defaultExpanded 决定初值', () => {
    const wrapper = mount(Collapse, {
      props: { question: '问题', answer: '答案', defaultExpanded: true },
    });

    expect(rootOf(wrapper).attributes('data-state')).toBe('open');
  });

  it('受控：点击只派发 onExpandedChange，不改变自身状态', async () => {
    const onExpandedChange = vi.fn();
    const wrapper = mount(Collapse, {
      props: { question: '问题', answer: '答案', expanded: false, onExpandedChange },
    });

    await wrapper.find('[data-part="header"]').trigger('click');

    expect(onExpandedChange).toHaveBeenCalledWith(true, { reason: 'user' });
    expect(wrapper.emitted('expanded-change')).toEqual([[true, { reason: 'user' }]]);
    expect(rootOf(wrapper).attributes('data-state')).toBe('closed');
  });

  it('受控：expanded 变化后状态跟随', async () => {
    const wrapper = mount(Collapse, {
      props: { question: '问题', answer: '答案', expanded: false },
    });

    expect(rootOf(wrapper).attributes('data-state')).toBe('closed');
    await wrapper.setProps({ expanded: true });
    expect(rootOf(wrapper).attributes('data-state')).toBe('open');
  });

  it('v-model:expanded 语法糖通过 update:expanded 事件工作', async () => {
    const wrapper = mount(Collapse, {
      props: { question: '问题', answer: '答案', expanded: false },
    });

    await wrapper.find('[data-part="header"]').trigger('click');

    expect(wrapper.emitted('update:expanded')).toEqual([[true]]);
  });

  it('disabled 时不切换，也不派发事件', async () => {
    const onExpandedChange = vi.fn();
    const wrapper = mount(Collapse, {
      props: { question: '问题', answer: '答案', disabled: true, onExpandedChange },
    });

    await wrapper.find('[data-part="header"]').trigger('click');

    expect(rootOf(wrapper).attributes('data-state')).toBe('closed');
    expect(rootOf(wrapper).attributes('data-disabled')).toBe('');
    expect(onExpandedChange).not.toHaveBeenCalled();
    expect(wrapper.emitted('expanded-change')).toBeUndefined();
  });

  it('aria-controls 指向面板，面板反过来引用 header', () => {
    const wrapper = mount(Collapse, { props: { question: '问题', answer: '答案' } });
    const header = wrapper.find('[data-part="header"]');
    const panel = wrapper.find('[data-part="panel"]');

    expect(header.attributes('aria-controls')).toBe(panel.attributes('id'));
    expect(panel.attributes('aria-labelledby')).toBe(header.attributes('id'));
    expect(panel.attributes('role')).toBe('region');
  });

  it('panel 与 content 是两层，契约的 part 都在', () => {
    const wrapper = mount(Collapse, { props: { question: '问题', answer: '答案' } });

    for (const part of ['root', 'header', 'icon', 'title', 'decoration', 'panel', 'content']) {
      expect(wrapper.find(`[data-part="${part}"]`).exists()).toBe(true);
    }
  });

  it('不输出 is-* 或 animal-collapse--expanded 状态类名', async () => {
    const wrapper = mount(Collapse, { props: { question: '问题', answer: '答案' } });
    await wrapper.find('[data-part="header"]').trigger('click');

    expect(rootOf(wrapper).classes()).not.toContain('animal-collapse--expanded');
    expect(rootOf(wrapper).classes().some((name) => name.startsWith('is-'))).toBe(false);
  });
});

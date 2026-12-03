import { mount } from '@vue/test-utils';
import { h } from 'vue';
import { describe, expect, it, vi } from 'vite-plus/test';

import { Tabs, type TabItem } from '../src/tabs/index.js';

const items: TabItem[] = [
  { key: 'a', label: '一', children: h('span', '内容一') },
  { key: 'b', label: '二', children: h('span', '内容二') },
  { key: 'c', label: '三', children: h('span', '内容三') },
];

describe('Tabs', () => {
  it('根元素类名与 data-shadow', () => {
    const wrapper = mount(Tabs, { props: { items } });

    expect(wrapper.classes()).toEqual(['animal-tabs']);
    expect(wrapper.attributes('data-shadow')).toBe('');
  });

  it('默认激活第一项，只渲染它的面板内容', () => {
    const wrapper = mount(Tabs, { props: { items } });
    const tabs = wrapper.findAll('[role="tab"]');

    expect(tabs[0].attributes('aria-selected')).toBe('true');
    expect(wrapper.find('[role="tabpanel"]').text()).toBe('内容一');
  });

  it('roving tabindex：只有激活项在 Tab 序列里', () => {
    const wrapper = mount(Tabs, { props: { items } });

    expect(wrapper.findAll('[role="tab"]').map((tab) => tab.attributes('tabindex'))).toEqual([
      '0',
      '-1',
      '-1',
    ]);
  });

  it('aria 双向关联', () => {
    const wrapper = mount(Tabs, { props: { items } });
    const first = wrapper.findAll('[role="tab"]')[0];
    const panel = wrapper.find('[role="tabpanel"]');

    expect(first.attributes('aria-controls')).toBe(panel.attributes('id'));
    expect(panel.attributes('aria-labelledby')).toBe(first.attributes('id'));
  });

  it('点击切换并触发 change', async () => {
    const wrapper = mount(Tabs, { props: { items } });

    await wrapper.findAll('[role="tab"]')[1].trigger('click');
    expect(wrapper.emitted('change')?.at(-1)).toEqual(['b']);
    expect(wrapper.find('[role="tabpanel"]').text()).toBe('内容二');
  });

  it('受控：activeKey 优先于内部状态', async () => {
    const wrapper = mount(Tabs, { props: { items, activeKey: 'c' } });

    expect(wrapper.find('[role="tabpanel"]').text()).toBe('内容三');
    await wrapper.findAll('[role="tab"]')[0].trigger('click');
    expect(wrapper.find('[role="tabpanel"]').text()).toBe('内容三');
  });

  it('键盘 ArrowRight 移动并激活', async () => {
    const wrapper = mount(Tabs, { props: { items }, attachTo: document.body });

    await wrapper.findAll('[role="tab"]')[0].trigger('keydown', { key: 'ArrowRight' });
    expect(wrapper.findAll('[role="tab"]')[1].attributes('aria-selected')).toBe('true');
  });

  it('Home / End 跳到首尾', async () => {
    const wrapper = mount(Tabs, { props: { items, activeKey: 'b' } });

    await wrapper.findAll('[role="tablist"]')[0].trigger('keydown', { key: 'End' });
    expect(wrapper.emitted('change')?.at(-1)).toEqual(['c']);

    await wrapper.findAll('[role="tablist"]')[0].trigger('keydown', { key: 'Home' });
    expect(wrapper.emitted('change')?.at(-1)).toEqual(['a']);
  });

  it('tablist 带 aria-label', () => {
    const wrapper = mount(Tabs, { props: { items, ariaLabel: '示例标签页' } });

    expect(wrapper.find('[role="tablist"]').attributes('aria-label')).toBe('示例标签页');
  });
});

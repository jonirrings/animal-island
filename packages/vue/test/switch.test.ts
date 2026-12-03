import { enableAutoUnmount, mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';

import { Switch } from '../src/switch/index.js';

enableAutoUnmount(afterEach);

describe('Switch', () => {
  it('root 类名顺序：块 → size', () => {
    const wrapper = mount(Switch);

    expect(wrapper.classes()).toEqual(['animal-switch', 'animal-switch--default']);
    expect(wrapper.attributes('data-part')).toBe('root');
    expect(wrapper.attributes('role')).toBe('switch');
    expect(wrapper.attributes('type')).toBe('button');

    const small = mount(Switch, { attachTo: document.body, props: { size: 'small' } });
    expect(small.classes()).toEqual(['animal-switch', 'animal-switch--small']);
  });

  it('handle / inner 的类名与 data-part', () => {
    const wrapper = mount(Switch);

    expect(wrapper.find('[data-part="handle"]').classes()).toEqual(['animal-switch__handle']);
    expect(wrapper.find('[data-part="inner"]').classes()).toEqual(['animal-switch__inner']);
    expect(wrapper.find('[data-part="spinner"]').exists()).toBe(false);
  });

  it('未选中时 aria-checked=false 且不带 data-checked', () => {
    const wrapper = mount(Switch);

    expect(wrapper.attributes('aria-checked')).toBe('false');
    expect(wrapper.attributes('data-checked')).toBeUndefined();
  });

  it('点击切换 aria-checked 并派发 true', async () => {
    const onChange = vi.fn();
    const wrapper = mount(Switch, { attachTo: document.body, attrs: { onChange } });

    await wrapper.trigger('click');

    expect(wrapper.attributes('aria-checked')).toBe('true');
    expect(wrapper.attributes('data-checked')).toBe('');
    expect(onChange).toHaveBeenLastCalledWith(true);
    expect(wrapper.emitted('change')?.at(-1)).toEqual([true]);
  });

  it('loading 时渲染 spinner、aria-busy，且点击不切换', async () => {
    const onChange = vi.fn();
    const wrapper = mount(Switch, { attachTo: document.body, props: { loading: true }, attrs: { onChange } });

    expect(wrapper.attributes('data-loading')).toBe('');
    expect(wrapper.attributes('aria-busy')).toBe('true');
    expect((wrapper.element as HTMLButtonElement).disabled).toBe(false);
    expect(wrapper.find('[data-part="spinner"]').classes()).toEqual(['animal-switch__spinner']);

    await wrapper.trigger('click');

    expect(wrapper.attributes('aria-checked')).toBe('false');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('disabled 时不可点击、带 data-disabled 且不切换', async () => {
    const onChange = vi.fn();
    const wrapper = mount(Switch, { attachTo: document.body, props: { disabled: true }, attrs: { onChange } });

    expect(wrapper.attributes('data-disabled')).toBe('');
    expect((wrapper.element as HTMLButtonElement).disabled).toBe(true);

    await wrapper.trigger('click');

    expect(wrapper.attributes('aria-checked')).toBe('false');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('checkedChildren / unCheckedChildren 渲染在 inner 里', async () => {
    const wrapper = mount(Switch, { attachTo: document.body,
      props: { checkedChildren: '开', unCheckedChildren: '关' },
    });

    expect(wrapper.find('[data-part="inner"]').text()).toBe('关');

    await wrapper.trigger('click');

    expect(wrapper.find('[data-part="inner"]').text()).toBe('开');
  });

  it('受控时点击不改内部状态', async () => {
    const wrapper = mount(Switch, { attachTo: document.body, props: { checked: false } });

    await wrapper.trigger('click');

    expect(wrapper.attributes('aria-checked')).toBe('false');
    expect(wrapper.emitted('change')?.at(-1)).toEqual([true]);
  });

  it('ariaLabel / ariaLabelledby 透传到 root', () => {
    const wrapper = mount(Switch, { attachTo: document.body,
      props: { ariaLabel: '通知开关', ariaLabelledby: 'label-id' },
    });

    expect(wrapper.attributes('aria-label')).toBe('通知开关');
    expect(wrapper.attributes('aria-labelledby')).toBe('label-id');
  });
});

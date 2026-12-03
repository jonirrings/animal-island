import { enableAutoUnmount, mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';

import { Rate } from '../src/rate/index.js';

enableAutoUnmount(afterEach);

describe('Rate', () => {
  it('root 类名顺序：块 → size', () => {
    const wrapper = mount(Rate, { attachTo: document.body, props: { size: 'small' } });

    expect(wrapper.classes()).toEqual(['animal-rate', 'animal-rate--small']);
    expect(wrapper.attributes('data-part')).toBe('root');
    expect(wrapper.attributes('role')).toBe('radiogroup');
  });

  it('每个 part 的类名与 data-part，count 决定星星数量', () => {
    const wrapper = mount(Rate, { attachTo: document.body, props: { count: 3 } });

    expect(wrapper.findAll('[data-part="item"]')).toHaveLength(3);
    expect(wrapper.find('[data-part="item"]').classes()).toEqual(['animal-rate__item']);
    expect(wrapper.find('[data-part="input"]').classes()).toEqual(['animal-rate__input']);
    expect(wrapper.find('[data-part="input"]').attributes('type')).toBe('radio');
    expect(wrapper.find('[data-part="input"]').attributes('aria-label')).toBe('1 星');
    expect(wrapper.find('[data-part="star"]').classes()).toEqual(['animal-rate__star']);
  });

  it('已点亮的星星带 data-active', () => {
    const wrapper = mount(Rate, { attachTo: document.body, props: { defaultValue: 3 } });
    const items = wrapper.findAll('[data-part="item"]');

    for (let index = 0; index < 5; index += 1) {
      expect(items[index]?.attributes('data-active')).toBe(index < 3 ? '' : undefined);
    }
  });

  it('点击星星设值并派发', async () => {
    const onChange = vi.fn();
    const wrapper = mount(Rate, { attachTo: document.body, attrs: { onChange } });
    const items = wrapper.findAll('[data-part="item"]');

    await items[3]?.trigger('click');

    expect(wrapper.emitted('change')?.at(-1)).toEqual([4]);
    expect(onChange).toHaveBeenLastCalledWith(4);
    expect(items[3]?.attributes('data-active')).toBe('');
  });

  it('再次点击同一颗星归零（allowClear 默认开启）', async () => {
    const wrapper = mount(Rate, { attachTo: document.body, props: { defaultValue: 3 } });
    const items = wrapper.findAll('[data-part="item"]');

    await items[2]?.trigger('click');

    expect(wrapper.emitted('change')?.at(-1)).toEqual([0]);
    for (const item of items) expect(item.attributes('data-active')).toBeUndefined();
  });

  it('allowClear=false 时再次点击不清零', async () => {
    const wrapper = mount(Rate, { attachTo: document.body, props: { defaultValue: 3, allowClear: false } });

    await wrapper.findAll('[data-part="item"]')[2]?.trigger('click');

    expect(wrapper.emitted('change')).toBeUndefined();
  });

  it('readonly 时带 data-readonly / aria-readonly 且不响应点击', async () => {
    const wrapper = mount(Rate, { attachTo: document.body, props: { value: 2, readonly: true } });
    const items = wrapper.findAll('[data-part="item"]');

    expect(wrapper.attributes('data-readonly')).toBe('');
    expect(wrapper.attributes('aria-readonly')).toBe('true');
    expect(wrapper.findAll('[data-part="input"]')[0]?.attributes('disabled')).toBeDefined();
    expect(items[0]?.attributes('data-active')).toBe('');

    await items[4]?.trigger('click');

    expect(wrapper.emitted('change')).toBeUndefined();
    expect(items[1]?.attributes('data-active')).toBe('');
    expect(items[4]?.attributes('data-active')).toBeUndefined();
  });

  it('ArrowRight 加分且不超过 count', async () => {
    const wrapper = mount(Rate, { attachTo: document.body, props: { defaultValue: 4, count: 5 } });
    const inputs = wrapper.findAll('[data-part="input"]');

    (inputs[3]?.element as HTMLInputElement).focus();
    await inputs[3]?.trigger('keydown', { key: 'ArrowRight' });

    expect(wrapper.emitted('change')?.at(-1)).toEqual([5]);
    expect(document.activeElement).toBe(inputs[4]?.element);

    await inputs[4]?.trigger('keydown', { key: 'ArrowRight' });

    expect(wrapper.emitted('change')?.at(-1)).toEqual([5]);
  });

  it('ArrowLeft 减分下限为 1，不归零', async () => {
    const wrapper = mount(Rate, { attachTo: document.body, props: { defaultValue: 2 } });
    const inputs = wrapper.findAll('[data-part="input"]');

    (inputs[1]?.element as HTMLInputElement).focus();
    await inputs[1]?.trigger('keydown', { key: 'ArrowLeft' });

    expect(wrapper.emitted('change')?.at(-1)).toEqual([1]);

    await inputs[0]?.trigger('keydown', { key: 'ArrowLeft' });

    expect(wrapper.emitted('change')?.at(-1)).toEqual([1]);
  });

  it('受控时点击不改内部状态', async () => {
    const wrapper = mount(Rate, { attachTo: document.body, props: { value: 2 } });
    const items = wrapper.findAll('[data-part="item"]');

    await items[4]?.trigger('click');

    expect(wrapper.emitted('change')?.at(-1)).toEqual([5]);
    expect(items[1]?.attributes('data-active')).toBe('');
    expect(items[4]?.attributes('data-active')).toBeUndefined();
  });
});

import { enableAutoUnmount, mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';

import { Checkbox } from '../src/checkbox/index.js';

enableAutoUnmount(afterEach);

const options = [
  { label: '选项一', value: 'a' },
  { label: '选项二', value: 'b' },
  { label: '选项三', value: 'c' },
];

describe('Checkbox', () => {
  it('root 类名顺序：块 → size → direction', () => {
    const wrapper = mount(Checkbox, { attachTo: document.body, props: { options, size: 'small' } });

    expect(wrapper.classes()).toEqual(['animal-checkbox', 'animal-checkbox--small']);
    expect(wrapper.attributes('data-part')).toBe('root');
    expect(wrapper.attributes('role')).toBe('group');
  });

  it('vertical 追加方向修饰符', () => {
    const wrapper = mount(Checkbox, { attachTo: document.body, props: { options, direction: 'vertical' } });

    expect(wrapper.classes()).toEqual([
      'animal-checkbox',
      'animal-checkbox--middle',
      'animal-checkbox--vertical',
    ]);
  });

  it('每个 part 的类名与 data-part', () => {
    const wrapper = mount(Checkbox, { attachTo: document.body, props: { options } });
    const items = wrapper.findAll('[data-part="item"]');

    expect(items).toHaveLength(3);
    expect(items[0]?.classes()).toEqual(['animal-checkbox__item']);
    expect(wrapper.find('[data-part="box"]').classes()).toEqual(['animal-checkbox__box']);
    expect(wrapper.find('[data-part="input"]').classes()).toEqual(['animal-checkbox__input']);
    expect(wrapper.find('[data-part="mark"]').classes()).toEqual(['animal-checkbox__mark']);
    expect(wrapper.find('[data-part="label"]').classes()).toEqual(['animal-checkbox__label']);
    expect(wrapper.find('[data-part="input"]').attributes('type')).toBe('checkbox');
  });

  it('选中项带 data-checked，未选中项不带', () => {
    const wrapper = mount(Checkbox, { attachTo: document.body, props: { options, defaultValue: ['a'] } });
    const items = wrapper.findAll('[data-part="item"]');

    expect(items[0]?.attributes('data-checked')).toBe('');
    expect(items[1]?.attributes('data-checked')).toBeUndefined();
    expect((wrapper.findAll('[data-part="input"]')[0]?.element as HTMLInputElement).checked).toBe(
      true,
    );
  });

  it('选项级与组级禁用都落到 data-disabled', () => {
    const wrapper = mount(Checkbox, { attachTo: document.body,
      props: {
        options: [options[0]!, { label: '选项二', value: 'b', disabled: true }, options[2]!],
      },
    });

    expect(wrapper.findAll('[data-part="item"]')[1]?.attributes('data-disabled')).toBe('');

    const group = mount(Checkbox, { attachTo: document.body, props: { options, disabled: true } });
    for (const item of group.findAll('[data-part="item"]')) {
      expect(item.attributes('data-disabled')).toBe('');
    }
  });

  it('点击切换并把完整数组派发给 change', async () => {
    const onChange = vi.fn();
    const wrapper = mount(Checkbox, { attachTo: document.body,
      props: { options, defaultValue: ['a'] },
      attrs: { onChange },
    });
    const items = wrapper.findAll('[data-part="item"]');

    await items[1]?.trigger('click');

    expect(items[1]?.attributes('data-checked')).toBe('');
    expect(onChange).toHaveBeenLastCalledWith(['a', 'b']);
    expect(wrapper.emitted('change')?.at(-1)).toEqual([['a', 'b']]);

    await items[1]?.trigger('click');

    expect(items[1]?.attributes('data-checked')).toBeUndefined();
    expect(onChange).toHaveBeenLastCalledWith(['a']);
  });

  it('受控时点击不写内部状态', async () => {
    const wrapper = mount(Checkbox, { attachTo: document.body, props: { options, value: ['a'] } });
    const items = wrapper.findAll('[data-part="item"]');
    const secondInput = wrapper.findAll('[data-part="input"]')[1]?.element as HTMLInputElement;

    await items[1]?.trigger('click');

    expect(items[0]?.attributes('data-checked')).toBe('');
    expect(items[1]?.attributes('data-checked')).toBeUndefined();
    expect(wrapper.emitted('change')?.at(-1)).toEqual([['a', 'b']]);
    expect(secondInput.checked).toBe(false);
  });

  it('选项级禁用不可切换', async () => {
    const onChange = vi.fn();
    const wrapper = mount(Checkbox, { attachTo: document.body,
      props: {
        options: [options[0]!, { label: '选项二', value: 'b', disabled: true }, options[2]!],
      },
      attrs: { onChange },
    });
    const item = wrapper.findAll('[data-part="item"]')[1];

    await item?.trigger('click');

    expect(item?.attributes('data-checked')).toBeUndefined();
    expect(onChange).not.toHaveBeenCalled();
  });

  it('使用方 class / style 合并在 root 上', () => {
    const wrapper = mount(Checkbox, { attachTo: document.body,
      props: { options },
      attrs: { class: 'extra', style: 'color: red' },
    });

    expect(wrapper.classes()).toContain('extra');
    expect(wrapper.attributes('style')).toContain('color: red');
  });
});

import { enableAutoUnmount, mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';

import { Radio } from '../src/radio/index.js';

enableAutoUnmount(afterEach);

const options = [
  { label: '选项一', value: 'a' },
  { label: '选项二', value: 'b' },
  { label: '选项三', value: 'c' },
];

describe('Radio', () => {
  it('root 类名顺序：块 → size → direction', () => {
    const wrapper = mount(Radio, { attachTo: document.body, props: { options, size: 'large' } });

    expect(wrapper.classes()).toEqual(['animal-radio', 'animal-radio--large']);
    expect(wrapper.attributes('data-part')).toBe('root');
    expect(wrapper.attributes('role')).toBe('radiogroup');

    const vertical = mount(Radio, { attachTo: document.body, props: { options, direction: 'vertical' } });
    expect(vertical.classes()).toEqual([
      'animal-radio',
      'animal-radio--middle',
      'animal-radio--vertical',
    ]);
  });

  it('每个 part 的类名与 data-part', () => {
    const wrapper = mount(Radio, { attachTo: document.body, props: { options } });

    expect(wrapper.findAll('[data-part="item"]')).toHaveLength(3);
    expect(wrapper.find('[data-part="item"]').classes()).toEqual(['animal-radio__item']);
    expect(wrapper.find('[data-part="input"]').classes()).toEqual(['animal-radio__input']);
    expect(wrapper.find('[data-part="dot"]').classes()).toEqual(['animal-radio__dot']);
    expect(wrapper.find('[data-part="label"]').classes()).toEqual(['animal-radio__label']);
    expect(wrapper.find('[data-part="input"]').attributes('type')).toBe('radio');
  });

  it('同组 input 共享 name，选中项带 data-checked', () => {
    const wrapper = mount(Radio, { attachTo: document.body, props: { options, defaultValue: 'a' } });
    const inputs = wrapper.findAll('[data-part="input"]');
    const names = new Set(inputs.map((input) => input.attributes('name')));

    expect(names.size).toBe(1);
    expect(wrapper.findAll('[data-part="item"]')[0]?.attributes('data-checked')).toBe('');
    expect(wrapper.findAll('[data-part="item"]')[1]?.attributes('data-checked')).toBeUndefined();
  });

  it('roving tabindex：只有已选项在 Tab 序列里', () => {
    const wrapper = mount(Radio, { attachTo: document.body, props: { options, defaultValue: 'b' } });
    const inputs = wrapper.findAll('[data-part="input"]');

    expect(inputs[0]?.attributes('tabindex')).toBe('-1');
    expect(inputs[1]?.attributes('tabindex')).toBe('0');
    expect(inputs[2]?.attributes('tabindex')).toBe('-1');
  });

  it('未选中时第一项是唯一的 Tab 停靠点', () => {
    const wrapper = mount(Radio, { attachTo: document.body, props: { options } });
    const inputs = wrapper.findAll('[data-part="input"]');

    expect(inputs[0]?.attributes('tabindex')).toBe('0');
    expect(inputs[1]?.attributes('tabindex')).toBe('-1');
  });

  it('值不匹配任何选项时仍回到第一项 Tab 停靠点', () => {
    const wrapper = mount(Radio, { attachTo: document.body, props: { options, defaultValue: '' } });
    const inputs = wrapper.findAll('[data-part="input"]');

    expect(inputs[0]?.attributes('tabindex')).toBe('0');
    expect(inputs[1]?.attributes('tabindex')).toBe('-1');
  });

  it('点击选中并派发新值', async () => {
    const onChange = vi.fn();
    const wrapper = mount(Radio, { attachTo: document.body,
      props: { options, defaultValue: 'a' },
      attrs: { onChange },
    });
    const items = wrapper.findAll('[data-part="item"]');

    await items[1]?.trigger('click');

    expect(items[1]?.attributes('data-checked')).toBe('');
    expect(items[0]?.attributes('data-checked')).toBeUndefined();
    expect(onChange).toHaveBeenLastCalledWith('b');
    expect(wrapper.emitted('change')?.at(-1)).toEqual(['b']);
  });

  it('方向键移动到下一项并立即选中', async () => {
    const wrapper = mount(Radio, { attachTo: document.body, props: { options, defaultValue: 'a' } });
    const inputs = wrapper.findAll('[data-part="input"]');
    const items = wrapper.findAll('[data-part="item"]');

    (inputs[0]?.element as HTMLInputElement).focus();
    await inputs[0]?.trigger('keydown', { key: 'ArrowRight' });

    expect(items[1]?.attributes('data-checked')).toBe('');
    expect(wrapper.emitted('change')?.at(-1)).toEqual(['b']);
    expect(document.activeElement).toBe(inputs[1]?.element);
  });

  it('方向键跳过禁用项并循环', async () => {
    const wrapper = mount(Radio, { attachTo: document.body,
      props: {
        options: [options[0]!, { label: '选项二', value: 'b', disabled: true }, options[2]!],
        defaultValue: 'a',
      },
    });
    const inputs = wrapper.findAll('[data-part="input"]');

    (inputs[0]?.element as HTMLInputElement).focus();
    await inputs[0]?.trigger('keydown', { key: 'ArrowRight' });

    expect(wrapper.emitted('change')?.at(-1)).toEqual(['c']);

    // 从 c 继续右移回到 a（两端循环）。
    await inputs[2]?.trigger('keydown', { key: 'ArrowRight' });

    expect(wrapper.emitted('change')?.at(-1)).toEqual(['a']);
  });

  it('受控时点击不写内部状态', async () => {
    const wrapper = mount(Radio, { attachTo: document.body, props: { options, value: 'a' } });
    const items = wrapper.findAll('[data-part="item"]');
    const secondInput = wrapper.findAll('[data-part="input"]')[1]?.element as HTMLInputElement;

    await items[1]?.trigger('click');

    expect(items[0]?.attributes('data-checked')).toBe('');
    expect(items[1]?.attributes('data-checked')).toBeUndefined();
    expect(wrapper.emitted('change')?.at(-1)).toEqual(['b']);
    expect(secondInput.checked).toBe(false);
  });
});

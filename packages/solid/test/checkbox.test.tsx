import { createSignal } from 'solid-js';
import { describe, expect, it, vi } from 'vite-plus/test';

import { Checkbox, type CheckboxOption } from '../src/checkbox/index.js';
import { click, mount } from './helpers.js';

const options: CheckboxOption[] = [
  { label: '苹果', value: 'apple' },
  { label: '香蕉', value: 'banana' },
  { label: '樱桃', value: 'cherry', disabled: true },
];

function itemsOf(container: HTMLElement): HTMLLabelElement[] {
  return Array.from(container.querySelectorAll<HTMLLabelElement>('[data-part="item"]'));
}

function inputsOf(container: HTMLElement): HTMLInputElement[] {
  return Array.from(container.querySelectorAll<HTMLInputElement>('[data-part="input"]'));
}

describe('Checkbox', () => {
  it('根元素类名顺序：块 → 尺寸 → 方向 → 使用方 class', () => {
    const plain = mount(() => <Checkbox options={options} />);
    expect(plain.container.querySelector('[data-part="root"]')!.className).toBe(
      'animal-checkbox animal-checkbox--middle',
    );

    const custom = mount(() => (
      <Checkbox
        options={options}
        size="large"
        direction="vertical"
        class="my-checkbox"
      />
    ));
    expect(custom.container.querySelector('[data-part="root"]')!.className).toBe(
      'animal-checkbox animal-checkbox--large animal-checkbox--vertical my-checkbox',
    );
  });

  it('每个 part 的类名与 data-part', () => {
    const { container } = mount(() => <Checkbox options={options} />);
    const root = container.querySelector('[data-part="root"]')!;
    const items = itemsOf(container);
    const inputs = inputsOf(container);

    expect(root.className).toBe('animal-checkbox animal-checkbox--middle');
    expect(root.getAttribute('role')).toBe('group');
    expect(items).toHaveLength(3);
    expect(items[0].className).toBe('animal-checkbox__item');

    const box = items[0].querySelector('[data-part="box"]')!;
    const mark = items[0].querySelector('[data-part="mark"]')!;
    const label = items[0].querySelector('[data-part="label"]')!;

    expect(box.className).toBe('animal-checkbox__box');
    expect(inputs[0].className).toBe('animal-checkbox__input');
    expect(inputs[0].type).toBe('checkbox');
    expect(items[0].getAttribute('for')).toBe(inputs[0].id);
    expect(mark.getAttribute('class')).toBe('animal-checkbox__mark');
    expect(label.className).toBe('animal-checkbox__label');
    expect(label.textContent).toBe('苹果');
  });

  it('data-checked / data-disabled 反映值列表与组级/选项级禁用', () => {
    const { container } = mount(() => (
      <Checkbox options={options} defaultValue={['apple']} />
    ));
    const items = itemsOf(container);
    const inputs = inputsOf(container);

    expect(items[0].hasAttribute('data-checked')).toBe(true);
    expect(items[1].hasAttribute('data-checked')).toBe(false);
    expect(items[2].hasAttribute('data-disabled')).toBe(true);
    expect(inputs[0].checked).toBe(true);
    expect(inputs[1].checked).toBe(false);
    expect(inputs[2].disabled).toBe(true);

    const disabledGroup = mount(() => <Checkbox options={options} disabled />);
    expect(itemsOf(disabledGroup.container).every((item) => item.hasAttribute('data-disabled'))).toBe(
      true,
    );
    expect(inputsOf(disabledGroup.container).every((input) => input.disabled)).toBe(true);
  });

  it('点击选项切换并触发 onChange，参数是完整数组', () => {
    const onChange = vi.fn();
    const { container } = mount(() => (
      <Checkbox options={options} defaultValue={['apple']} onChange={onChange} />
    ));
    const items = itemsOf(container);
    const inputs = inputsOf(container);

    click(items[1]);

    expect(onChange).toHaveBeenCalledWith(['apple', 'banana']);
    expect(items[1].hasAttribute('data-checked')).toBe(true);
    expect(inputs[1].checked).toBe(true);

    click(items[0]);

    expect(onChange).toHaveBeenLastCalledWith(['banana']);
    expect(items[0].hasAttribute('data-checked')).toBe(false);
    expect(inputs[0].checked).toBe(false);
  });

  it('受控：点击不写内部状态，显示跟随 value', () => {
    const onChange = vi.fn();
    const { container } = mount(() => (
      <Checkbox value={['apple']} options={options} onChange={onChange} />
    ));
    const items = itemsOf(container);

    click(items[1]);

    expect(onChange).toHaveBeenCalledWith(['apple', 'banana']);
    expect(items[1].hasAttribute('data-checked')).toBe(false);
    expect(items[0].hasAttribute('data-checked')).toBe(true);

    // 内部状态没有写入：第二次点击仍以 value=['apple'] 为基准，取消 apple 后得到空数组。
    click(items[0]);

    expect(onChange).toHaveBeenLastCalledWith([]);
    expect(items[0].hasAttribute('data-checked')).toBe(true);
  });

  it('受控：使用方写回 value 后状态更新', () => {
    const [value, setValue] = createSignal<Array<string | number>>(['apple']);
    const { container } = mount(() => (
      <Checkbox value={value()} options={options} onChange={(next) => setValue(next)} />
    ));
    const items = itemsOf(container);

    click(items[1]);

    expect(value()).toEqual(['apple', 'banana']);
    expect(items[1].hasAttribute('data-checked')).toBe(true);
  });

  it('选项级禁用与组级禁用都不触发 onChange', () => {
    const optionDisabled = vi.fn();
    const optionMount = mount(() => (
      <Checkbox options={options} onChange={optionDisabled} />
    ));

    click(itemsOf(optionMount.container)[2]);
    expect(optionDisabled).not.toHaveBeenCalled();
    expect(itemsOf(optionMount.container)[2].hasAttribute('data-checked')).toBe(false);

    const groupDisabled = vi.fn();
    const groupMount = mount(() => (
      <Checkbox options={options} disabled onChange={groupDisabled} />
    ));

    click(itemsOf(groupMount.container)[0]);
    expect(groupDisabled).not.toHaveBeenCalled();
  });

  it('剩余属性透传到 root', () => {
    const { container } = mount(() => (
      <Checkbox options={options} aria-label="水果" data-testid="fruits" />
    ));
    const root = container.querySelector('[data-part="root"]')!;

    expect(root.getAttribute('aria-label')).toBe('水果');
    expect(root.getAttribute('data-testid')).toBe('fruits');
  });
});

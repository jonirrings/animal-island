import { createSignal } from 'solid-js';
import { describe, expect, it, vi } from 'vite-plus/test';

import { Radio, type RadioOption } from '../src/radio/index.js';
import { click, keydown, mount } from './helpers.js';

const options: RadioOption[] = [
  { label: '一', value: 'a' },
  { label: '二', value: 'b' },
  { label: '三', value: 'c', disabled: true },
];

function itemsOf(container: HTMLElement): HTMLLabelElement[] {
  return Array.from(container.querySelectorAll<HTMLLabelElement>('[data-part="item"]'));
}

function inputsOf(container: HTMLElement): HTMLInputElement[] {
  return Array.from(container.querySelectorAll<HTMLInputElement>('[data-part="input"]'));
}

describe('Radio', () => {
  it('根元素类名顺序：块 → 尺寸 → 方向 → 使用方 class', () => {
    const plain = mount(() => <Radio options={options} />);
    expect(plain.container.querySelector('[data-part="root"]')!.className).toBe(
      'animal-radio animal-radio--middle',
    );

    const custom = mount(() => (
      <Radio options={options} size="small" direction="vertical" class="my-radio" />
    ));
    expect(custom.container.querySelector('[data-part="root"]')!.className).toBe(
      'animal-radio animal-radio--small animal-radio--vertical my-radio',
    );
  });

  it('每个 part 的类名与 data-part', () => {
    const { container } = mount(() => <Radio options={options} />);
    const root = container.querySelector('[data-part="root"]')!;
    const items = itemsOf(container);
    const inputs = inputsOf(container);

    expect(root.className).toBe('animal-radio animal-radio--middle');
    expect(root.getAttribute('role')).toBe('radiogroup');
    expect(items[0].className).toBe('animal-radio__item');
    expect(inputs[0].className).toBe('animal-radio__input');
    expect(inputs[0].type).toBe('radio');
    expect(items[0].getAttribute('for')).toBe(inputs[0].id);
    expect(new Set(inputs.map((input) => input.name)).size).toBe(1);

    const dot = items[0].querySelector('[data-part="dot"]')!;
    const label = items[0].querySelector('[data-part="label"]')!;
    expect(dot.className).toBe('animal-radio__dot');
    expect(label.className).toBe('animal-radio__label');
    expect(label.textContent).toBe('一');
  });

  it('data-checked / data-disabled 反映选中值与禁用', () => {
    const { container } = mount(() => <Radio options={options} defaultValue="a" />);
    const items = itemsOf(container);
    const inputs = inputsOf(container);

    expect(items[0].hasAttribute('data-checked')).toBe(true);
    expect(items[1].hasAttribute('data-checked')).toBe(false);
    expect(items[2].hasAttribute('data-disabled')).toBe(true);
    expect(inputs[0].checked).toBe(true);
    expect(inputs[2].disabled).toBe(true);
  });

  it('点击选中并触发 onChange', () => {
    const onChange = vi.fn();
    const { container } = mount(() => (
      <Radio options={options} defaultValue="a" onChange={onChange} />
    ));
    const items = itemsOf(container);
    const inputs = inputsOf(container);

    click(items[1]);

    expect(onChange).toHaveBeenCalledWith('b');
    expect(items[0].hasAttribute('data-checked')).toBe(false);
    expect(items[1].hasAttribute('data-checked')).toBe(true);
    expect(inputs[1].checked).toBe(true);
  });

  it('roving tabindex：只有选中项在 Tab 序列里', () => {
    const selected = mount(() => <Radio options={options} defaultValue="a" />);
    expect(inputsOf(selected.container).map((input) => input.getAttribute('tabindex'))).toEqual([
      '0',
      '-1',
      '-1',
    ]);

    const empty = mount(() => <Radio options={options} />);
    expect(inputsOf(empty.container).map((input) => input.getAttribute('tabindex'))).toEqual([
      '0',
      '-1',
      '-1',
    ]);

    click(itemsOf(selected.container)[1]);
    expect(inputsOf(selected.container).map((input) => input.getAttribute('tabindex'))).toEqual([
      '-1',
      '0',
      '-1',
    ]);
  });

  it('方向键移动并立即选中，跳过禁用项且两端循环', () => {
    const onChange = vi.fn();
    const { container } = mount(() => (
      <Radio options={options} defaultValue="a" onChange={onChange} />
    ));
    const items = itemsOf(container);
    const inputs = inputsOf(container);

    keydown(inputs[0], 'ArrowRight');
    expect(onChange).toHaveBeenLastCalledWith('b');
    expect(items[1].hasAttribute('data-checked')).toBe(true);
    expect(document.activeElement).toBe(inputs[1]);

    // 末尾的 c 被禁用，ArrowRight 从 b 回到 a。
    keydown(inputs[1], 'ArrowRight');
    expect(onChange).toHaveBeenLastCalledWith('a');
    expect(items[0].hasAttribute('data-checked')).toBe(true);

    // ArrowLeft 从 a 向前循环到 b（跳过禁用的 c）。
    keydown(inputs[0], 'ArrowLeft');
    expect(onChange).toHaveBeenLastCalledWith('b');

    keydown(inputs[1], 'ArrowDown');
    expect(onChange).toHaveBeenLastCalledWith('a');
    keydown(inputs[0], 'ArrowUp');
    expect(onChange).toHaveBeenLastCalledWith('b');
  });

  it('受控：点击不写内部状态，显示跟随 value', () => {
    const onChange = vi.fn();
    const { container } = mount(() => (
      <Radio value="a" options={options} onChange={onChange} />
    ));
    const items = itemsOf(container);

    click(items[1]);

    expect(onChange).toHaveBeenCalledWith('b');
    expect(items[0].hasAttribute('data-checked')).toBe(true);
    expect(items[1].hasAttribute('data-checked')).toBe(false);
  });

  it('受控：使用方写回 value 后状态更新', () => {
    const [value, setValue] = createSignal<string | number>('a');
    const { container } = mount(() => (
      <Radio value={value()} options={options} onChange={(next) => setValue(next)} />
    ));
    const items = itemsOf(container);

    click(items[1]);

    expect(value()).toBe('b');
    expect(items[1].hasAttribute('data-checked')).toBe(true);
  });

  it('组级禁用时所有选项都禁用', () => {
    const onChange = vi.fn();
    const { container } = mount(() => (
      <Radio options={options} disabled defaultValue="a" onChange={onChange} />
    ));
    const items = itemsOf(container);
    const inputs = inputsOf(container);

    expect(items.every((item) => item.hasAttribute('data-disabled'))).toBe(true);
    expect(inputs.every((input) => input.disabled)).toBe(true);

    click(items[1]);
    expect(onChange).not.toHaveBeenCalled();
    expect(items[0].hasAttribute('data-checked')).toBe(true);
  });
});

import { fireEvent, render, screen } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { describe, expect, it, vi } from 'vite-plus/test';

import { Checkbox, type CheckboxOption } from '../src/checkbox/index.js';

const text = (value: string) => createRawSnippet(() => ({ render: () => `<span>${value}</span>` }));

const options: CheckboxOption[] = [
  { label: text('苹果'), value: 'apple' },
  { label: text('香蕉'), value: 'banana' },
  { label: text('樱桃'), value: 'cherry', disabled: true },
];

const itemState = (container: HTMLElement) =>
  Array.from(container.querySelectorAll('[data-part="item"]')).map((item) => ({
    checked: item.hasAttribute('data-checked'),
    disabled: item.hasAttribute('data-disabled'),
  }));

describe('Checkbox', () => {
  it('根类名顺序：块 → 尺寸 → 方向 → 使用方类名', () => {
    const { container } = render(Checkbox, { props: { options } });
    const root = container.querySelector('[data-part="root"]')!;

    expect(root.className).toBe('animal-checkbox animal-checkbox--middle');
    expect(root.getAttribute('role')).toBe('group');
    expect(root.getAttribute('data-part')).toBe('root');
  });

  it('尺寸、方向与使用方类名依次追加', () => {
    const { container } = render(Checkbox, {
      props: {
        options,
        size: 'large',
        direction: 'vertical',
        className: 'custom',
        class: 'klass',
      },
    });

    expect(container.querySelector('[data-part="root"]')!.className).toBe(
      'animal-checkbox animal-checkbox--large animal-checkbox--vertical custom klass',
    );
  });

  it('每个 part 的类名与 data-part 与契约一致', () => {
    const { container } = render(Checkbox, { props: { options } });
    const item = container.querySelector('[data-part="item"]')!;

    expect(item.tagName).toBe('LABEL');
    expect(item.className).toBe('animal-checkbox__item');
    expect(item.querySelector('[data-part="box"]')!.className).toBe('animal-checkbox__box');
    expect(item.querySelector('[data-part="mark"]')!.getAttribute('class')).toBe(
      'animal-checkbox__mark',
    );
    expect(item.querySelector('[data-part="label"]')!.className).toBe('animal-checkbox__label');

    const input = item.querySelector('[data-part="input"]')!;
    expect(input.className).toBe('animal-checkbox__input');
    expect(input.getAttribute('type')).toBe('checkbox');
    expect(item.textContent).toContain('苹果');
  });

  it('data-checked / data-disabled 落在 item 上，input 同步原生状态', () => {
    const { container } = render(Checkbox, { props: { options, defaultValue: ['apple'] } });

    expect(itemState(container)).toEqual([
      { checked: true, disabled: false },
      { checked: false, disabled: false },
      { checked: false, disabled: true },
    ]);

    const inputs = screen.getAllByRole('checkbox') as HTMLInputElement[];
    expect(inputs[0]!.checked).toBe(true);
    expect(inputs[2]!.disabled).toBe(true);
  });

  it('组级 disabled 关闭全部选项', () => {
    const { container } = render(Checkbox, { props: { options, disabled: true } });

    expect(itemState(container).every((item) => item.disabled)).toBe(true);
    const inputs = screen.getAllByRole('checkbox') as HTMLInputElement[];
    expect(inputs.every((input) => input.disabled)).toBe(true);
  });

  it('点击切换，onChange 收到完整数组', async () => {
    const onChange = vi.fn();
    const { container } = render(Checkbox, {
      props: { options, defaultValue: ['apple'], onChange },
    });
    const inputs = screen.getAllByRole('checkbox') as HTMLInputElement[];

    await fireEvent.click(inputs[1]!);
    expect(onChange).toHaveBeenLastCalledWith(['apple', 'banana']);
    expect(itemState(container)[1]!.checked).toBe(true);

    await fireEvent.click(inputs[1]!);
    expect(onChange).toHaveBeenLastCalledWith(['apple']);
    expect(itemState(container)[1]!.checked).toBe(false);
  });

  it('受控模式不写内部状态，只回调', async () => {
    const onChange = vi.fn();
    const { container } = render(Checkbox, {
      props: { options, value: ['apple'], onChange },
    });
    const inputs = screen.getAllByRole('checkbox') as HTMLInputElement[];

    await fireEvent.click(inputs[1]!);
    expect(onChange).toHaveBeenCalledWith(['apple', 'banana']);

    // 父级没有回写 value，组件状态必须仍由 value 决定。
    expect(itemState(container)).toEqual([
      { checked: true, disabled: false },
      { checked: false, disabled: false },
      { checked: false, disabled: true },
    ]);
  });

  it('选项级禁用不触发回调', async () => {
    const onChange = vi.fn();
    render(Checkbox, { props: { options, onChange } });
    const inputs = screen.getAllByRole('checkbox') as HTMLInputElement[];

    await fireEvent.click(inputs[2]!);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('使用方 className 与 class 排在内置类名之后', () => {
    const { container } = render(Checkbox, {
      props: { options, className: 'my-checkbox', class: 'svelte-class' },
    });
    const className = container.querySelector('[data-part="root"]')!.className;

    expect(className.startsWith('animal-checkbox animal-checkbox--middle')).toBe(true);
    expect(className.endsWith('my-checkbox svelte-class')).toBe(true);
  });
});

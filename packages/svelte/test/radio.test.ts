import { fireEvent, render, screen } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { describe, expect, it, vi } from 'vite-plus/test';

import { Radio, type RadioOption } from '../src/radio/index.js';

const text = (value: string) => createRawSnippet(() => ({ render: () => `<span>${value}</span>` }));

const options: RadioOption[] = [
  { label: text('一'), value: 'a' },
  { label: text('二'), value: 'b' },
  { label: text('三'), value: 'c' },
];

const tabindexes = () =>
  (screen.getAllByRole('radio') as HTMLInputElement[]).map((input) =>
    input.getAttribute('tabindex'),
  );

describe('Radio', () => {
  it('根类名顺序：块 → 尺寸 → 方向 → 使用方类名', () => {
    const { container } = render(Radio, { props: { options } });
    const root = container.querySelector('[data-part="root"]')!;

    expect(root.className).toBe('animal-radio animal-radio--middle');
    expect(root.getAttribute('role')).toBe('radiogroup');
    expect(root.getAttribute('data-part')).toBe('root');
  });

  it('尺寸、方向与使用方类名依次追加', () => {
    const { container } = render(Radio, {
      props: {
        options,
        size: 'small',
        direction: 'vertical',
        className: 'custom',
        class: 'klass',
      },
    });

    expect(container.querySelector('[data-part="root"]')!.className).toBe(
      'animal-radio animal-radio--small animal-radio--vertical custom klass',
    );
  });

  it('每个 part 的类名与 data-part 与契约一致', () => {
    const { container } = render(Radio, { props: { options } });
    const item = container.querySelector('[data-part="item"]')!;

    expect(item.tagName).toBe('LABEL');
    expect(item.className).toBe('animal-radio__item');
    expect(item.querySelector('[data-part="dot"]')!.className).toBe('animal-radio__dot');
    expect(item.querySelector('[data-part="label"]')!.className).toBe('animal-radio__label');

    const input = item.querySelector('[data-part="input"]')!;
    expect(input.className).toBe('animal-radio__input');
    expect(input.getAttribute('type')).toBe('radio');
    expect(item.textContent).toContain('一');
  });

  it('同组 input 共享 name', () => {
    render(Radio, { props: { options } });
    const inputs = screen.getAllByRole('radio') as HTMLInputElement[];
    const names = new Set(inputs.map((input) => input.name));

    expect(names.size).toBe(1);
    expect([...names][0]).toMatch(/^animal-radio-/);
  });

  it('点击选中并触发 onChange', async () => {
    const onChange = vi.fn();
    const { container } = render(Radio, { props: { options, onChange } });
    const inputs = screen.getAllByRole('radio') as HTMLInputElement[];

    await fireEvent.click(inputs[1]!);
    expect(onChange).toHaveBeenCalledWith('b');

    const items = Array.from(container.querySelectorAll('[data-part="item"]'));
    expect(items[1]!.hasAttribute('data-checked')).toBe(true);
    expect(items[0]!.hasAttribute('data-checked')).toBe(false);
    expect(inputs[1]!.checked).toBe(true);
  });

  it('未选中时第一项进入 Tab 序列，选中后只有选中项是 tab stop', () => {
    const first = render(Radio, { props: { options } });
    expect(tabindexes()).toEqual(['0', '-1', '-1']);
    first.unmount();

    render(Radio, { props: { options, defaultValue: 'b' } });
    expect(tabindexes()).toEqual(['-1', '0', '-1']);
  });

  it('值命中不到任何选项（如空串）时，仍由第一项占住 Tab 序列', () => {
    const first = render(Radio, { props: { options, defaultValue: '' } });
    expect(tabindexes()).toEqual(['0', '-1', '-1']);
    first.unmount();

    // 受控给了一个已从 options 中移除的旧值，同样视为「未选中」。
    render(Radio, { props: { options, value: 'z' } });
    expect(tabindexes()).toEqual(['0', '-1', '-1']);
  });

  it('命中的选项被禁用时回落到第一个可用项', () => {
    const withDisabledHead: RadioOption[] = [
      { label: text('一'), value: 'a', disabled: true },
      { label: text('二'), value: 'b' },
      { label: text('三'), value: 'c' },
    ];
    render(Radio, { props: { options: withDisabledHead, defaultValue: 'a' } });

    expect(tabindexes()).toEqual(['-1', '0', '-1']);
  });

  it('方向键在组内移动、立即选中并聚焦，两端循环', async () => {
    const onChange = vi.fn();
    render(Radio, { props: { options, onChange } });
    const inputs = screen.getAllByRole('radio') as HTMLInputElement[];

    inputs[0]!.focus();
    await fireEvent.keyDown(inputs[0]!, { key: 'ArrowRight' });
    expect(onChange).toHaveBeenLastCalledWith('b');
    expect(document.activeElement).toBe(inputs[1]);
    expect(tabindexes()).toEqual(['-1', '0', '-1']);

    await fireEvent.keyDown(inputs[1]!, { key: 'ArrowRight' });
    expect(onChange).toHaveBeenLastCalledWith('c');

    await fireEvent.keyDown(inputs[2]!, { key: 'ArrowRight' });
    expect(onChange).toHaveBeenLastCalledWith('a');

    await fireEvent.keyDown(inputs[0]!, { key: 'ArrowLeft' });
    expect(onChange).toHaveBeenLastCalledWith('c');
  });

  it('方向键跳过禁用选项', async () => {
    const onChange = vi.fn();
    const withDisabled: RadioOption[] = [
      { label: text('一'), value: 'a' },
      { label: text('二'), value: 'b', disabled: true },
      { label: text('三'), value: 'c' },
    ];
    render(Radio, { props: { options: withDisabled, onChange } });
    const inputs = screen.getAllByRole('radio') as HTMLInputElement[];

    await fireEvent.keyDown(inputs[0]!, { key: 'ArrowRight' });
    expect(onChange).toHaveBeenLastCalledWith('c');
    expect(document.activeElement).toBe(inputs[2]);
  });

  it('组级 disabled 时不响应点击与方向键', async () => {
    const onChange = vi.fn();
    const { container } = render(Radio, { props: { options, disabled: true, onChange } });
    const inputs = screen.getAllByRole('radio') as HTMLInputElement[];

    await fireEvent.click(inputs[0]!);
    await fireEvent.keyDown(inputs[0]!, { key: 'ArrowRight' });
    expect(onChange).not.toHaveBeenCalled();

    expect(inputs.every((input) => input.disabled)).toBe(true);
    expect(tabindexes()).toEqual(['-1', '-1', '-1']);
    expect(
      Array.from(container.querySelectorAll('[data-part="item"]')).every((item) =>
        item.hasAttribute('data-disabled'),
      ),
    ).toBe(true);
  });
});

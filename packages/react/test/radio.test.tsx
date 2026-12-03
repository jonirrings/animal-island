import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vite-plus/test';

import { Radio } from '../src/radio/index.js';

const options = [
  { label: '甲', value: 'a' },
  { label: '乙', value: 'b' },
  { label: '丙', value: 'c' },
];

describe('Radio', () => {
  it('root 类名顺序：块 → size，且是 role=radiogroup', () => {
    const { container } = render(<Radio options={options} size="large" />);
    const root = container.querySelector('[data-part="root"]')!;

    expect(root.className).toBe('animal-radio animal-radio--large');
    expect(root.getAttribute('role')).toBe('radiogroup');
  });

  it('每项渲染 item / input / dot / label', () => {
    const { container } = render(<Radio options={options} />);

    expect(container.querySelectorAll('[data-part="item"]').length).toBe(3);
    expect(container.querySelector('[data-part="input"]')!.className).toBe('animal-radio__input');
    expect(container.querySelector('[data-part="dot"]')!.className).toBe('animal-radio__dot');
    expect(container.querySelector('[data-part="label"]')!.className).toBe('animal-radio__label');
  });

  it('只有已选项在 Tab 序列里（roving tabindex）', () => {
    const { container } = render(<Radio options={options} defaultValue="b" />);
    const inputs = container.querySelectorAll<HTMLInputElement>('[data-part="input"]');

    expect(inputs[0].tabIndex).toBe(-1);
    expect(inputs[1].tabIndex).toBe(0);
    expect(inputs[2].tabIndex).toBe(-1);
  });

  it('未选中时第一项是唯一 Tab 停靠点', () => {
    const { container } = render(<Radio options={options} />);
    const inputs = container.querySelectorAll<HTMLInputElement>('[data-part="input"]');

    expect(inputs[0].tabIndex).toBe(0);
    expect(inputs[1].tabIndex).toBe(-1);
  });

  it('同组 input 共享 name', () => {
    const { container } = render(<Radio options={options} />);
    const names = [...container.querySelectorAll('[data-part="input"]')].map((input) =>
      input.getAttribute('name'),
    );

    expect(new Set(names).size).toBe(1);
    expect(names[0]).toBeTruthy();
  });

  it('点击切换选中并派发新值', () => {
    const onChange = vi.fn();
    const { container } = render(
      <Radio options={options} defaultValue="a" onChange={onChange} />,
    );
    const items = container.querySelectorAll('[data-part="item"]');

    fireEvent.click(items[1]);

    expect(onChange).toHaveBeenCalledWith('b');
    expect(items[1].hasAttribute('data-checked')).toBe(true);
    expect(items[0].hasAttribute('data-checked')).toBe(false);
  });

  it('方向键移动到下一项并选中', () => {
    const onChange = vi.fn();
    const { container } = render(
      <Radio options={options} defaultValue="a" onChange={onChange} />,
    );
    const inputs = container.querySelectorAll('[data-part="input"]');

    fireEvent.keyDown(inputs[0], { key: 'ArrowRight' });

    expect(onChange).toHaveBeenCalledWith('b');
    expect(
      container.querySelectorAll('[data-part="item"]')[1].hasAttribute('data-checked'),
    ).toBe(true);
  });

  it('方向键在两端循环', () => {
    const onChange = vi.fn();
    const { container } = render(
      <Radio options={options} defaultValue="c" onChange={onChange} />,
    );
    const inputs = container.querySelectorAll('[data-part="input"]');

    fireEvent.keyDown(inputs[2], { key: 'ArrowRight' });
    expect(onChange).toHaveBeenCalledWith('a');
  });

  it('选项级禁用不可选中', () => {
    const onChange = vi.fn();
    const { container } = render(
      <Radio
        options={[{ label: '甲', value: 'a' }, { label: '乙', value: 'b', disabled: true }]}
        onChange={onChange}
      />,
    );
    const item = container.querySelectorAll('[data-part="item"]')[1];

    expect(item.hasAttribute('data-disabled')).toBe(true);
    fireEvent.click(item);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('受控时点击不改内部状态', () => {
    const onChange = vi.fn();
    const { container } = render(<Radio options={options} value="a" onChange={onChange} />);
    const items = container.querySelectorAll('[data-part="item"]');

    fireEvent.click(items[1]);
    expect(onChange).toHaveBeenCalledWith('b');
    expect(items[0].hasAttribute('data-checked')).toBe(true);
  });
});

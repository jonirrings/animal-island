import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vite-plus/test';

import { Checkbox } from '../src/checkbox/index.js';

const options = [
  { label: '甲', value: 'a' },
  { label: '乙', value: 'b' },
  { label: '丙', value: 'c' },
];

describe('Checkbox', () => {
  it('root 类名顺序：块 → size', () => {
    const { container } = render(<Checkbox options={options} size="small" />);
    expect(container.querySelector('[data-part="root"]')!.className).toBe(
      'animal-checkbox animal-checkbox--small',
    );
  });

  it('vertical 追加方向修饰符', () => {
    const { container } = render(<Checkbox options={options} direction="vertical" />);
    expect(container.querySelector('[data-part="root"]')!.className).toContain(
      'animal-checkbox--vertical',
    );
  });

  it('每个 part 的类名与 data-part 与契约一致', () => {
    const { container } = render(<Checkbox options={options} />);

    expect(container.querySelectorAll('[data-part="item"]').length).toBe(3);
    expect(container.querySelector('[data-part="item"]')!.className).toBe('animal-checkbox__item');
    expect(container.querySelector('[data-part="input"]')!.className).toBe(
      'animal-checkbox__input',
    );
    // SVG 元素的 className 是 SVGAnimatedString，必须读属性。
    expect(container.querySelector('[data-part="mark"]')!.getAttribute('class')).toBe(
      'animal-checkbox__mark',
    );
    expect(container.querySelector('[data-part="label"]')!.className).toBe(
      'animal-checkbox__label',
    );
  });

  it('选中项带 data-checked，未选中项不带', () => {
    const { container } = render(<Checkbox options={options} defaultValue={['a']} />);
    const items = container.querySelectorAll('[data-part="item"]');

    expect(items[0].hasAttribute('data-checked')).toBe(true);
    expect(items[1].hasAttribute('data-checked')).toBe(false);
  });

  it('点击未选中项勾选并派发完整数组', () => {
    const onChange = vi.fn();
    const { container } = render(
      <Checkbox options={options} defaultValue={['a']} onChange={onChange} />,
    );

    fireEvent.click(container.querySelectorAll('[data-part="item"]')[1]);

    expect(onChange).toHaveBeenCalledWith(['a', 'b']);
    expect(
      container.querySelectorAll('[data-part="item"]')[1].hasAttribute('data-checked'),
    ).toBe(true);
  });

  it('再次点击已选中项取消勾选', () => {
    const onChange = vi.fn();
    const { container } = render(
      <Checkbox options={options} defaultValue={['a', 'b']} onChange={onChange} />,
    );

    fireEvent.click(container.querySelectorAll('[data-part="item"]')[0]);
    expect(onChange).toHaveBeenCalledWith(['b']);
  });

  it('受控时点击不改内部状态', () => {
    const onChange = vi.fn();
    const { container } = render(<Checkbox options={options} value={['a']} onChange={onChange} />);

    fireEvent.click(container.querySelectorAll('[data-part="item"]')[1]);

    expect(onChange).toHaveBeenCalledWith(['a', 'b']);
    expect(
      container.querySelectorAll('[data-part="item"]')[1].hasAttribute('data-checked'),
    ).toBe(false);
  });

  it('选项级禁用不可切换', () => {
    const onChange = vi.fn();
    const { container } = render(
      <Checkbox
        options={[{ label: '甲', value: 'a' }, { label: '乙', value: 'b', disabled: true }]}
        onChange={onChange}
      />,
    );
    const item = container.querySelectorAll('[data-part="item"]')[1];

    expect(item.hasAttribute('data-disabled')).toBe(true);
    fireEvent.click(item);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('组级禁用把所有项标成 data-disabled', () => {
    const { container } = render(<Checkbox options={options} disabled />);
    const items = container.querySelectorAll('[data-part="item"]');

    expect([...items].every((item) => item.hasAttribute('data-disabled'))).toBe(true);
  });

  it('root 是 role=group', () => {
    const { container } = render(<Checkbox options={options} />);
    expect(container.querySelector('[data-part="root"]')!.getAttribute('role')).toBe('group');
  });
});

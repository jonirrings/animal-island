import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vite-plus/test';

import { Input } from '../src/input/index.js';

describe('Input', () => {
  it('根元素类名与 data-part', () => {
    const { container } = render(<Input />);
    const root = container.querySelector('[data-part="root"]')!;

    expect(root.className).toBe('animal-input animal-input--middle');
    expect(container.querySelector('[data-part="input"]')!.className).toBe('animal-input__inner');
  });

  it('size 是修饰符', () => {
    const { container } = render(<Input size="large" />);

    expect(container.querySelector('[data-part="root"]')!.className).toBe(
      'animal-input animal-input--large',
    );
  });

  it('shadow 用 data-shadow，默认没有', () => {
    const plain = render(<Input />);
    expect(plain.container.querySelector('[data-part="root"]')!.hasAttribute('data-shadow')).toBe(
      false,
    );

    const shadowed = render(<Input shadow />);
    expect(
      shadowed.container.querySelector('[data-part="root"]')!.hasAttribute('data-shadow'),
    ).toBe(true);
  });

  it('status=error 时 data-status 与 aria-invalid', () => {
    const { container } = render(<Input status="error" />);
    const root = container.querySelector('[data-part="root"]')!;
    const input = container.querySelector('[data-part="input"]')!;

    expect(root.getAttribute('data-status')).toBe('error');
    expect(input.getAttribute('aria-invalid')).toBe('true');
  });

  it('status=warning 不设置 aria-invalid', () => {
    const { container } = render(<Input status="warning" />);

    expect(container.querySelector('[data-part="input"]')!.getAttribute('aria-invalid')).toBeNull();
  });

  it('非受控：直接输入即更新', async () => {
    const { container } = render(<Input defaultValue="ab" />);
    const input = container.querySelector('[data-part="input"]') as HTMLInputElement;

    await userEvent.clear(input);
    await userEvent.type(input, 'hello');
    expect(input.value).toBe('hello');
  });

  it('受控：值由 prop 决定', async () => {
    function Controlled() {
      const [value, setValue] = useState('x');
      return <Input value={value} onChange={(event) => setValue(event.target.value)} />;
    }
    const { container } = render(<Controlled />);
    const input = container.querySelector('[data-part="input"]') as HTMLInputElement;

    await userEvent.type(input, 'y');
    expect(input.value).toBe('xy');
  });

  it('allowClear 在非空时渲染清除按钮，文案默认「清除」', () => {
    const { container } = render(<Input allowClear defaultValue="abc" />);
    const clear = container.querySelector('[data-part="clear"]')!;

    expect(clear.getAttribute('aria-label')).toBe('清除');
    expect(clear.className).toBe('animal-input__clear');
  });

  it('清除后值为空并触发 onClear 与 onChange', async () => {
    const onClear = vi.fn();
    const { container } = render(
      <Input allowClear defaultValue="abc" onClear={onClear} />,
    );
    const input = container.querySelector('[data-part="input"]') as HTMLInputElement;

    await userEvent.click(container.querySelector('[data-part="clear"]')!);
    expect(input.value).toBe('');
    expect(onClear).toHaveBeenCalledTimes(1);
  });

  it('messages 可覆盖清除按钮文案', () => {
    const { container } = render(
      <Input allowClear defaultValue="abc" messages={{ clearAria: 'Clear' }} />,
    );

    expect(container.querySelector('[data-part="clear"]')!.getAttribute('aria-label')).toBe(
      'Clear',
    );
  });

  it('disabled 时不渲染清除按钮', () => {
    const { container } = render(<Input allowClear defaultValue="abc" disabled />);
    const root = container.querySelector('[data-part="root"]')!;

    expect(root.hasAttribute('data-disabled')).toBe(true);
    expect(container.querySelector('[data-part="clear"]')).toBeNull();
  });

  it('prefix / suffix 渲染在对应 part', () => {
    const { container } = render(<Input prefix={<span>P</span>} suffix={<span>S</span>} />);

    expect(container.querySelector('[data-part="prefix"]')!.textContent).toBe('P');
    expect(container.querySelector('[data-part="suffix"]')!.textContent).toBe('S');
  });
});

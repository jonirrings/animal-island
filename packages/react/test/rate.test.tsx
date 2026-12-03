import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vite-plus/test';

import { Rate } from '../src/rate/index.js';

describe('Rate', () => {
  it('root 类名顺序：块 → size，且是 role=radiogroup', () => {
    const { container } = render(<Rate size="small" />);
    const root = container.querySelector('[data-part="root"]')!;

    expect(root.className).toBe('animal-rate animal-rate--small');
    expect(root.getAttribute('role')).toBe('radiogroup');
  });

  it('count 决定星星数量，part 类名符合契约', () => {
    const { container } = render(<Rate count={3} />);

    expect(container.querySelectorAll('[data-part="item"]').length).toBe(3);
    expect(container.querySelector('[data-part="item"]')!.className).toBe('animal-rate__item');
    expect(container.querySelector('[data-part="input"]')!.className).toBe('animal-rate__input');
    expect(container.querySelector('[data-part="star"]')!.className).toBe('animal-rate__star');
  });

  it('已点亮的星星带 data-active', () => {
    const { container } = render(<Rate defaultValue={3} />);
    const items = container.querySelectorAll('[data-part="item"]');

    for (let index = 0; index < 5; index += 1) {
      expect(items[index].hasAttribute('data-active')).toBe(index < 3);
    }
  });

  it('点击星星设值', () => {
    const onChange = vi.fn();
    const { container } = render(<Rate onChange={onChange} />);

    fireEvent.click(container.querySelectorAll('[data-part="item"]')[3]);
    expect(onChange).toHaveBeenCalledWith(4);
  });

  it('再次点击同一颗星归零（allowClear 默认开启）', () => {
    const onChange = vi.fn();
    const { container } = render(<Rate defaultValue={3} onChange={onChange} />);

    const input = container.querySelectorAll('[data-part="input"]')[2];
    fireEvent.click(input);
    expect(onChange).toHaveBeenCalledWith(0);
  });

  it('allowClear=false 时再次点击不清零', () => {
    const onChange = vi.fn();
    const { container } = render(
      <Rate defaultValue={3} allowClear={false} onChange={onChange} />,
    );

    fireEvent.click(container.querySelectorAll('[data-part="input"]')[2]);
    expect(onChange).not.toHaveBeenCalledWith(0);
  });

  it('只读时带 data-readonly 且 input 被禁用', () => {
    const { container } = render(<Rate defaultValue={2} readonly />);
    const root = container.querySelector('[data-part="root"]')!;
    const input = container.querySelectorAll<HTMLInputElement>('[data-part="input"]')[0];

    expect(root.hasAttribute('data-readonly')).toBe(true);
    expect(root.getAttribute('aria-readonly')).toBe('true');
    expect(input.disabled).toBe(true);
  });

  it('只读时点击不触发 onChange', () => {
    const onChange = vi.fn();
    const { container } = render(<Rate defaultValue={2} readonly onChange={onChange} />);

    fireEvent.click(container.querySelectorAll('[data-part="item"]')[4], { force: true });
    expect(onChange).not.toHaveBeenCalled();
  });

  it('ArrowRight 加分且不超过 count', () => {
    const onChange = vi.fn();
    const { container } = render(<Rate defaultValue={4} onChange={onChange} />);
    const input = container.querySelectorAll('[data-part="input"]')[3];

    fireEvent.keyDown(input, { key: 'ArrowRight' });
    expect(onChange).toHaveBeenLastCalledWith(5);

    fireEvent.keyDown(input, { key: 'ArrowRight' });
    expect(onChange).toHaveBeenLastCalledWith(5);
  });

  it('ArrowLeft 减分下限为 1', () => {
    const onChange = vi.fn();
    const { container } = render(<Rate defaultValue={2} onChange={onChange} />);
    const input = container.querySelectorAll('[data-part="input"]')[1];

    fireEvent.keyDown(input, { key: 'ArrowLeft' });
    expect(onChange).toHaveBeenLastCalledWith(1);

    fireEvent.keyDown(input, { key: 'ArrowLeft' });
    expect(onChange).toHaveBeenLastCalledWith(1);
  });

  it('Home / End 跳到两端', () => {
    const onChange = vi.fn();
    const { container } = render(<Rate defaultValue={3} onChange={onChange} />);
    const input = container.querySelectorAll('[data-part="input"]')[2];

    fireEvent.keyDown(input, { key: 'Home' });
    expect(onChange).toHaveBeenLastCalledWith(1);

    fireEvent.keyDown(input, { key: 'End' });
    expect(onChange).toHaveBeenLastCalledWith(5);
  });

  it('悬停预览只改视觉，不触发 onChange', () => {
    const onChange = vi.fn();
    const { container } = render(<Rate defaultValue={1} onChange={onChange} />);
    const items = container.querySelectorAll('[data-part="item"]');

    fireEvent.mouseEnter(items[3]);
    expect(items[3].hasAttribute('data-active')).toBe(true);
    expect(onChange).not.toHaveBeenCalled();

    fireEvent.mouseLeave(container.querySelector('[data-part="root"]')!);
    expect(items[3].hasAttribute('data-active')).toBe(false);
  });

  it('受控时点击不改内部状态', () => {
    const onChange = vi.fn();
    const { container } = render(<Rate value={2} onChange={onChange} />);
    const items = container.querySelectorAll('[data-part="item"]');

    fireEvent.click(items[4]);
    expect(onChange).toHaveBeenCalledWith(5);
    expect(items[1].hasAttribute('data-active')).toBe(true);
    expect(items[4].hasAttribute('data-active')).toBe(false);
  });
});

import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vite-plus/test';

import { Switch } from '../src/switch/index.js';

describe('Switch', () => {
  it('root 类名顺序：块 → size，且是 role=switch 的 button', () => {
    const { container } = render(<Switch size="small" />);
    const root = container.querySelector('[data-part="root"]')!;

    expect(root.className).toBe('animal-switch animal-switch--small');
    expect(root.tagName).toBe('BUTTON');
    expect(root.getAttribute('role')).toBe('switch');
  });

  it('handle / inner 的类名符合契约', () => {
    const { container } = render(<Switch />);
    expect(container.querySelector('[data-part="handle"]')!.className).toBe(
      'animal-switch__handle',
    );
    expect(container.querySelector('[data-part="inner"]')!.className).toBe('animal-switch__inner');
  });

  it('未选中时 aria-checked=false 且不带 data-checked', () => {
    const { container } = render(<Switch />);
    const root = container.querySelector('[data-part="root"]')!;

    expect(root.getAttribute('aria-checked')).toBe('false');
    expect(root.hasAttribute('data-checked')).toBe(false);
  });

  it('点击切换到选中并派发 true', () => {
    const onChange = vi.fn();
    const { container } = render(<Switch onChange={onChange} />);
    const root = container.querySelector('[data-part="root"]')!;

    fireEvent.click(root);

    expect(onChange).toHaveBeenCalledWith(true);
    expect(root.getAttribute('aria-checked')).toBe('true');
    expect(root.hasAttribute('data-checked')).toBe(true);
  });

  it('loading 时点击不切换，但节点未被禁用', () => {
    const onChange = vi.fn();
    const { container } = render(<Switch loading onChange={onChange} />);
    const root = container.querySelector('[data-part="root"]')!;

    expect(root.hasAttribute('data-loading')).toBe(true);
    expect(root.getAttribute('aria-busy')).toBe('true');
    expect((root as HTMLButtonElement).disabled).toBe(false);

    fireEvent.click(root);
    expect(onChange).not.toHaveBeenCalled();
    expect(root.getAttribute('aria-checked')).toBe('false');
  });

  it('disabled 时不可点击且带 data-disabled', () => {
    const onChange = vi.fn();
    const { container } = render(<Switch disabled onChange={onChange} />);
    const root = container.querySelector('[data-part="root"]')!;

    expect((root as HTMLButtonElement).disabled).toBe(true);
    expect(root.hasAttribute('data-disabled')).toBe(true);
    fireEvent.click(root);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('loading 时渲染 spinner part', () => {
    const { container } = render(<Switch loading />);
    expect(container.querySelector('[data-part="spinner"]')!.className).toBe(
      'animal-switch__spinner',
    );
  });

  it('checkedChildren / unCheckedChildren 渲染在 inner 里', () => {
    // 用受控 checked 驱动切换：defaultChecked 只在挂载时初始化一次。
    const { container, rerender } = render(<Switch unCheckedChildren="关" />);
    expect(container.querySelector('[data-part="inner"]')!.textContent).toBe('关');

    rerender(<Switch checked checkedChildren="开" unCheckedChildren="关" />);
    expect(container.querySelector('[data-part="inner"]')!.textContent).toBe('开');
  });

  it('受控时点击不改内部状态', () => {
    const onChange = vi.fn();
    const { container } = render(<Switch checked={false} onChange={onChange} />);
    const root = container.querySelector('[data-part="root"]')!;

    fireEvent.click(root);
    expect(onChange).toHaveBeenCalledWith(true);
    expect(root.getAttribute('aria-checked')).toBe('false');
  });

  it('aria-label 透传到 root', () => {
    const { container } = render(<Switch aria-label="夜灯" />);
    expect(container.querySelector('[data-part="root"]')!.getAttribute('aria-label')).toBe('夜灯');
  });
});

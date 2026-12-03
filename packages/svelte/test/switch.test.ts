import { fireEvent, render, screen } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { describe, expect, it, vi } from 'vite-plus/test';

import { Switch } from '../src/switch/index.js';

const text = (value: string) => createRawSnippet(() => ({ render: () => `<span>${value}</span>` }));

describe('Switch', () => {
  it('根类名顺序：块 → 尺寸 → 使用方类名', () => {
    const { container } = render(Switch, { props: {} });
    const root = container.querySelector('[data-part="root"]')!;

    expect(root.className).toBe('animal-switch animal-switch--default');
    expect(root.tagName).toBe('BUTTON');
    expect(root.getAttribute('role')).toBe('switch');
    expect(root.getAttribute('type')).toBe('button');
  });

  it('small 尺寸与使用方类名依次追加', () => {
    const { container } = render(Switch, {
      props: { size: 'small', className: 'custom', class: 'klass' },
    });

    expect(container.querySelector('[data-part="root"]')!.className).toBe(
      'animal-switch animal-switch--small custom klass',
    );
  });

  it('每个 part 的类名与 data-part 与契约一致，spinner 仅 loading 时存在', () => {
    const { container } = render(Switch, { props: {} });

    expect(container.querySelector('[data-part="handle"]')!.className).toBe(
      'animal-switch__handle',
    );
    expect(container.querySelector('[data-part="inner"]')!.className).toBe(
      'animal-switch__inner',
    );
    expect(container.querySelector('[data-part="spinner"]')).toBeNull();
  });

  it('loading 渲染 spinner、data-loading 与 aria-busy', () => {
    const { container } = render(Switch, { props: { loading: true } });
    const root = container.querySelector('[data-part="root"]')!;

    expect(root.hasAttribute('data-loading')).toBe(true);
    expect(root.getAttribute('aria-busy')).toBe('true');
    expect(container.querySelector('[data-part="spinner"]')!.className).toBe(
      'animal-switch__spinner',
    );
    expect((root as HTMLButtonElement).disabled).toBe(false);
  });

  it('点击切换 aria-checked、data-checked 并触发 onChange', async () => {
    const onChange = vi.fn();
    const { container } = render(Switch, { props: { onChange } });
    const button = screen.getByRole('switch');
    const root = container.querySelector('[data-part="root"]')!;

    expect(button.getAttribute('aria-checked')).toBe('false');
    expect(root.hasAttribute('data-checked')).toBe(false);

    await fireEvent.click(button);
    expect(onChange).toHaveBeenLastCalledWith(true);
    expect(button.getAttribute('aria-checked')).toBe('true');
    expect(root.hasAttribute('data-checked')).toBe(true);

    await fireEvent.click(button);
    expect(onChange).toHaveBeenLastCalledWith(false);
    expect(button.getAttribute('aria-checked')).toBe('false');
    expect(root.hasAttribute('data-checked')).toBe(false);
  });

  it('受控模式不写内部状态', async () => {
    const onChange = vi.fn();
    render(Switch, { props: { checked: false, onChange } });
    const button = screen.getByRole('switch');

    await fireEvent.click(button);
    expect(onChange).toHaveBeenCalledWith(true);
    expect(button.getAttribute('aria-checked')).toBe('false');
    expect(button.hasAttribute('data-checked')).toBe(false);
  });

  it('loading 期间点击不切换', async () => {
    const onChange = vi.fn();
    const { container } = render(Switch, { props: { loading: true, onChange } });
    const button = screen.getByRole('switch');

    await fireEvent.click(button);
    expect(onChange).not.toHaveBeenCalled();
    expect(button.getAttribute('aria-checked')).toBe('false');
    expect(container.querySelector('[data-part="root"]')!.hasAttribute('data-checked')).toBe(false);
  });

  it('disabled 时按钮禁用且不切换', async () => {
    const onChange = vi.fn();
    const { container } = render(Switch, { props: { disabled: true, onChange } });
    const button = screen.getByRole('switch');

    expect((button as HTMLButtonElement).disabled).toBe(true);
    expect(button.hasAttribute('data-disabled')).toBe(true);

    await fireEvent.click(button);
    expect(onChange).not.toHaveBeenCalled();
    expect(button.getAttribute('aria-checked')).toBe('false');
    expect(container.querySelector('[data-part="root"]')!.hasAttribute('data-checked')).toBe(false);
  });

  it('checkedChildren / unCheckedChildren 随状态切换', async () => {
    const { rerender } = render(Switch, {
      props: { checkedChildren: text('开'), unCheckedChildren: text('关') },
    });
    const button = screen.getByRole('switch');

    expect(button.textContent?.trim()).toBe('关');

    await rerender({ checkedChildren: text('开'), unCheckedChildren: text('关'), checked: true });
    expect(button.textContent?.trim()).toBe('开');
  });

  it('ariaLabel 映射到 aria-label', () => {
    render(Switch, { props: { ariaLabel: '夜间模式' } });

    expect(screen.getByRole('switch').getAttribute('aria-label')).toBe('夜间模式');
  });

  it('Space 的 keydown 不被取消，交给原生 button 派发 click', () => {
    const onChange = vi.fn();
    render(Switch, { props: { onChange } });
    const button = screen.getByRole('switch');

    const keydown = new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true });
    button.dispatchEvent(keydown);

    // 取消 keydown 会连带取消原生 button 的 Space 激活（已在 Chromium 实测确认）。
    expect(keydown.defaultPrevented).toBe(false);

    button.click();
    expect(onChange).toHaveBeenCalledWith(true);
  });
});

import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vite-plus/test';

import { Rate } from '../src/rate/index.js';

const activeFlags = (container: HTMLElement) =>
  Array.from(container.querySelectorAll('[data-part="item"]')).map((item) =>
    item.hasAttribute('data-active'),
  );

const tabindexes = () =>
  (screen.getAllByRole('radio') as HTMLInputElement[]).map((input) =>
    input.getAttribute('tabindex'),
  );

describe('Rate', () => {
  it('根类名顺序：块 → 尺寸 → 使用方类名', () => {
    const { container } = render(Rate, { props: {} });
    const root = container.querySelector('[data-part="root"]')!;

    expect(root.className).toBe('animal-rate animal-rate--middle');
    expect(root.getAttribute('role')).toBe('radiogroup');
    expect(root.getAttribute('data-part')).toBe('root');
  });

  it('small 尺寸与使用方类名依次追加', () => {
    const { container } = render(Rate, {
      props: { size: 'small', className: 'custom', class: 'klass' },
    });

    expect(container.querySelector('[data-part="root"]')!.className).toBe(
      'animal-rate animal-rate--small custom klass',
    );
  });

  it('每个 part 的类名与 data-part 与契约一致，数量由 count 决定', () => {
    const { container } = render(Rate, { props: { count: 3 } });
    const items = Array.from(container.querySelectorAll('[data-part="item"]'));

    expect(items).toHaveLength(3);
    for (const item of items) {
      expect(item.tagName).toBe('LABEL');
      expect(item.className).toBe('animal-rate__item');
      expect(item.querySelector('[data-part="input"]')!.className).toBe('animal-rate__input');
      expect(item.querySelector('[data-part="splash"]')!.className).toBe('animal-rate__splash');
      expect(item.querySelector('[data-part="star"]')!.className).toBe('animal-rate__star');
    }
  });

  it('点击设值并点亮到该星', async () => {
    const onChange = vi.fn();
    const { container } = render(Rate, { props: { onChange } });
    const inputs = screen.getAllByRole('radio') as HTMLInputElement[];

    await fireEvent.click(inputs[2]!);
    expect(onChange).toHaveBeenLastCalledWith(3);
    expect(activeFlags(container)).toEqual([true, true, true, false, false]);
    expect(inputs[2]!.checked).toBe(true);
  });

  it('再次点击同一颗星归零（allowClear）', async () => {
    const onChange = vi.fn();
    const { container } = render(Rate, { props: { onChange } });
    const inputs = screen.getAllByRole('radio') as HTMLInputElement[];

    await fireEvent.click(inputs[2]!);
    await fireEvent.click(inputs[2]!);

    expect(onChange).toHaveBeenLastCalledWith(0);
    expect(activeFlags(container)).toEqual([false, false, false, false, false]);
  });

  it('allowClear=false 时再次点击保持原值', async () => {
    const onChange = vi.fn();
    const { container } = render(Rate, { props: { allowClear: false, onChange } });
    const inputs = screen.getAllByRole('radio') as HTMLInputElement[];

    await fireEvent.click(inputs[2]!);
    await fireEvent.click(inputs[2]!);

    expect(onChange).toHaveBeenLastCalledWith(3);
    expect(activeFlags(container)).toEqual([true, true, true, false, false]);
  });

  it('readonly 不响应点击与键盘，input 全部 disabled', async () => {
    const onChange = vi.fn();
    const { container } = render(Rate, { props: { value: 2, readonly: true, onChange } });
    const root = container.querySelector('[data-part="root"]')!;
    const inputs = screen.getAllByRole('radio') as HTMLInputElement[];

    expect(root.getAttribute('aria-readonly')).toBe('true');
    expect(root.hasAttribute('data-readonly')).toBe(true);
    expect(inputs.every((input) => input.disabled)).toBe(true);

    await fireEvent.click(inputs[3]!);
    await fireEvent.keyDown(root, { key: 'ArrowRight' });
    expect(onChange).not.toHaveBeenCalled();
    expect(activeFlags(container)).toEqual([true, true, false, false, false]);
  });

  it('roving tabindex：未评分时第一颗星，评分后为选中星', () => {
    const first = render(Rate, { props: {} });
    expect(tabindexes()).toEqual(['0', '-1', '-1', '-1', '-1']);
    first.unmount();

    render(Rate, { props: { defaultValue: 3 } });
    expect(tabindexes()).toEqual(['-1', '-1', '0', '-1', '-1']);
  });

  it('ArrowRight 上限为 count，ArrowLeft 下限为 1', async () => {
    const onChange = vi.fn();
    const { container, unmount } = render(Rate, { props: { defaultValue: 5, onChange } });
    const root = container.querySelector('[data-part="root"]')!;

    await fireEvent.keyDown(root, { key: 'ArrowRight' });
    expect(onChange).toHaveBeenLastCalledWith(5);
    expect(document.activeElement).toBe(screen.getAllByRole('radio')[4]);

    onChange.mockClear();
    unmount();

    const second = render(Rate, { props: { defaultValue: 1, onChange } });
    await fireEvent.keyDown(second.container.querySelector('[data-part="root"]')!, {
      key: 'ArrowLeft',
    });
    expect(onChange).toHaveBeenLastCalledWith(1);
  });

  it('Home / End 跳到 1 与 count', async () => {
    const onChange = vi.fn();
    const { container } = render(Rate, { props: { defaultValue: 3, count: 6, onChange } });
    const root = container.querySelector('[data-part="root"]')!;

    await fireEvent.keyDown(root, { key: 'End' });
    expect(onChange).toHaveBeenLastCalledWith(6);

    await fireEvent.keyDown(root, { key: 'Home' });
    expect(onChange).toHaveBeenLastCalledWith(1);
  });

  it('悬停只预览，离开后回到已提交值', async () => {
    const { container } = render(Rate, { props: { defaultValue: 2 } });
    const items = container.querySelectorAll('[data-part="item"]');

    await fireEvent.mouseEnter(items[3]!);
    expect(activeFlags(container)).toEqual([true, true, true, true, false]);

    await fireEvent.mouseLeave(container.querySelector('[data-part="root"]')!);
    expect(activeFlags(container)).toEqual([true, true, false, false, false]);
  });
});

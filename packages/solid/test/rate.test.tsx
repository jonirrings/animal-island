import { createSignal } from 'solid-js';
import { describe, expect, it, vi } from 'vite-plus/test';

import { Rate } from '../src/rate/index.js';
import { click, flush, keydown, mount } from './helpers.js';

function itemsOf(container: HTMLElement): HTMLLabelElement[] {
  return Array.from(container.querySelectorAll<HTMLLabelElement>('[data-part="item"]'));
}

function inputsOf(container: HTMLElement): HTMLInputElement[] {
  return Array.from(container.querySelectorAll<HTMLInputElement>('[data-part="input"]'));
}

function activeCount(container: HTMLElement): number {
  return container.querySelectorAll('[data-part="item"][data-active]').length;
}

describe('Rate', () => {
  it('根元素类名顺序：块 → 尺寸 → 使用方 class', () => {
    const plain = mount(() => <Rate />);
    expect(plain.container.querySelector('[data-part="root"]')!.className).toBe(
      'animal-rate animal-rate--middle',
    );

    const custom = mount(() => <Rate size="large" class="my-rate" />);
    expect(custom.container.querySelector('[data-part="root"]')!.className).toBe(
      'animal-rate animal-rate--large my-rate',
    );
  });

  it('每个 part 的类名与 data-part', () => {
    const { container } = mount(() => <Rate defaultValue={2} />);
    const root = container.querySelector('[data-part="root"]')!;
    const items = itemsOf(container);
    const inputs = inputsOf(container);

    expect(root.getAttribute('role')).toBe('radiogroup');
    expect(items).toHaveLength(5);
    expect(items[0].className).toBe('animal-rate__item');
    expect(inputs[0].className).toBe('animal-rate__input');
    expect(inputs[0].type).toBe('radio');
    expect(inputs[0].getAttribute('aria-label')).toBe('1 星');

    const splash = items[0].querySelector('[data-part="splash"]')!;
    const star = items[0].querySelector('[data-part="star"]')!;
    expect(splash.className).toBe('animal-rate__splash');
    expect(star.className).toBe('animal-rate__star');
    expect(star.getAttribute('aria-hidden')).toBe('true');
  });

  it('data-active 按已提交值点亮', () => {
    const { container } = mount(() => <Rate defaultValue={3} />);

    expect(activeCount(container)).toBe(3);
    expect(itemsOf(container)[2].hasAttribute('data-active')).toBe(true);
    expect(itemsOf(container)[3].hasAttribute('data-active')).toBe(false);
  });

  it('点击设值并触发 onChange', () => {
    const onChange = vi.fn();
    const { container } = mount(() => (
      <Rate defaultValue={1} onChange={onChange} />
    ));

    click(inputsOf(container)[3]);

    expect(onChange).toHaveBeenLastCalledWith(4);
    expect(activeCount(container)).toBe(4);
  });

  it('再次点击同一颗星归零（allowClear 默认开启）', () => {
    const onChange = vi.fn();
    const { container } = mount(() => (
      <Rate defaultValue={3} onChange={onChange} />
    ));

    click(inputsOf(container)[2]);

    expect(onChange).toHaveBeenLastCalledWith(0);
    expect(activeCount(container)).toBe(0);
  });

  it('allowClear=false 时再次点击同一颗星不归零', () => {
    const { container } = mount(() => <Rate defaultValue={3} allowClear={false} />);

    click(inputsOf(container)[2]);

    expect(activeCount(container)).toBe(3);
  });

  it('readonly：data-readonly / aria-readonly，点击与键盘都不响应', () => {
    const onChange = vi.fn();
    const { container } = mount(() => (
      <Rate defaultValue={2} readonly onChange={onChange} />
    ));
    const root = container.querySelector('[data-part="root"]')!;
    const inputs = inputsOf(container);

    expect(root.hasAttribute('data-readonly')).toBe(true);
    expect(root.getAttribute('aria-readonly')).toBe('true');
    expect(inputs.every((input) => input.disabled)).toBe(true);
    expect(inputs.every((input) => input.getAttribute('tabindex') === '-1')).toBe(true);

    click(inputs[3]);
    keydown(root, 'ArrowRight');

    expect(onChange).not.toHaveBeenCalled();
    expect(activeCount(container)).toBe(2);
  });

  it('键盘 ArrowRight 增加并在 count 处封顶，同时移动焦点', () => {
    const onChange = vi.fn();
    const { container } = mount(() => (
      <Rate count={3} defaultValue={2} onChange={onChange} />
    ));
    const inputs = inputsOf(container);

    keydown(inputs[1], 'ArrowRight');

    expect(onChange).toHaveBeenLastCalledWith(3);
    expect(activeCount(container)).toBe(3);
    expect(document.activeElement).toBe(inputs[2]);

    keydown(inputs[2], 'ArrowRight');

    expect(onChange).toHaveBeenLastCalledWith(3);
    expect(activeCount(container)).toBe(3);
  });

  it('键盘 ArrowLeft 下限为 1，Home / End 设置边界', () => {
    const onChange = vi.fn();
    const { container } = mount(() => (
      <Rate count={3} defaultValue={1} onChange={onChange} />
    ));
    const inputs = inputsOf(container);

    keydown(inputs[0], 'ArrowLeft');
    expect(onChange).toHaveBeenLastCalledWith(1);
    expect(activeCount(container)).toBe(1);

    keydown(inputs[0], 'End');
    expect(onChange).toHaveBeenLastCalledWith(3);
    expect(activeCount(container)).toBe(3);

    keydown(inputs[2], 'Home');
    expect(onChange).toHaveBeenLastCalledWith(1);
    expect(activeCount(container)).toBe(1);
  });

  it('roving tabindex：选中星为 0，未评分时第一颗星为 0', () => {
    const selected = mount(() => <Rate defaultValue={2} />);
    expect(inputsOf(selected.container).map((input) => input.getAttribute('tabindex'))).toEqual([
      '-1',
      '0',
      '-1',
      '-1',
      '-1',
    ]);

    const empty = mount(() => <Rate />);
    expect(inputsOf(empty.container).map((input) => input.getAttribute('tabindex'))).toEqual([
      '0',
      '-1',
      '-1',
      '-1',
      '-1',
    ]);
  });

  it('悬停只预览，鼠标离开后回到已提交值', () => {
    const { container } = mount(() => <Rate defaultValue={2} />);
    const items = itemsOf(container);
    const root = container.querySelector('[data-part="root"]')!;

    items[3].dispatchEvent(new MouseEvent('mouseenter'));
    flush();
    expect(activeCount(container)).toBe(4);

    root.dispatchEvent(new MouseEvent('mouseleave'));
    flush();
    expect(activeCount(container)).toBe(2);
  });

  it('受控：点击不写内部状态，显示跟随 value', () => {
    const onChange = vi.fn();
    const { container } = mount(() => (
      <Rate value={2} onChange={onChange} />
    ));

    click(inputsOf(container)[3]);

    expect(onChange).toHaveBeenCalledWith(4);
    expect(activeCount(container)).toBe(2);
  });

  it('受控：使用方写回 value 后状态更新', () => {
    const [value, setValue] = createSignal(2);
    const { container } = mount(() => (
      <Rate value={value()} onChange={(next) => setValue(next)} />
    ));

    click(inputsOf(container)[3]);

    expect(value()).toBe(4);
    expect(activeCount(container)).toBe(4);
  });
});

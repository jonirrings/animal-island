import { createSignal, flush } from 'solid-js';
import { describe, expect, it, vi } from 'vite-plus/test';

import { Input } from '../src/input/index.js';
import { mount } from './helpers.js';

describe('Input', () => {
  it('根元素类名与 data-part', () => {
    const { container } = mount(() => <Input />);

    expect(container.querySelector('[data-part="root"]')!.className).toBe(
      'animal-input animal-input--middle',
    );
  });

  it('shadow 用 data-shadow，默认没有', () => {
    const plain = mount(() => <Input />);
    expect(plain.container.querySelector('[data-part="root"]')!.hasAttribute('data-shadow')).toBe(
      false,
    );

    const shadowed = mount(() => <Input shadow />);
    expect(
      shadowed.container.querySelector('[data-part="root"]')!.hasAttribute('data-shadow'),
    ).toBe(true);
  });

  it('status=error 时 data-status 与 aria-invalid', () => {
    const { container } = mount(() => <Input status="error" />);

    expect(container.querySelector('[data-part="root"]')!.getAttribute('data-status')).toBe('error');
    expect(container.querySelector('[data-part="input"]')!.getAttribute('aria-invalid')).toBe('true');
  });

  it('受控：值由 prop 决定', () => {
    const [value, setValue] = createSignal('x');
    const { container } = mount(() => (
      <Input value={value()} onChange={(next) => setValue(next)} />
    ));
    const input = container.querySelector('[data-part="input"]') as HTMLInputElement;

    input.value = 'xy';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    // Solid 2 的写入默认批处理，断言前需要冲刷更新队列
    flush();

    expect(value()).toBe('xy');
    expect(input.value).toBe('xy');
  });

  it('allowClear 在非空时渲染清除按钮，文案默认「清除」', () => {
    const { container } = mount(() => <Input allowClear defaultValue="abc" />);

    expect(container.querySelector('[data-part="clear"]')!.getAttribute('aria-label')).toBe('清除');
  });

  it('清除后值为空并触发 onClear', () => {
    const onClear = vi.fn();
    const { container } = mount(() => (
      <Input allowClear defaultValue="abc" onClear={onClear} />
    ));
    const clear = container.querySelector('[data-part="clear"]') as HTMLButtonElement;

    clear.click();
    expect(onClear).toHaveBeenCalledTimes(1);
    expect((container.querySelector('[data-part="input"]') as HTMLInputElement).value).toBe('');
  });

  it('messages 可覆盖清除按钮文案', () => {
    const { container } = mount(() => (
      <Input allowClear defaultValue="abc" messages={{ clearAria: 'Clear' }} />
    ));

    expect(container.querySelector('[data-part="clear"]')!.getAttribute('aria-label')).toBe('Clear');
  });

  it('disabled 时不渲染清除按钮', () => {
    const { container } = mount(() => <Input allowClear defaultValue="abc" disabled />);

    expect(container.querySelector('[data-part="root"]')!.hasAttribute('data-disabled')).toBe(true);
    expect(container.querySelector('[data-part="clear"]')).toBeNull();
  });
});

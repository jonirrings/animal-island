import { fireEvent, render } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vite-plus/test';

import { Input } from '../src/input/index.js';

const inputOf = (container: HTMLElement) =>
  container.querySelector('[data-part="input"]') as HTMLInputElement;

describe('Input', () => {
  it('根元素类名与 data-part', () => {
    const { container } = render(Input);

    expect(container.querySelector('[data-part="root"]')!.className).toBe(
      'animal-input animal-input--middle',
    );
  });

  it('shadow 用 data-shadow，默认没有', () => {
    const plain = render(Input);
    expect(plain.container.querySelector('[data-part="root"]')!.hasAttribute('data-shadow')).toBe(
      false,
    );

    const shadowed = render(Input, { props: { shadow: true } });
    expect(
      shadowed.container.querySelector('[data-part="root"]')!.hasAttribute('data-shadow'),
    ).toBe(true);
  });

  it('status=error 时 aria-invalid', () => {
    const { container } = render(Input, { props: { status: 'error' } });

    expect(container.querySelector('[data-part="root"]')!.getAttribute('data-status')).toBe('error');
    expect(inputOf(container).getAttribute('aria-invalid')).toBe('true');
  });

  it('非受控：defaultValue 作为初值', () => {
    const { container } = render(Input, { props: { defaultValue: 'ab' } });

    expect(inputOf(container).value).toBe('ab');
  });

  it('输入触发 onChange', async () => {
    const onChange = vi.fn();
    const { container } = render(Input, { props: { defaultValue: '', onChange } });

    await fireEvent.input(inputOf(container), { target: { value: 'hi' } });
    expect(onChange).toHaveBeenCalledWith('hi', expect.anything());
  });

  it('allowClear 在非空时渲染清除按钮，文案默认「清除」', () => {
    const { container } = render(Input, { props: { allowClear: true, defaultValue: 'abc' } });

    expect(container.querySelector('[data-part="clear"]')!.getAttribute('aria-label')).toBe('清除');
  });

  it('清除后值为空并触发 onClear', async () => {
    const onClear = vi.fn();
    const { container } = render(Input, {
      props: { allowClear: true, defaultValue: 'abc', onClear },
    });

    await fireEvent.click(container.querySelector('[data-part="clear"]')!);
    expect(onClear).toHaveBeenCalledTimes(1);
    expect(inputOf(container).value).toBe('');
  });

  it('messages 可覆盖清除按钮文案', () => {
    const { container } = render(Input, {
      props: { allowClear: true, defaultValue: 'abc', messages: { clearAria: 'Clear' } },
    });

    expect(container.querySelector('[data-part="clear"]')!.getAttribute('aria-label')).toBe('Clear');
  });

  it('disabled 时不渲染清除按钮', () => {
    const { container } = render(Input, {
      props: { allowClear: true, defaultValue: 'abc', disabled: true },
    });

    expect(container.querySelector('[data-part="root"]')!.hasAttribute('data-disabled')).toBe(true);
    expect(container.querySelector('[data-part="clear"]')).toBeNull();
  });
});

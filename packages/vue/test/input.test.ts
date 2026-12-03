import { mount } from '@vue/test-utils';
import { describe, expect, it, vi } from 'vite-plus/test';

import { Input } from '../src/input/index.js';

describe('Input', () => {
  it('根元素类名与 data-part', () => {
    const wrapper = mount(Input);

    expect(wrapper.classes()).toEqual(['animal-input', 'animal-input--middle']);
    expect(wrapper.find('[data-part="input"]').classes()).toEqual(['animal-input__inner']);
  });

  it('size 是修饰符', () => {
    const wrapper = mount(Input, { props: { size: 'large' } });

    expect(wrapper.classes()).toEqual(['animal-input', 'animal-input--large']);
  });

  it('shadow 用 data-shadow，默认没有', () => {
    expect(mount(Input).attributes('data-shadow')).toBeUndefined();
    expect(mount(Input, { props: { shadow: true } }).attributes('data-shadow')).toBe('');
  });

  it('status=error 时 data-status 与 aria-invalid', () => {
    const wrapper = mount(Input, { props: { status: 'error' } });

    expect(wrapper.attributes('data-status')).toBe('error');
    expect(wrapper.find('[data-part="input"]').attributes('aria-invalid')).toBe('true');
  });

  it('v-model 受控：输入即写回', async () => {
    const wrapper = mount(Input, { props: { modelValue: 'x' } });
    const input = wrapper.find('[data-part="input"]');

    await input.setValue('xy');
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['xy']);
  });

  it('非受控：defaultValue 作为初值', () => {
    const wrapper = mount(Input, { props: { defaultValue: 'ab' } });

    expect((wrapper.find('[data-part="input"]').element as HTMLInputElement).value).toBe('ab');
  });

  it('allowClear 在非空时渲染清除按钮，文案默认「清除」', () => {
    const wrapper = mount(Input, { props: { allowClear: true, defaultValue: 'abc' } });
    const clear = wrapper.find('[data-part="clear"]');

    expect(clear.attributes('aria-label')).toBe('清除');
  });

  it('清除后值为空并触发 clear 事件', async () => {
    const onClear = vi.fn();
    const wrapper = mount(Input, {
      props: { allowClear: true, defaultValue: 'abc' },
      attrs: { onClear },
    });

    await wrapper.find('[data-part="clear"]').trigger('click');
    expect(wrapper.emitted('clear')).toHaveLength(1);
    expect((wrapper.find('[data-part="input"]').element as HTMLInputElement).value).toBe('');
  });

  it('messages 可覆盖清除按钮文案', () => {
    const wrapper = mount(Input, {
      props: { allowClear: true, defaultValue: 'abc', messages: { clearAria: 'Clear' } },
    });

    expect(wrapper.find('[data-part="clear"]').attributes('aria-label')).toBe('Clear');
  });

  it('disabled 时不渲染清除按钮', () => {
    const wrapper = mount(Input, { props: { allowClear: true, defaultValue: 'abc', disabled: true } });

    expect(wrapper.attributes('data-disabled')).toBe('');
    expect(wrapper.find('[data-part="clear"]').exists()).toBe(false);
  });
});

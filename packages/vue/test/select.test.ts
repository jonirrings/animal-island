import { enableAutoUnmount, mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import { nextTick } from 'vue';

import { Select } from '../src/select/index.js';

enableAutoUnmount(afterEach);

const options = [
  { key: 'apple', label: '苹果' },
  { key: 'banana', label: 'Banana' },
  { key: 'cherry', label: '樱桃' },
];

const part = (name: string): HTMLElement | null =>
  document.querySelector<HTMLElement>(`[data-part="${name}"]`);

const optionEls = () =>
  Array.from(document.querySelectorAll<HTMLElement>('[data-part="option"]'));

const mountSelect = (props: Record<string, unknown> = {}) =>
  mount(Select, { attachTo: document.body, props: { options, ...props } });

describe('Select', () => {
  it('默认渲染 combobox 触发区与 placeholder', () => {
    mountSelect();

    const trigger = part('trigger')!;
    expect(trigger.getAttribute('role')).toBe('combobox');
    expect(trigger.getAttribute('tabindex')).toBe('0');
    expect(trigger.getAttribute('aria-haspopup')).toBe('listbox');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(part('value')!.textContent).toBe('请选择');
    expect(part('value')!.hasAttribute('data-placeholder')).toBe(true);
    expect(part('dropdown')).toBeNull();
  });

  it('点击展开下拉，选项带 role 与 aria-selected', async () => {
    mountSelect({ defaultValue: 'banana' });
    part('trigger')!.click();
    await nextTick();

    expect(part('root')!.getAttribute('data-state')).toBe('open');
    expect(part('trigger')!.getAttribute('aria-expanded')).toBe('true');

    const dropdown = part('dropdown')!;
    expect(dropdown.getAttribute('role')).toBe('listbox');
    expect(part('trigger')!.getAttribute('aria-controls')).toBe(dropdown.id);
    expect(optionEls()).toHaveLength(3);
    expect(optionEls()[1].getAttribute('aria-selected')).toBe('true');
    expect(optionEls()[1].hasAttribute('data-selected')).toBe(true);
    expect(optionEls()[0].getAttribute('aria-selected')).toBe('false');
  });

  it('点击选项后回填、关闭、发出事件并归还焦点', async () => {
    const wrapper = mountSelect();
    part('trigger')!.click();
    await nextTick();

    optionEls()[2].click();
    await nextTick();

    expect(wrapper.emitted('change')).toEqual([['cherry']]);
    expect(wrapper.emitted('update:value')).toEqual([['cherry']]);
    expect(part('value')!.textContent).toBe('樱桃');
    expect(part('dropdown')).toBeNull();
    expect(document.activeElement).toBe(part('trigger'));
  });

  it('受控时只发事件，不自行改值', async () => {
    const wrapper = mountSelect({ value: 'apple' });

    expect(part('value')!.textContent).toBe('苹果');
    part('trigger')!.click();
    await nextTick();
    optionEls()[1].click();
    await nextTick();

    expect(wrapper.emitted('change')).toEqual([['banana']]);
    expect(part('value')!.textContent).toBe('苹果');
  });

  it('键盘：ArrowDown 打开并高亮第一项，Enter 选中', async () => {
    const wrapper = mountSelect();
    const trigger = part('trigger')!;

    trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    await nextTick();
    expect(part('dropdown')).not.toBeNull();
    expect(optionEls()[0].hasAttribute('data-active')).toBe(true);

    trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    await nextTick();
    expect(optionEls()[1].hasAttribute('data-active')).toBe(true);

    trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    await nextTick();
    expect(wrapper.emitted('change')).toEqual([['banana']]);
  });

  it('键盘：ArrowUp / Home / End 移动高亮并首尾循环', async () => {
    mountSelect();
    const trigger = part('trigger')!;

    trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    await nextTick();
    expect(optionEls()[0].hasAttribute('data-active')).toBe(true);

    trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }));
    await nextTick();
    expect(optionEls()[2].hasAttribute('data-active')).toBe(true);

    trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
    await nextTick();
    expect(optionEls()[0].hasAttribute('data-active')).toBe(true);

    trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
    await nextTick();
    expect(optionEls()[2].hasAttribute('data-active')).toBe(true);
  });

  it('Esc 关闭并归还焦点', async () => {
    mountSelect();
    const trigger = part('trigger')!;

    trigger.click();
    await nextTick();
    trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await nextTick();

    expect(part('dropdown')).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it('showSearch：输入过滤选项并发出 search', async () => {
    const wrapper = mountSelect({ showSearch: true });
    const input = part('search') as HTMLInputElement;

    expect(input.getAttribute('role')).toBe('combobox');
    expect(input.getAttribute('aria-autocomplete')).toBe('list');

    input.value = 'ban';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await nextTick();

    expect(wrapper.emitted('search')).toEqual([['ban']]);
    expect(part('dropdown')).not.toBeNull();
    expect(optionEls()).toHaveLength(1);
    expect(optionEls()[0].textContent).toContain('Banana');
  });

  it('搜索无结果时渲染禁用的 notFound 选项', async () => {
    mountSelect({ showSearch: true });
    const input = part('search') as HTMLInputElement;

    input.value = 'zzz';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await nextTick();

    expect(optionEls()).toHaveLength(0);
    const notFound = part('notFound')!;
    expect(notFound.textContent).toBe('暂无数据');
    expect(notFound.getAttribute('role')).toBe('option');
    expect(notFound.getAttribute('aria-disabled')).toBe('true');
  });

  it('filterOption=false 时搜索不过滤', async () => {
    mountSelect({ showSearch: true, filterOption: false });
    const input = part('search') as HTMLInputElement;

    input.value = 'zzz';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await nextTick();

    expect(optionEls()).toHaveLength(3);
  });

  it('allowClear：悬停时出现清除按钮，点击清空并发出事件', async () => {
    const wrapper = mountSelect({ defaultValue: 'apple', allowClear: true });

    expect(part('clear')).toBeNull();
    part('root')!.dispatchEvent(new MouseEvent('mouseenter'));
    await nextTick();

    const clear = part('clear')!;
    expect(clear.getAttribute('aria-label')).toBe('清除');

    clear.click();
    await nextTick();

    expect(wrapper.emitted('change')).toEqual([['']]);
    expect(wrapper.emitted('clear')).toHaveLength(1);
    expect(part('value')!.textContent).toBe('请选择');
  });

  it('disabled：不展开、不进入 tab 序列', async () => {
    mountSelect({ disabled: true });

    const trigger = part('trigger')!;
    expect(trigger.hasAttribute('tabindex')).toBe(false);
    expect(trigger.getAttribute('aria-disabled')).toBe('true');
    expect(part('root')!.hasAttribute('data-disabled')).toBe(true);

    trigger.click();
    await nextTick();
    expect(part('dropdown')).toBeNull();
  });

  it('messages 覆盖 placeholder', async () => {
    mountSelect({ showSearch: true, messages: { placeholder: '挑一个' } });
    await nextTick();

    expect(part('search')!.getAttribute('placeholder')).toBe('挑一个');
  });

  it('messages 覆盖 clearAria', async () => {
    mountSelect({ allowClear: true, defaultValue: 'apple', messages: { clearAria: '清空选择' } });

    part('root')!.dispatchEvent(new MouseEvent('mouseenter'));
    await nextTick();
    expect(part('clear')!.getAttribute('aria-label')).toBe('清空选择');
  });

  it('ariaLabel / ariaLabelledby 透传到触发区', () => {
    mountSelect({ ariaLabel: '岛屿', ariaLabelledby: 'label-id' });

    const trigger = part('trigger')!;
    expect(trigger.getAttribute('aria-label')).toBe('岛屿');
    expect(trigger.getAttribute('aria-labelledby')).toBe('label-id');
  });

  it('variant=game 输出修饰符与方向 data 属性', async () => {
    mountSelect({ variant: 'game' });
    expect(part('root')!.className).toBe('animal-select animal-select--game');

    part('trigger')!.click();
    await nextTick();
    const dropdown = part('dropdown')!;
    expect(dropdown.getAttribute('data-side')).toBe('below');
    expect(dropdown.getAttribute('data-align')).toBe('right');
  });

  it('点击外部关闭', async () => {
    const outside = document.createElement('button');
    document.body.appendChild(outside);
    mountSelect();

    part('trigger')!.click();
    await nextTick();
    expect(part('dropdown')).not.toBeNull();

    outside.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    await nextTick();
    expect(part('dropdown')).toBeNull();

    outside.remove();
  });
});

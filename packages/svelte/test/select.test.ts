import { fireEvent, render } from '@testing-library/svelte';
import { tick } from 'svelte';
import { describe, expect, it } from 'vite-plus/test';

import { Select } from '../src/select/index.js';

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
  render(Select, { props: { options, ...props } });

describe('Select', () => {
  it('默认渲染 combobox 触发区与 placeholder', async () => {
    mountSelect();
    await tick();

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
    await tick();

    await fireEvent.click(part('trigger')!);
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

  it('点击选项后回填、关闭并把焦点交回触发区', async () => {
    const changes: string[] = [];
    mountSelect({ onChange: (key: string) => changes.push(key) });
    await tick();

    await fireEvent.click(part('trigger')!);
    await fireEvent.click(optionEls()[2]);

    expect(changes).toEqual(['cherry']);
    expect(part('value')!.textContent).toBe('樱桃');
    expect(part('dropdown')).toBeNull();
    expect(document.activeElement).toBe(part('trigger'));
  });

  it('受控时只回调，不自行改值', async () => {
    const changes: string[] = [];
    mountSelect({ value: 'apple', onChange: (key: string) => changes.push(key) });
    await tick();

    expect(part('value')!.textContent).toBe('苹果');
    await fireEvent.click(part('trigger')!);
    await fireEvent.click(optionEls()[1]);

    expect(changes).toEqual(['banana']);
    expect(part('value')!.textContent).toBe('苹果');
  });

  it('键盘：ArrowDown 打开并高亮第一项，Enter 选中', async () => {
    const changes: string[] = [];
    mountSelect({ onChange: (key: string) => changes.push(key) });
    await tick();

    const trigger = part('trigger')!;
    await fireEvent.keyDown(trigger, { key: 'ArrowDown' });
    expect(part('dropdown')).not.toBeNull();
    expect(optionEls()[0].hasAttribute('data-active')).toBe(true);

    await fireEvent.keyDown(trigger, { key: 'ArrowDown' });
    expect(optionEls()[1].hasAttribute('data-active')).toBe(true);

    await fireEvent.keyDown(trigger, { key: 'Enter' });
    expect(changes).toEqual(['banana']);
  });

  it('键盘：ArrowUp / Home / End 移动高亮并首尾循环', async () => {
    mountSelect();
    await tick();
    const trigger = part('trigger')!;

    await fireEvent.keyDown(trigger, { key: 'ArrowDown' });
    expect(optionEls()[0].hasAttribute('data-active')).toBe(true);

    await fireEvent.keyDown(trigger, { key: 'ArrowUp' });
    expect(optionEls()[2].hasAttribute('data-active')).toBe(true);

    await fireEvent.keyDown(trigger, { key: 'Home' });
    expect(optionEls()[0].hasAttribute('data-active')).toBe(true);

    await fireEvent.keyDown(trigger, { key: 'End' });
    expect(optionEls()[2].hasAttribute('data-active')).toBe(true);
  });

  it('Esc 关闭并归还焦点', async () => {
    mountSelect();
    await tick();
    const trigger = part('trigger')!;

    await fireEvent.click(trigger);
    await fireEvent.keyDown(trigger, { key: 'Escape' });

    expect(part('dropdown')).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it('showSearch：输入过滤选项并回调 onSearch', async () => {
    const searches: string[] = [];
    mountSelect({ showSearch: true, onSearch: (value: string) => searches.push(value) });
    await tick();

    const input = part('search') as HTMLInputElement;
    expect(input.getAttribute('role')).toBe('combobox');
    expect(input.getAttribute('aria-autocomplete')).toBe('list');

    await fireEvent.input(input, { target: { value: 'ban' } });

    expect(searches).toEqual(['ban']);
    expect(part('dropdown')).not.toBeNull();
    expect(optionEls()).toHaveLength(1);
    expect(optionEls()[0].textContent).toContain('Banana');
  });

  it('搜索无结果时渲染禁用的 notFound 选项', async () => {
    mountSelect({ showSearch: true });
    await tick();
    const input = part('search') as HTMLInputElement;

    await fireEvent.input(input, { target: { value: 'zzz' } });

    expect(optionEls()).toHaveLength(0);
    const notFound = part('notFound')!;
    expect(notFound.textContent).toBe('暂无数据');
    expect(notFound.getAttribute('role')).toBe('option');
    expect(notFound.getAttribute('aria-disabled')).toBe('true');
  });

  it('filterOption=false 时搜索不过滤', async () => {
    mountSelect({ showSearch: true, filterOption: false });
    await tick();
    const input = part('search') as HTMLInputElement;

    await fireEvent.input(input, { target: { value: 'zzz' } });
    expect(optionEls()).toHaveLength(3);
  });

  it('allowClear：悬停时出现清除按钮，点击清空并回调', async () => {
    const changes: string[] = [];
    let cleared = 0;
    mountSelect({
      defaultValue: 'apple',
      allowClear: true,
      onChange: (key: string) => changes.push(key),
      onClear: () => (cleared += 1),
    });
    await tick();

    expect(part('clear')).toBeNull();
    await fireEvent.mouseEnter(part('root')!);

    const clear = part('clear')!;
    expect(clear.getAttribute('aria-label')).toBe('清除');

    await fireEvent.click(clear);
    expect(changes).toEqual(['']);
    expect(cleared).toBe(1);
    expect(part('value')!.textContent).toBe('请选择');
  });

  it('disabled：不展开、不进入 tab 序列', async () => {
    mountSelect({ disabled: true });
    await tick();

    const trigger = part('trigger')!;
    expect(trigger.hasAttribute('tabindex')).toBe(false);
    expect(trigger.getAttribute('aria-disabled')).toBe('true');
    expect(part('root')!.hasAttribute('data-disabled')).toBe(true);

    await fireEvent.click(trigger);
    expect(part('dropdown')).toBeNull();
  });

  it('messages 覆盖 placeholder', async () => {
    mountSelect({ showSearch: true, messages: { placeholder: '挑一个' } });
    await tick();

    expect(part('search')!.getAttribute('placeholder')).toBe('挑一个');
  });

  it('messages 覆盖 clearAria', async () => {
    mountSelect({ allowClear: true, defaultValue: 'apple', messages: { clearAria: '清空选择' } });
    await tick();

    await fireEvent.mouseEnter(part('root')!);
    expect(part('clear')!.getAttribute('aria-label')).toBe('清空选择');
  });

  it('ariaLabel / ariaLabelledby 透传到触发区', async () => {
    mountSelect({ ariaLabel: '岛屿', ariaLabelledby: 'label-id' });
    await tick();

    const trigger = part('trigger')!;
    expect(trigger.getAttribute('aria-label')).toBe('岛屿');
    expect(trigger.getAttribute('aria-labelledby')).toBe('label-id');
  });

  it('variant=game 输出修饰符与方向 data 属性', async () => {
    mountSelect({ variant: 'game' });
    await tick();
    expect(part('root')!.className).toBe('animal-select animal-select--game');

    await fireEvent.click(part('trigger')!);
    const dropdown = part('dropdown')!;
    expect(dropdown.getAttribute('data-side')).toBe('below');
    expect(dropdown.getAttribute('data-align')).toBe('right');
  });

  it('点击外部关闭', async () => {
    const outside = document.createElement('button');
    document.body.appendChild(outside);
    mountSelect();
    await tick();

    await fireEvent.click(part('trigger')!);
    expect(part('dropdown')).not.toBeNull();

    outside.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    await tick();
    expect(part('dropdown')).toBeNull();

    outside.remove();
  });
});

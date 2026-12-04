import { afterEach, describe, expect, it, vi } from 'vite-plus/test';

import { Select } from '../src/select/index.js';
import { flush, mount } from './helpers.js';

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
  mount(() => <Select options={options} {...props} />);

const keydown = (target: Element, key: string) => {
  target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
  flush();
};

describe('Select', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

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

  it('点击展开下拉，选项带 role 与 aria-selected', () => {
    mountSelect({ defaultValue: 'banana' });
    part('trigger')!.click();
    flush();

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

  it('点击选项后回填、关闭并把焦点交回触发区', () => {
    let changes: string[] = [];
    mountSelect({ onChange: (key: string) => (changes = [...changes, key]) });

    part('trigger')!.click();
    flush();
    optionEls()[2].click();
    flush();

    expect(changes).toEqual(['cherry']);
    expect(part('value')!.textContent).toBe('樱桃');
    expect(part('dropdown')).toBeNull();
    expect(document.activeElement).toBe(part('trigger'));
  });

  it('受控时只回调，不自行改值', () => {
    let changes: string[] = [];
    mountSelect({ value: 'apple', onChange: (key: string) => (changes = [...changes, key]) });

    expect(part('value')!.textContent).toBe('苹果');
    part('trigger')!.click();
    flush();
    optionEls()[1].click();
    flush();

    expect(changes).toEqual(['banana']);
    expect(part('value')!.textContent).toBe('苹果');
  });

  it('键盘：ArrowDown 打开并高亮第一项，Enter 选中', () => {
    let changes: string[] = [];
    mountSelect({ onChange: (key: string) => (changes = [...changes, key]) });
    const trigger = part('trigger')!;

    keydown(trigger, 'ArrowDown');
    expect(part('dropdown')).not.toBeNull();
    expect(optionEls()[0].hasAttribute('data-active')).toBe(true);

    keydown(trigger, 'ArrowDown');
    expect(optionEls()[1].hasAttribute('data-active')).toBe(true);

    keydown(trigger, 'Enter');
    expect(changes).toEqual(['banana']);
  });

  it('键盘：ArrowUp / Home / End 移动高亮并首尾循环', () => {
    mountSelect();
    const trigger = part('trigger')!;

    keydown(trigger, 'ArrowDown');
    expect(optionEls()[0].hasAttribute('data-active')).toBe(true);

    keydown(trigger, 'ArrowUp');
    expect(optionEls()[2].hasAttribute('data-active')).toBe(true);

    keydown(trigger, 'Home');
    expect(optionEls()[0].hasAttribute('data-active')).toBe(true);

    keydown(trigger, 'End');
    expect(optionEls()[2].hasAttribute('data-active')).toBe(true);
  });

  it('Esc 关闭并归还焦点', () => {
    mountSelect();
    const trigger = part('trigger')!;

    trigger.click();
    flush();
    keydown(trigger, 'Escape');

    expect(part('dropdown')).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it('showSearch：输入过滤选项并回调 onSearch', () => {
    let searches: string[] = [];
    mountSelect({ showSearch: true, onSearch: (value: string) => (searches = [...searches, value]) });

    const input = part('search') as HTMLInputElement;
    expect(input.getAttribute('role')).toBe('combobox');
    expect(input.getAttribute('aria-autocomplete')).toBe('list');

    input.value = 'ban';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    flush();

    expect(searches).toEqual(['ban']);
    expect(part('dropdown')).not.toBeNull();
    expect(optionEls()).toHaveLength(1);
    expect(optionEls()[0].textContent).toContain('Banana');
  });

  it('搜索无结果时渲染禁用的 notFound 选项', () => {
    mountSelect({ showSearch: true });
    const input = part('search') as HTMLInputElement;

    input.value = 'zzz';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    flush();

    expect(optionEls()).toHaveLength(0);
    const notFound = part('notFound')!;
    expect(notFound.textContent).toBe('暂无数据');
    expect(notFound.getAttribute('role')).toBe('option');
    expect(notFound.getAttribute('aria-disabled')).toBe('true');
  });

  it('filterOption=false 时搜索不过滤', () => {
    mountSelect({ showSearch: true, filterOption: false });
    const input = part('search') as HTMLInputElement;

    input.value = 'zzz';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    flush();

    expect(optionEls()).toHaveLength(3);
  });

  it('allowClear：悬停时出现清除按钮，点击清空并回调', () => {
    let changes: string[] = [];
    let cleared = 0;
    mountSelect({
      defaultValue: 'apple',
      allowClear: true,
      onChange: (key: string) => (changes = [...changes, key]),
      onClear: () => (cleared += 1),
    });

    expect(part('clear')).toBeNull();
    part('root')!.dispatchEvent(new MouseEvent('mouseenter'));
    flush();

    const clear = part('clear')!;
    expect(clear.getAttribute('aria-label')).toBe('清除');

    clear.click();
    flush();

    expect(changes).toEqual(['']);
    expect(cleared).toBe(1);
    expect(part('value')!.textContent).toBe('请选择');
  });

  it('disabled：不展开、不进入 tab 序列', () => {
    mountSelect({ disabled: true });

    const trigger = part('trigger')!;
    expect(trigger.hasAttribute('tabindex')).toBe(false);
    expect(trigger.getAttribute('aria-disabled')).toBe('true');
    expect(part('root')!.hasAttribute('data-disabled')).toBe(true);

    trigger.click();
    flush();
    expect(part('dropdown')).toBeNull();
  });

  it('messages 覆盖 placeholder 与 clearAria', () => {
    mountSelect({
      showSearch: true,
      messages: { placeholder: '挑一个', clearAria: '清空选择' },
    });
    flush();

    expect(part('search')!.getAttribute('placeholder')).toBe('挑一个');
  });

  it('messages 覆盖 clearAria', () => {
    mountSelect({ allowClear: true, defaultValue: 'apple', messages: { clearAria: '清空选择' } });

    part('root')!.dispatchEvent(new MouseEvent('mouseenter'));
    flush();
    expect(part('clear')!.getAttribute('aria-label')).toBe('清空选择');
  });

  it('ariaLabel / ariaLabelledby 透传到触发区', () => {
    mountSelect({ ariaLabel: '岛屿', ariaLabelledby: 'label-id' });

    const trigger = part('trigger')!;
    expect(trigger.getAttribute('aria-label')).toBe('岛屿');
    expect(trigger.getAttribute('aria-labelledby')).toBe('label-id');
  });

  it('variant=game 输出修饰符与方向 data 属性', () => {
    mountSelect({ variant: 'game' });
    expect(part('root')!.className).toBe('animal-select animal-select--game');

    part('trigger')!.click();
    flush();
    const dropdown = part('dropdown')!;
    expect(dropdown.getAttribute('data-side')).toBe('below');
    expect(dropdown.getAttribute('data-align')).toBe('right');
  });

  it('点击外部关闭', () => {
    const outside = document.createElement('button');
    document.body.appendChild(outside);
    mountSelect();

    part('trigger')!.click();
    flush();
    expect(part('dropdown')).not.toBeNull();

    outside.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    flush();
    expect(part('dropdown')).toBeNull();

    outside.remove();
  });
});

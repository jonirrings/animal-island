import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vite-plus/test';

import { Select } from '../src/select/index.js';

const options = [
  { key: 'apple', label: '苹果' },
  { key: 'banana', label: 'Banana' },
  { key: 'cherry', label: '樱桃' },
];

const part = (name: string) =>
  document.querySelector<HTMLElement>(`[data-part="${name}"]`);

const optionEls = () =>
  Array.from(document.querySelectorAll<HTMLElement>('[data-part="option"]'));

describe('Select', () => {
  it('默认渲染 combobox 触发区与 placeholder', () => {
    render(<Select options={options} />);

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
    render(<Select options={options} defaultValue="banana" />);
    fireEvent.click(part('trigger')!);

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
    const onChange = vi.fn();
    render(<Select options={options} onChange={onChange} />);

    fireEvent.click(part('trigger')!);
    fireEvent.click(optionEls()[2]);

    expect(onChange).toHaveBeenCalledWith('cherry');
    expect(part('value')!.textContent).toBe('樱桃');
    expect(part('dropdown')).toBeNull();
    expect(document.activeElement).toBe(part('trigger'));
  });

  it('受控时只回调，不自行改值', () => {
    const onChange = vi.fn();
    render(<Select options={options} value="apple" onChange={onChange} />);

    expect(part('value')!.textContent).toBe('苹果');
    fireEvent.click(part('trigger')!);
    fireEvent.click(optionEls()[1]);

    expect(onChange).toHaveBeenCalledWith('banana');
    expect(part('value')!.textContent).toBe('苹果');
  });

  it('键盘：ArrowDown 打开并高亮第一项，Enter 选中', () => {
    const onChange = vi.fn();
    render(<Select options={options} onChange={onChange} />);

    const trigger = part('trigger')!;
    fireEvent.keyDown(trigger, { key: 'ArrowDown' });
    expect(part('dropdown')).not.toBeNull();
    expect(optionEls()[0].hasAttribute('data-active')).toBe(true);

    fireEvent.keyDown(trigger, { key: 'ArrowDown' });
    expect(optionEls()[1].hasAttribute('data-active')).toBe(true);

    fireEvent.keyDown(trigger, { key: 'Enter' });
    expect(onChange).toHaveBeenCalledWith('banana');
  });

  it('键盘：ArrowUp / Home / End 移动高亮并首尾循环', () => {
    render(<Select options={options} />);
    const trigger = part('trigger')!;

    fireEvent.keyDown(trigger, { key: 'ArrowDown' });
    expect(optionEls()[0].hasAttribute('data-active')).toBe(true);

    fireEvent.keyDown(trigger, { key: 'ArrowUp' });
    expect(optionEls()[2].hasAttribute('data-active')).toBe(true);

    fireEvent.keyDown(trigger, { key: 'Home' });
    expect(optionEls()[0].hasAttribute('data-active')).toBe(true);

    fireEvent.keyDown(trigger, { key: 'End' });
    expect(optionEls()[2].hasAttribute('data-active')).toBe(true);
  });

  it('Esc 关闭并归还焦点', () => {
    render(<Select options={options} />);
    const trigger = part('trigger')!;

    fireEvent.click(trigger);
    fireEvent.keyDown(trigger, { key: 'Escape' });

    expect(part('dropdown')).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it('showSearch：输入过滤选项并回调 onSearch', () => {
    const onSearch = vi.fn();
    render(<Select options={options} showSearch onSearch={onSearch} />);

    const input = part('search') as HTMLInputElement;
    expect(input.getAttribute('role')).toBe('combobox');
    expect(input.getAttribute('aria-autocomplete')).toBe('list');

    fireEvent.change(input, { target: { value: 'ban' } });
    expect(onSearch).toHaveBeenCalledWith('ban');
    expect(part('dropdown')).not.toBeNull();
    expect(optionEls()).toHaveLength(1);
    expect(optionEls()[0].textContent).toContain('Banana');
  });

  it('搜索无结果时渲染禁用的 notFound 选项', () => {
    render(<Select options={options} showSearch />);
    const input = part('search') as HTMLInputElement;

    fireEvent.change(input, { target: { value: 'zzz' } });
    expect(optionEls()).toHaveLength(0);
    const notFound = part('notFound')!;
    expect(notFound.textContent).toBe('暂无数据');
    expect(notFound.getAttribute('role')).toBe('option');
    expect(notFound.getAttribute('aria-disabled')).toBe('true');
  });

  it('filterOption=false 时搜索不过滤', () => {
    render(<Select options={options} showSearch filterOption={false} />);
    const input = part('search') as HTMLInputElement;

    fireEvent.change(input, { target: { value: 'zzz' } });
    expect(optionEls()).toHaveLength(3);
  });

  it('optionFilterProp=key 时按 key 匹配', () => {
    render(<Select options={options} showSearch optionFilterProp="key" />);
    const input = part('search') as HTMLInputElement;

    fireEvent.change(input, { target: { value: 'cher' } });
    expect(optionEls()).toHaveLength(1);
    expect(optionEls()[0].textContent).toContain('樱桃');
  });

  it('allowClear：悬停时出现清除按钮，点击清空并回调', () => {
    const onChange = vi.fn();
    const onClear = vi.fn();
    render(
      <Select options={options} defaultValue="apple" allowClear onChange={onChange} onClear={onClear} />,
    );

    expect(part('clear')).toBeNull();
    fireEvent.mouseEnter(part('root')!);

    const clear = part('clear')!;
    expect(clear.getAttribute('aria-label')).toBe('清除');

    fireEvent.click(clear);
    expect(onChange).toHaveBeenCalledWith('');
    expect(onClear).toHaveBeenCalledTimes(1);
    expect(part('value')!.textContent).toBe('请选择');
  });

  it('disabled：不展开、不进入 tab 序列', () => {
    render(<Select options={options} disabled />);

    const trigger = part('trigger')!;
    expect(trigger.hasAttribute('tabindex')).toBe(false);
    expect(trigger.getAttribute('aria-disabled')).toBe('true');
    expect(part('root')!.hasAttribute('data-disabled')).toBe(true);

    fireEvent.click(trigger);
    expect(part('dropdown')).toBeNull();
  });

  it('messages 覆盖 placeholder', () => {
    render(
      <Select options={options} showSearch messages={{ placeholder: '挑一个' }} />,
    );

    expect(part('search')!.getAttribute('placeholder')).toBe('挑一个');
  });

  it('messages 覆盖 notFound 与 clearAria', () => {
    render(
      <Select
        options={options}
        allowClear
        defaultValue="apple"
        showSearch
        messages={{ notFound: '没有匹配', clearAria: '清空选择' }}
      />,
    );

    fireEvent.mouseEnter(part('root')!);
    expect(part('clear')!.getAttribute('aria-label')).toBe('清空选择');

    const input = part('search') as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'zzz' } });
    expect(part('notFound')!.textContent).toBe('没有匹配');
  });

  it('ariaLabel / ariaLabelledby 透传到触发区与 listbox', () => {
    render(<Select options={options} ariaLabel="岛屿" ariaLabelledby="label-id" />);

    const trigger = part('trigger')!;
    expect(trigger.getAttribute('aria-label')).toBe('岛屿');
    expect(trigger.getAttribute('aria-labelledby')).toBe('label-id');
  });

  it('variant=game 输出修饰符与方向 data 属性', () => {
    render(<Select options={options} variant="game" />);
    expect(part('root')!.className).toBe('animal-select animal-select--game');

    fireEvent.click(part('trigger')!);
    const dropdown = part('dropdown')!;
    expect(dropdown.getAttribute('data-side')).toBe('below');
    expect(dropdown.getAttribute('data-align')).toBe('right');
  });

  it('点击外部关闭', () => {
    render(
      <div>
        <Select options={options} />
        <button type="button">外面</button>
      </div>,
    );
    fireEvent.click(part('trigger')!);
    expect(part('dropdown')).not.toBeNull();

    fireEvent.mouseDown(screen.getByText('外面'));
    expect(part('dropdown')).toBeNull();
  });
});

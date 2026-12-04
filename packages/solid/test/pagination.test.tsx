import { createSignal } from 'solid-js';
import { describe, expect, it } from 'vite-plus/test';

import { Pagination } from '../src/pagination/index.js';
import { click, flush, mount, queryPart } from './helpers.js';

const pageButton = (container: HTMLElement, name: string) => {
  const found = [...container.querySelectorAll<HTMLButtonElement>('button')].find(
    (button) => button.textContent === name,
  );
  if (!found) throw new Error(`找不到页码按钮 ${name}`);
  return found;
};

describe('Pagination', () => {
  it('root 是 nav，类名与无障碍名符合契约', () => {
    const { container } = mount(() => <Pagination total={50} pageSize={10} />);
    const root = queryPart<HTMLElement>(container, 'root')!;

    expect(root.tagName).toBe('NAV');
    expect(root.getAttribute('aria-label')).toBe('分页');
    expect(root.className).toBe('animal-pagination animal-pagination--orange');
  });

  it('variant 换成修饰符类名', () => {
    const { container } = mount(() => (
      <Pagination total={50} pageSize={10} variant="teal" />
    ));
    expect(queryPart(container, 'root')!.classList.contains('animal-pagination--teal')).toBe(true);
  });

  it('渲染页码序列与导航按钮', () => {
    const { container } = mount(() => <Pagination total={50} pageSize={10} />);

    for (const page of [1, 2, 3, 4, 5]) {
      expect(pageButton(container, String(page))).toBeTruthy();
    }
    expect(queryPart(container, 'prev')!.getAttribute('aria-label')).toBe('上一页');
    expect(queryPart(container, 'next')!.getAttribute('aria-label')).toBe('下一页');
  });

  it('当前页带 data-active 与 aria-current', () => {
    const { container } = mount(() => (
      <Pagination total={50} pageSize={10} defaultCurrent={2} />
    ));
    const active = pageButton(container, '2');

    expect(active.hasAttribute('data-active')).toBe(true);
    expect(active.getAttribute('aria-current')).toBe('page');
    expect(pageButton(container, '1').hasAttribute('data-active')).toBe(false);
  });

  it('页数超过 7 页时两端显示省略号，且对读屏隐藏', () => {
    const { container } = mount(() => (
      <Pagination total={100} pageSize={10} defaultCurrent={5} />
    ));
    const ellipsis = container.querySelectorAll('[data-part="ellipsis"]');

    expect(ellipsis).toHaveLength(2);
    for (const item of ellipsis) {
      expect(item.textContent).toBe('···');
      expect(item.getAttribute('aria-hidden')).toBe('true');
      expect(item.className).toBe('animal-pagination__ellipsis');
    }
    expect(pageButton(container, '1')).toBeTruthy();
    expect(pageButton(container, '10')).toBeTruthy();
  });

  it('点击页码触发 onChange 并更新高亮', () => {
    const calls: Array<[number, number]> = [];
    const { container } = mount(() => (
      <Pagination total={50} pageSize={10} onChange={(page, size) => calls.push([page, size])} />
    ));

    click(pageButton(container, '3'));
    expect(calls).toEqual([[3, 10]]);
    expect(pageButton(container, '3').hasAttribute('data-active')).toBe(true);
  });

  it('受控模式：外部不更新 current 时高亮不动', () => {
    const [current, setCurrent] = createSignal(1);
    const { container } = mount(() => (
      <Pagination total={50} pageSize={10} current={current()} />
    ));

    click(pageButton(container, '2'));
    expect(pageButton(container, '1').getAttribute('aria-current')).toBe('page');

    setCurrent(2);
    flush();
    expect(pageButton(container, '2').getAttribute('aria-current')).toBe('page');
  });

  it('首页禁用上一页，末页禁用下一页', () => {
    const { container } = mount(() => <Pagination total={50} pageSize={10} />);
    expect((queryPart(container, 'prev') as HTMLButtonElement).disabled).toBe(true);
    expect((queryPart(container, 'next') as HTMLButtonElement).disabled).toBe(false);

    const last = mount(() => <Pagination total={50} pageSize={10} defaultCurrent={5} />);
    expect((queryPart(last.container, 'prev') as HTMLButtonElement).disabled).toBe(false);
    expect((queryPart(last.container, 'next') as HTMLButtonElement).disabled).toBe(true);
  });

  it('showTotal 显示按模板展开的总条数', () => {
    const { container } = mount(() => (
      <Pagination total={123} pageSize={10} showTotal />
    ));
    const total = queryPart(container, 'total')!;

    expect(total.textContent).toBe('共 123 条');
    expect(total.className).toBe('animal-pagination__total');
  });

  it('messages 可整句替换文案', () => {
    const { container } = mount(() => (
      <Pagination total={12} showTotal messages={{ total: '{total} items' }} />
    ));
    expect(queryPart(container, 'total')!.textContent).toBe('12 items');
  });

  it('showSizeChanger 打开列表并切换每页条数', () => {
    const calls: Array<[number, number]> = [];
    const sizeCalls: Array<[number, number]> = [];
    const { container } = mount(() => (
      <Pagination
        total={100}
        pageSize={10}
        current={10}
        showSizeChanger
        pageSizeOptions={[10, 20, 50]}
        onChange={(page, size) => calls.push([page, size])}
        onShowSizeChange={(current, size) => sizeCalls.push([current, size])}
      />
    ));

    const trigger = queryPart<HTMLButtonElement>(container, 'sizeTrigger')!;
    expect(trigger.getAttribute('aria-label')).toBe('每页 10 条，10 条/页');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');

    click(trigger);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(queryPart(container, 'sizeChanger')!.hasAttribute('data-open')).toBe(true);
    expect(container.querySelector('[role="listbox"]')!.getAttribute('aria-label')).toBe(
      '选择每页条数',
    );

    const option = [...container.querySelectorAll<HTMLElement>('[role="option"]')].find(
      (item) => item.textContent === '20 条/页',
    )!;
    click(option);

    expect(sizeCalls).toEqual([[5, 20]]);
    expect(calls).toEqual([[5, 20]]);
    expect(container.querySelector('[role="listbox"]')).toBeNull();
  });

  it('Escape 关闭每页条数列表', () => {
    const { container } = mount(() => (
      <Pagination total={100} showSizeChanger />
    ));

    click(queryPart(container, 'sizeTrigger')!);
    expect(container.querySelector('[role="listbox"]')).not.toBeNull();

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    flush();
    expect(container.querySelector('[role="listbox"]')).toBeNull();
  });

  it('showQuickJumper 过滤非数字，回车跳页并清空', () => {
    const calls: Array<[number, number]> = [];
    const { container } = mount(() => (
      <Pagination
        total={100}
        pageSize={10}
        showQuickJumper
        onChange={(page, size) => calls.push([page, size])}
      />
    ));

    const input = queryPart<HTMLInputElement>(container, 'jumperInput')!;
    expect(input.getAttribute('aria-label')).toBe('跳转到指定页');

    input.value = '9a9';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    flush();
    expect(input.value).toBe('99');

    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    flush();
    expect(calls).toEqual([[10, 10]]);
    expect(input.value).toBe('');
  });

  it('disabled 禁用全部交互并在 root 上标记', () => {
    const { container } = mount(() => (
      <Pagination total={50} pageSize={10} defaultCurrent={2} disabled />
    ));

    expect(queryPart(container, 'root')!.hasAttribute('data-disabled')).toBe(true);
    expect((queryPart(container, 'prev') as HTMLButtonElement).disabled).toBe(true);
    expect((queryPart(container, 'next') as HTMLButtonElement).disabled).toBe(true);
    expect(pageButton(container, '3').disabled).toBe(true);
  });
});

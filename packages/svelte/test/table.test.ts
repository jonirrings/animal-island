import { fireEvent, render } from '@testing-library/svelte';
import { tick } from 'svelte';
import { describe, expect, it, vi } from 'vite-plus/test';

import { Table } from '../src/table/index.js';
import type { TableColumn } from '../src/table/index.js';

const columns: TableColumn[] = [
  { title: '姓名', dataIndex: 'name' },
  { title: '年龄', dataIndex: 'age', align: 'right' },
];

const dataSource: Record<string, unknown>[] = Array.from({ length: 25 }, (_, index) => ({
  id: index + 1,
  name: `岛民 ${index + 1}`,
  age: 20 + index,
}));

const part = (container: HTMLElement, name: string) =>
  container.querySelector<HTMLElement>(`[data-part="${name}"]`);

const pageButton = (container: HTMLElement, name: string) => {
  const found = [...container.querySelectorAll<HTMLButtonElement>('button')].find(
    (button) => button.textContent === name,
  );
  if (!found) throw new Error(`找不到页码按钮 ${name}`);
  return found;
};

describe('Table', () => {
  it('root 是 div，table 与表头结构符合契约', async () => {
    const { container } = render(Table, {
      props: { columns, dataSource, rowKey: 'id' },
    });
    await tick();
    const root = part(container, 'root')!;

    expect(root.tagName).toBe('DIV');
    expect(root.className).toBe('animal-table');
    expect(part(container, 'table')!.className).toBe('animal-table__table');
    expect(container.querySelectorAll('[data-part="headerCell"]')).toHaveLength(2);
    expect(container.querySelectorAll('[data-part="row"]')).toHaveLength(25);
    expect(container.querySelectorAll('[data-part="cell"]')).toHaveLength(50);
  });

  it('渲染标题与单元格，render 接管内容', async () => {
    const { container } = render(Table, {
      props: {
        columns: [
          { title: '姓名', dataIndex: 'name' },
          { title: '自我介绍', render: (_v, record) => `我是${record['name']}` },
        ] as TableColumn[],
        dataSource: [dataSource[0]],
        rowKey: 'id',
      },
    });
    await tick();

    expect(part(container, 'headerCell')!.textContent).toBe('姓名');
    expect(container.querySelectorAll('[data-part="cell"]')[1].textContent).toBe('我是岛民 1');
  });

  it('斑马纹行带 data-striped，striped=false 时没有', async () => {
    const { container } = render(Table, {
      props: { columns, dataSource: dataSource.slice(0, 3), rowKey: 'id' },
    });
    await tick();
    const rows = container.querySelectorAll('[data-part="row"]');

    expect(rows[0].hasAttribute('data-striped')).toBe(false);
    expect(rows[1].hasAttribute('data-striped')).toBe(true);

    const plain = render(Table, {
      props: { columns, dataSource: dataSource.slice(0, 3), rowKey: 'id', striped: false },
    });
    await tick();
    for (const row of plain.container.querySelectorAll('[data-part="row"]')) {
      expect(row.hasAttribute('data-striped')).toBe(false);
    }
  });

  it('空数据渲染空状态，图标对读屏隐藏', async () => {
    const { container } = render(Table, { props: { columns } });
    await tick();

    expect(part(container, 'emptyCell')).not.toBeNull();
    expect(part(container, 'emptyContent')!.textContent?.trim()).toBe('暂无数据');
    expect(part(container, 'emptyIcon')!.getAttribute('aria-hidden')).toBe('true');
    expect(part(container, 'emptyCell')!.getAttribute('colspan')).toBe('2');
  });

  it('messages 可覆盖空状态文案', async () => {
    const { container } = render(Table, {
      props: { columns, messages: { emptyText: 'Nothing here' } },
    });
    await tick();
    expect(part(container, 'emptyContent')!.textContent?.trim()).toBe('Nothing here');
  });

  it('showHeader=false 不渲染表头', async () => {
    const { container } = render(Table, {
      props: { columns, dataSource: dataSource.slice(0, 1), rowKey: 'id', showHeader: false },
    });
    await tick();
    expect(part(container, 'thead')).toBeNull();
  });

  it('客户端分页：首屏十行，翻页换一批', async () => {
    const { container } = render(Table, {
      props: { columns, dataSource, rowKey: 'id', pagination: { pageSize: 10 } },
    });
    await tick();

    expect(part(container, 'pagination')).not.toBeNull();
    expect(container.querySelectorAll('[data-part="row"]')).toHaveLength(10);
    expect(container.querySelectorAll('[data-part="cell"]')[0].textContent).toBe('岛民 1');

    await fireEvent.click(pageButton(part(container, 'pagination')!, '3'));

    const rows = container.querySelectorAll('[data-part="row"]');
    expect(rows).toHaveLength(5);
    expect(container.querySelectorAll('[data-part="cell"]')[0].textContent).toBe('岛民 21');
  });

  it('pagination=false 或省略时不分页', async () => {
    const { container } = render(Table, {
      props: { columns, dataSource, rowKey: 'id', pagination: false },
    });
    await tick();
    expect(part(container, 'pagination')).toBeNull();
    expect(container.querySelectorAll('[data-part="row"]')).toHaveLength(25);
  });

  it('分页 onChange 透传 (page, pageSize)', async () => {
    const onChange = vi.fn();
    const { container } = render(Table, {
      props: {
        columns,
        dataSource,
        rowKey: 'id',
        pagination: { pageSize: 10, onChange },
      },
    });
    await tick();

    await fireEvent.click(pageButton(part(container, 'pagination')!, '2'));
    expect(onChange).toHaveBeenCalledWith(2, 10);
  });

  it('loading 时 root 带 data-loading 并渲染遮罩', async () => {
    const { container } = render(Table, {
      props: { columns, dataSource, loading: true },
    });
    await tick();

    expect(part(container, 'root')!.hasAttribute('data-loading')).toBe(true);
    expect(part(container, 'loading')).not.toBeNull();
    expect(part(container, 'spinner')).not.toBeNull();
    expect(part(container, 'loading')!.querySelector('svg')!.getAttribute('aria-hidden')).toBe(
      'true',
    );
  });

  it('scroll 时 root 带 data-scrollable', async () => {
    const { container } = render(Table, {
      props: { columns, dataSource, scroll: { y: 200 } },
    });
    await tick();
    expect(part(container, 'root')!.hasAttribute('data-scrollable')).toBe(true);
  });

  it('rowClassName 与 onRow 生效', async () => {
    const onRow = vi.fn((record: Record<string, unknown>) => ({ 'data-id': String(record['id']) }));
    const { container } = render(Table, {
      props: {
        columns,
        dataSource: dataSource.slice(0, 2),
        rowKey: 'id',
        rowClassName: (record: Record<string, unknown>) => (record['id'] === 1 ? 'first' : 'rest'),
        onRow,
      },
    });
    await tick();
    const rows = container.querySelectorAll<HTMLElement>('[data-part="row"]');

    expect(rows[0].className).toBe('animal-table__row first');
    expect(rows[1].className).toBe('animal-table__row rest');
    expect(rows[0].getAttribute('data-id')).toBe('1');
    expect(onRow).toHaveBeenCalledTimes(2);
  });

  it('className 与 class 追加在 root 类名之后', async () => {
    const { container } = render(Table, {
      props: { columns, className: 'mine', class: 'klass' },
    });
    await tick();
    expect(part(container, 'root')!.className).toBe('animal-table mine klass');
  });
});

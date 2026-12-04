import { describe, expect, it, vi } from 'vite-plus/test';

import { Table, type TableColumn } from '../src/table/index.js';
import { click, mount, queryPart } from './helpers.js';

interface Row extends Record<string, unknown> {
  id: number;
  name: string;
  age: number;
}

const columns: TableColumn<Row>[] = [
  { title: '姓名', dataIndex: 'name' },
  { title: '年龄', dataIndex: 'age', align: 'right' },
];

const dataSource: Row[] = Array.from({ length: 25 }, (_, index) => ({
  id: index + 1,
  name: `岛民 ${index + 1}`,
  age: 20 + index,
}));

const part = (container: HTMLElement, name: string) => queryPart<HTMLElement>(container, name);

const pageButton = (container: HTMLElement, name: string) => {
  const found = [...container.querySelectorAll<HTMLButtonElement>('button')].find(
    (button) => button.textContent === name,
  );
  if (!found) throw new Error(`找不到页码按钮 ${name}`);
  return found;
};

describe('Table', () => {
  it('root 是 div，table 与表头结构符合契约', () => {
    const { container } = mount(() => (
      <Table columns={columns} dataSource={dataSource} rowKey="id" />
    ));
    const root = part(container, 'root')!;

    expect(root.tagName).toBe('DIV');
    expect(root.className).toBe('animal-table');
    expect(part(container, 'table')!.className).toBe('animal-table__table');
    expect(container.querySelectorAll('[data-part="headerCell"]')).toHaveLength(2);
    expect(container.querySelectorAll('[data-part="row"]')).toHaveLength(25);
    expect(container.querySelectorAll('[data-part="cell"]')).toHaveLength(50);
  });

  it('渲染标题与单元格，render 接管内容', () => {
    const { container } = mount(() => (
      <Table
        columns={[
          { title: '姓名', dataIndex: 'name' },
          {
            title: '自我介绍',
            render: (_value, record) => <strong>{`我是${record.name}`}</strong>,
          },
        ]}
        dataSource={[dataSource[0]]}
        rowKey="id"
      />
    ));

    expect(part(container, 'headerCell')!.textContent).toBe('姓名');
    expect(container.querySelectorAll('[data-part="cell"]')[1].textContent).toBe('我是岛民 1');
    expect(container.querySelector('strong')).not.toBeNull();
  });

  it('斑马纹行带 data-striped，striped=false 时没有', () => {
    const { container } = mount(() => (
      <Table columns={columns} dataSource={dataSource.slice(0, 3)} rowKey="id" />
    ));
    const rows = container.querySelectorAll('[data-part="row"]');

    expect(rows[0].hasAttribute('data-striped')).toBe(false);
    expect(rows[1].hasAttribute('data-striped')).toBe(true);

    const plain = mount(() => (
      <Table columns={columns} dataSource={dataSource.slice(0, 3)} rowKey="id" striped={false} />
    ));
    for (const row of plain.container.querySelectorAll('[data-part="row"]')) {
      expect(row.hasAttribute('data-striped')).toBe(false);
    }
  });

  it('空数据渲染空状态，图标对读屏隐藏', () => {
    const { container } = mount(() => <Table columns={columns} />);

    expect(part(container, 'emptyCell')).not.toBeNull();
    expect(part(container, 'emptyContent')!.textContent).toBe('暂无数据');
    expect(part(container, 'emptyIcon')!.getAttribute('aria-hidden')).toBe('true');
    expect(part(container, 'emptyCell')!.getAttribute('colspan')).toBe('2');
  });

  it('messages 可覆盖空状态文案', () => {
    const { container } = mount(() => (
      <Table columns={columns} messages={{ emptyText: 'Nothing here' }} />
    ));
    expect(part(container, 'emptyContent')!.textContent).toBe('Nothing here');
  });

  it('showHeader=false 不渲染表头', () => {
    const { container } = mount(() => (
      <Table
        columns={columns}
        dataSource={dataSource.slice(0, 1)}
        rowKey="id"
        showHeader={false}
      />
    ));
    expect(part(container, 'thead')).toBeNull();
  });

  it('客户端分页：首屏十行，翻页换一批', () => {
    const { container } = mount(() => (
      <Table columns={columns} dataSource={dataSource} rowKey="id" pagination={{ pageSize: 10 }} />
    ));

    expect(part(container, 'pagination')).not.toBeNull();
    expect(container.querySelectorAll('[data-part="row"]')).toHaveLength(10);
    expect(container.querySelectorAll('[data-part="cell"]')[0].textContent).toBe('岛民 1');

    click(pageButton(part(container, 'pagination')!, '3'));

    const rows = container.querySelectorAll('[data-part="row"]');
    expect(rows).toHaveLength(5);
    expect(container.querySelectorAll('[data-part="cell"]')[0].textContent).toBe('岛民 21');
  });

  it('pagination=false 或省略时不分页', () => {
    const { container } = mount(() => (
      <Table columns={columns} dataSource={dataSource} rowKey="id" pagination={false} />
    ));
    expect(part(container, 'pagination')).toBeNull();
    expect(container.querySelectorAll('[data-part="row"]')).toHaveLength(25);
  });

  it('分页 onChange 透传 (page, pageSize)', () => {
    const calls: Array<[number, number]> = [];
    const { container } = mount(() => (
      <Table
        columns={columns}
        dataSource={dataSource}
        rowKey="id"
        pagination={{ pageSize: 10, onChange: (page, size) => calls.push([page, size]) }}
      />
    ));

    click(pageButton(part(container, 'pagination')!, '2'));
    expect(calls).toEqual([[2, 10]]);
  });

  it('loading 时 root 带 data-loading 并渲染遮罩', () => {
    const { container } = mount(() => (
      <Table columns={columns} dataSource={dataSource} loading />
    ));

    expect(part(container, 'root')!.hasAttribute('data-loading')).toBe(true);
    expect(part(container, 'loading')).not.toBeNull();
    expect(part(container, 'spinner')).not.toBeNull();
    expect(part(container, 'loading')!.querySelector('svg')!.getAttribute('aria-hidden')).toBe(
      'true',
    );
  });

  it('scroll 时 root 带 data-scrollable', () => {
    const { container } = mount(() => (
      <Table columns={columns} dataSource={dataSource} scroll={{ y: 200 }} />
    ));
    expect(part(container, 'root')!.hasAttribute('data-scrollable')).toBe(true);
  });

  it('rowClassName 与 onRow 生效', () => {
    const onRow = vi.fn((record: Row) => ({ 'data-id': String(record.id) }));
    const { container } = mount(() => (
      <Table
        columns={columns}
        dataSource={dataSource.slice(0, 2)}
        rowKey="id"
        rowClassName={(record) => (record.id === 1 ? 'first' : 'rest')}
        onRow={onRow}
      />
    ));
    const rows = container.querySelectorAll<HTMLElement>('[data-part="row"]');

    expect(rows[0].className).toBe('animal-table__row first');
    expect(rows[1].className).toBe('animal-table__row rest');
    expect(rows[0].getAttribute('data-id')).toBe('1');
    expect(onRow).toHaveBeenCalledTimes(2);
  });

  it('class 追加在 root 类名之后', () => {
    const { container } = mount(() => <Table columns={columns} class="mine" />);
    expect(part(container, 'root')!.className).toBe('animal-table mine');
  });
});

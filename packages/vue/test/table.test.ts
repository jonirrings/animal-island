import { enableAutoUnmount, mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import { h } from 'vue';

import { Table } from '../src/table/index.js';
import type { TableColumn } from '../src/table/index.js';

enableAutoUnmount(afterEach);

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

const part = (wrapper: ReturnType<typeof mount>, name: string) =>
  wrapper.find(`[data-part="${name}"]`);

const pageButton = (wrapper: ReturnType<typeof mount>, name: string) =>
  wrapper
    .findAll('[data-part="pagination"] button')
    .find((button) => button.text() === name)!;

describe('Table', () => {
  it('root 是 div，table 与表头结构符合契约', () => {
    const wrapper = mount(Table, {
      props: { columns, dataSource, rowKey: 'id' },
    });
    const root = part(wrapper, 'root');

    expect(root.element.tagName).toBe('DIV');
    expect(root.classes()).toEqual(['animal-table']);
    expect(part(wrapper, 'table').classes()).toEqual(['animal-table__table']);
    expect(wrapper.findAll('[data-part="headerCell"]')).toHaveLength(2);
    expect(wrapper.findAll('[data-part="row"]')).toHaveLength(25);
    expect(wrapper.findAll('[data-part="cell"]')).toHaveLength(50);
  });

  it('渲染标题与单元格，render 接管内容', () => {
    const wrapper = mount(Table, {
      props: {
        columns: [
          { title: '姓名', dataIndex: 'name' },
          {
            title: '自我介绍',
            render: (_value: unknown, record: Row) => h('strong', `我是${record.name}`),
          },
        ] as TableColumn<Row>[],
        dataSource: [dataSource[0]],
        rowKey: 'id',
      },
    });

    expect(part(wrapper, 'headerCell').text()).toBe('姓名');
    expect(wrapper.findAll('[data-part="cell"]')[1].text()).toBe('我是岛民 1');
    expect(wrapper.find('strong').exists()).toBe(true);
  });

  it('斑马纹行带 data-striped，striped=false 时没有', () => {
    const wrapper = mount(Table, {
      props: { columns, dataSource: dataSource.slice(0, 3), rowKey: 'id' },
    });
    const rows = wrapper.findAll('[data-part="row"]');

    expect(rows[0].attributes('data-striped')).toBeUndefined();
    expect(rows[1].attributes('data-striped')).toBe('');

    const plain = mount(Table, {
      props: { columns, dataSource: dataSource.slice(0, 3), rowKey: 'id', striped: false },
    });
    for (const row of plain.findAll('[data-part="row"]')) {
      expect(row.attributes('data-striped')).toBeUndefined();
    }
  });

  it('空数据渲染空状态，图标对读屏隐藏', () => {
    const wrapper = mount(Table, { props: { columns } });

    expect(part(wrapper, 'emptyCell').exists()).toBe(true);
    expect(part(wrapper, 'emptyContent').text()).toBe('暂无数据');
    expect(part(wrapper, 'emptyIcon').attributes('aria-hidden')).toBe('true');
    expect(part(wrapper, 'emptyCell').attributes('colspan')).toBe('2');
  });

  it('messages 可覆盖空状态文案', () => {
    const wrapper = mount(Table, {
      props: { columns, messages: { emptyText: 'Nothing here' } },
    });
    expect(part(wrapper, 'emptyContent').text()).toBe('Nothing here');
  });

  it('showHeader=false 不渲染表头', () => {
    const wrapper = mount(Table, {
      props: { columns, dataSource: dataSource.slice(0, 1), rowKey: 'id', showHeader: false },
    });
    expect(part(wrapper, 'thead').exists()).toBe(false);
  });

  it('客户端分页：首屏十行，翻页换一批', async () => {
    const wrapper = mount(Table, {
      props: { columns, dataSource, rowKey: 'id', pagination: { pageSize: 10 } },
    });

    expect(part(wrapper, 'pagination').exists()).toBe(true);
    expect(wrapper.findAll('[data-part="row"]')).toHaveLength(10);
    expect(wrapper.findAll('[data-part="cell"]')[0].text()).toBe('岛民 1');

    await pageButton(wrapper, '3').trigger('click');

    const rows = wrapper.findAll('[data-part="row"]');
    expect(rows).toHaveLength(5);
    expect(wrapper.findAll('[data-part="cell"]')[0].text()).toBe('岛民 21');
  });

  it('pagination=false 或省略时不分页', () => {
    const wrapper = mount(Table, {
      props: { columns, dataSource, rowKey: 'id', pagination: false },
    });
    expect(part(wrapper, 'pagination').exists()).toBe(false);
    expect(wrapper.findAll('[data-part="row"]')).toHaveLength(25);
  });

  it('分页 change 透传 (page, pageSize)', async () => {
    const onChange = vi.fn();
    const wrapper = mount(Table, {
      props: {
        columns,
        dataSource,
        rowKey: 'id',
        pagination: { pageSize: 10, onChange },
      },
    });

    await pageButton(wrapper, '2').trigger('click');
    expect(wrapper.emitted('change')).toEqual([[2, 10]]);
    expect(onChange).toHaveBeenCalledWith(2, 10);
  });

  it('loading 时 root 带 data-loading 并渲染遮罩', () => {
    const wrapper = mount(Table, {
      props: { columns, dataSource, loading: true },
    });

    expect(part(wrapper, 'root').attributes('data-loading')).toBe('');
    expect(part(wrapper, 'loading').exists()).toBe(true);
    expect(part(wrapper, 'spinner').exists()).toBe(true);
    expect(part(wrapper, 'loading').find('svg').attributes('aria-hidden')).toBe('true');
  });

  it('scroll 时 root 带 data-scrollable', () => {
    const wrapper = mount(Table, {
      props: { columns, dataSource, scroll: { y: 200 } },
    });
    expect(part(wrapper, 'root').attributes('data-scrollable')).toBe('');
  });

  it('rowClassName 与 onRow 生效', () => {
    const onRow = vi.fn((record: Row) => ({ 'data-id': String(record.id) }));
    const wrapper = mount(Table, {
      props: {
        columns,
        dataSource: dataSource.slice(0, 2),
        rowKey: 'id',
        rowClassName: (record: Row) => (record.id === 1 ? 'first' : 'rest'),
        onRow,
      },
    });
    const rows = wrapper.findAll('[data-part="row"]');

    expect(rows[0].classes()).toEqual(['animal-table__row', 'first']);
    expect(rows[1].classes()).toEqual(['animal-table__row', 'rest']);
    expect(rows[0].attributes('data-id')).toBe('1');
    expect(onRow).toHaveBeenCalledTimes(2);
  });

  it('class 追加在 root 类名之后，style 作用在 root', () => {
    const wrapper = mount(Table, {
      props: { columns },
      attrs: { class: 'mine', style: 'margin-top: 8px' },
    });
    const root = part(wrapper, 'root');

    expect(root.classes()).toEqual(['animal-table', 'mine']);
    expect((root.element as HTMLElement).style.marginTop).toBe('8px');
  });
});

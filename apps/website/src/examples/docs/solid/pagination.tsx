/**
 * Pagination 组件的文档示例。
 *
 * 对应参考站 animal-island-ui/demo 的 Pagination 页面：基础用法（orange / teal）、
 * 总条数与每页条数切换、受控 + 快速跳转、禁用，以及 Table 的内置分页。
 */

import { Pagination, Table, type TableColumn } from '@animal-island/solid';
import { createSignal } from 'solid-js';
import type { JSX } from '@solidjs/web';
import { label } from './shared';

const column = {
  display: 'flex',
  'flex-direction': 'column',
  'align-items': 'flex-start',
  gap: '10px',
} as const;

const columns: TableColumn[] = [
  { title: '岛民', dataIndex: 'name', width: 120 },
  { title: '年龄', dataIndex: 'age', width: 80, align: 'center' },
  { title: '岛屿', dataIndex: 'island' },
];

const islanders = [
  ['Mochi', 26, '彩虹岛'],
  ['Pudding', 24, '彩虹岛'],
  ['Cream', 28, '好评岛'],
  ['Yuki', 30, '小岛'],
  ['Haru', 22, '摸鱼岛'],
  ['Kaori', 45, '小岛'],
  ['Momo', 38, '博物馆岛'],
  ['Rin', 35, '艺术品岛'],
  ['Sora', 29, '拍照岛'],
  ['Hana', 60, '萝卜岛'],
  ['Hoshi', 18, '夜光岛'],
  ['Koko', 33, '鞋岛'],
].map(([name, age, island], index) => ({
  key: String(index + 1),
  name,
  age,
  island,
}));

export default function PaginationExample(): JSX.Element {
  const [page, setPage] = createSignal(1);
  const [pageSize, setPageSize] = createSignal(10);

  return (
    <>
      {label('基础用法')}
      <div style={column}>
        <span class="docs-preview__note">orange（默认）</span>
        <Pagination total={85} defaultPageSize={10} defaultCurrent={4} />
        <span class="docs-preview__note">teal</span>
        <Pagination total={85} defaultPageSize={10} defaultCurrent={4} variant="teal" />
      </div>

      {label('总条数 + 每页条数切换')}
      <Pagination
        total={85}
        defaultCurrent={3}
        showTotal
        showSizeChanger
        pageSizeOptions={[10, 20, 50]}
      />

      {label('快速跳转（受控）')}
      <Pagination
        total={500}
        current={page()}
        pageSize={pageSize()}
        showTotal
        showQuickJumper
        onChange={(next, size) => {
          setPage(next);
          setPageSize(size);
        }}
      />
      <p class="docs-preview__note">
        当前第 {page()} 页，每页 {pageSize()} 条
      </p>

      {label('禁用')}
      <Pagination total={85} defaultCurrent={4} disabled />

      {label('配合 Table（pagination 属性）')}
      <Table
        columns={columns}
        dataSource={islanders}
        pagination={{
          defaultPageSize: 5,
          showTotal: true,
          showSizeChanger: true,
          pageSizeOptions: [5, 10, 20],
        }}
      />
    </>
  );
}

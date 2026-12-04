/**
 * Pagination 组件的文档示例。
 *
 * 对应参考站 animal-island-ui/demo 的 Pagination 页面：非受控、总条数与每页条数切换、
 * 受控 + 快速跳转、禁用与两种配色。
 */

import { Pagination } from '@animal-island/solid';
import { createSignal } from 'solid-js';
import type { JSX } from '@solidjs/web';
import { label } from './shared';

const column = {
  display: 'flex',
  'flex-direction': 'column',
  'align-items': 'flex-start',
  gap: '10px',
} as const;

export default function PaginationExample(): JSX.Element {
  const [page, setPage] = createSignal(1);
  const [pageSize, setPageSize] = createSignal(10);

  return (
    <>
      {label('基础用法（非受控，defaultCurrent 从第 4 页开始）')}
      <div style={column}>
        <Pagination total={85} defaultPageSize={10} defaultCurrent={4} />
        <p class="docs-demo__label" style={{ margin: 0 }}>
          variant="teal"
        </p>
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

      {label('受控 + 快速跳转')}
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
    </>
  );
}

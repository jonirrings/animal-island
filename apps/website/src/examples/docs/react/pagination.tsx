/**
 * Pagination 组件的文档示例。
 *
 * 对应参考站 animal-island-ui/demo 的 Pagination 页面：非受控、总条数与每页条数切换、
 * 受控 + 快速跳转、禁用与两种配色。
 */

import { Pagination } from '@animal-island/react';
import { useState } from 'react';
import { label } from './shared';

const column = { display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 10 } as const;

export default function PaginationExample() {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  return (
    <>
      {label('基础用法（非受控，defaultCurrent 从第 4 页开始）')}
      <div style={column}>
        <Pagination total={85} defaultPageSize={10} defaultCurrent={4} />
        {label('variant="teal"')}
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
        current={page}
        pageSize={pageSize}
        showTotal
        showQuickJumper
        onChange={(next, size) => {
          setPage(next);
          setPageSize(size);
        }}
      />
      <p className="docs-preview__note">
        当前第 {page} 页，每页 {pageSize} 条
      </p>

      {label('禁用')}
      <Pagination total={85} defaultCurrent={4} disabled />
    </>
  );
}

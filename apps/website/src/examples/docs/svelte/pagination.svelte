<script lang="ts">
  /**
   * Pagination 组件的文档示例。
   *
   * 对应参考站 animal-island-ui/demo 的 Pagination 页面：非受控、总条数与每页条数切换、
   * 受控 + 快速跳转、禁用与两种配色。
   */
  import { Pagination } from '@animal-island/svelte';

  let page = $state(1);
  let pageSize = $state(10);
</script>

<p class="docs-demo__label">基础用法（非受控，defaultCurrent 从第 4 页开始）</p>
<div style="display:flex;flex-direction:column;align-items:flex-start;gap:10px">
  <Pagination total={85} defaultPageSize={10} defaultCurrent={4} />
  <p class="docs-demo__label" style="margin:0">variant="teal"</p>
  <Pagination total={85} defaultPageSize={10} defaultCurrent={4} variant="teal" />
</div>

<p class="docs-demo__label">总条数 + 每页条数切换</p>
<Pagination
  total={85}
  defaultCurrent={3}
  showTotal
  showSizeChanger
  pageSizeOptions={[10, 20, 50]}
/>

<p class="docs-demo__label">受控 + 快速跳转</p>
<Pagination
  total={500}
  current={page}
  pageSize={pageSize}
  showTotal
  showQuickJumper
  onChange={(next, size) => {
    page = next;
    pageSize = size;
  }}
/>
<p class="docs-preview__note">当前第 {page} 页，每页 {pageSize} 条</p>

<p class="docs-demo__label">禁用</p>
<Pagination total={85} defaultCurrent={4} disabled />

<script lang="ts">
  /**
   * NoData 组件的文档示例。
   *
   * 由 Examples.svelte 拆分而来，只负责 no-data 一个组件的形态展示。
   */
  import {
    Button,
    Input,
    NoData,
  } from '@animal-island/svelte';
  import { stack } from './shared';

  let noDataQuery = $state('星星');
  const noDataIslands = (query: string) =>
    ['薄荷岛', '蜜桃岛', '珊瑚岛'].filter((name) => name.includes(query));
</script>

{#snippet retryBtn()}<Button size="small">重试</Button>{/snippet}
{#snippet clearSearchBtn()}<Button size="small" onclick={() => (noDataQuery = '')}>清除搜索</Button>{/snippet}

<p class="docs-demo__label">default / search / simple</p>
<div style={stack}>
  <NoData />
  <NoData variant="search" />
  <NoData variant="simple" title="没有内容" />
</div>
<p class="docs-demo__label">description + extra 操作区</p>
<NoData title="暂无数据" description="试试换个关键词，或稍后再来。" extra={retryBtn} />
<p class="docs-demo__label">bordered 边框</p>
<NoData bordered title="带虚线边框" />
<p class="docs-demo__label">size 三档</p>
<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;width:100%">
  <NoData size="small" bordered title="小尺寸" />
  <NoData size="medium" bordered title="标准尺寸" />
  <NoData size="large" bordered title="大尺寸" />
</div>
<p class="docs-demo__label">icon=null（仅文字）</p>
<NoData icon={null} title="仅文字提示" description="图标、标题、说明与操作区都可以单独配置。" />
<p class="docs-demo__label">搜索无结果 + extra 中的恢复动作</p>
<div style="width:100%;max-width:360px">
  <Input placeholder="搜索岛屿名称" bind:value={noDataQuery} />
</div>
{#if noDataIslands(noDataQuery).length > 0}
  <ul aria-label="岛屿搜索结果" style="font-size:14px;line-height:1.9">
    {#each noDataIslands(noDataQuery) as name (name)}
      <li>{name}</li>
    {/each}
  </ul>
{:else}
  <NoData
    variant="search"
    title={`没有找到“${noDataQuery}”`}
    description="试试其他名称，或清除条件查看全部岛屿。"
    extra={clearSearchBtn}
  />
{/if}

<script lang="ts">
  /**
   * Scrollbar 组件的文档示例。
   *
   * 由 Examples.svelte 拆分而来，只负责 scrollbar 一个组件的形态展示。
   */
  import { Scrollbar } from '@animal-island/svelte';
</script>

<p class="docs-demo__label">vertical（默认）</p>
<Scrollbar height="110px" width="240px" showTrack>
  <div style="padding:12px;font-size:13px;line-height:2">
    {#each Array.from({ length: 10 }, (_, i) => i) as i (i)}
      <div>第 {i + 1} 行内容</div>
    {/each}
  </div>
</Scrollbar>
<p class="docs-demo__label">horizontal</p>
<Scrollbar direction="horizontal" width="240px" height="70px" showTrack>
  <div style="width:720px;padding:12px;font-size:13px;white-space:nowrap">
    横向滚动的内容，总宽度远超容器，所以会出现横向滑块。
  </div>
</Scrollbar>
<p class="docs-demo__label">与原生滚动条对比</p>
<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;width:100%;max-width:520px">
  <div
    style="height:90px;overflow:auto;scrollbar-width:thin;padding:8px;font-size:13px;background:#fffdf7;border-radius:10px"
  >
    {#each Array.from({ length: 6 }, (_, i) => i) as i (i)}
      <div>原生第 {i + 1} 行</div>
    {/each}
  </div>
  <Scrollbar height="90px" showTrack>
    <div style="padding:8px;font-size:13px">
      {#each Array.from({ length: 6 }, (_, i) => i) as i (i)}
        <div>组件第 {i + 1} 行</div>
      {/each}
    </div>
  </Scrollbar>
</div>
<p class="docs-demo__label">showTrack + thumbColor（跟随主题变量）</p>
<Scrollbar height="80px" width="240px" showTrack thumbColor="var(--animal-primary-color, #19c8b9)">
  <div style="padding:12px;font-size:13px">
    {#each Array.from({ length: 8 }, (_, i) => i) as i (i)}
      <div>第 {i + 1} 行</div>
    {/each}
  </div>
</Scrollbar>
<p class="docs-demo__label">thumbSize=0（隐藏滚动条，仍可滚动）</p>
<Scrollbar height="80px" width="240px" thumbSize={0}>
  <div style="padding:12px;font-size:13px">
    {#each Array.from({ length: 8 }, (_, i) => i) as i (i)}
      <div>第 {i + 1} 行</div>
    {/each}
  </div>
</Scrollbar>

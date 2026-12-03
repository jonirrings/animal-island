<script lang="ts">
  /**
   * Typewriter 组件的文档示例。
   *
   * 由 Examples.svelte 拆分而来，只负责 typewriter 一个组件的形态展示。
   */
  import { Typewriter } from '@animal-island/svelte';
</script>

<p class="docs-demo__label">基础用法（逐字显示，无包裹元素）</p>
<div style="font-size:16px;line-height:1.8">
  <Typewriter speed={60}>这段文字会逐字显示，且没有任何外层包裹元素。</Typewriter>
</div>
<p class="docs-demo__label">保留元素结构</p>
<div style="font-size:15px;line-height:1.9">
  <Typewriter speed={25}>
    <p>段落里的 <strong>加粗</strong> 与 <em>斜体</em> 都会保留。</p>
  </Typewriter>
</div>

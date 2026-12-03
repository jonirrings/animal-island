<script lang="ts">
  /**
   * Collapse 组件的文档示例。
   *
   * 由 Examples.svelte 拆分而来，只负责 collapse 一个组件的形态展示。
   */
  import { Collapse } from '@animal-island/svelte';
</script>

<p class="docs-demo__label">基础用法</p>
<Collapse question="什么是 Animal Island？" answer="一套手绘风格的四框架组件库。" />
<p class="docs-demo__label">defaultExpanded</p>
<Collapse question="默认展开" answer="这条默认是展开的。" defaultExpanded />
<p class="docs-demo__label">disabled</p>
<Collapse question="禁用" answer="禁用时点击不切换。" disabled />

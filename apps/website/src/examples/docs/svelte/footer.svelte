<script lang="ts">
  /**
   * Footer 组件的文档示例。
   *
   * 由 Examples.svelte 拆分而来，只负责 footer 一个组件的形态展示。
   */
  import { Footer } from '@animal-island/svelte';
</script>

<p class="docs-demo__label">默认文案</p>
<Footer />
<p class="docs-demo__label">自定义文字与年份</p>
<Footer text="保留所有权利。" year={2024} />
<p class="docs-demo__label">自定义样式</p>
<Footer text="保留所有权利。" year={2024} style="padding:16px;border-radius:12px" />

<script lang="ts">
  /**
   * Footer 组件的文档示例。
   *
   * 段落顺序对齐参考站 animal-island-ui/demo/components/Footer：
   * 默认 → 自定义文案 → 自定义年份 / 样式。
   */
  import { Footer } from '@animal-island/svelte';
</script>

<p class="docs-demo__label">默认（© 当前年份 All Rights Reserved.）</p>
<Footer />

<p class="docs-demo__label">自定义文案</p>
<Footer text="Pocket Projects Inc." />

<p class="docs-demo__label">自定义年份 / 样式</p>
<Footer text="Acme Ltd." year={2020} style="background:#f7f3ea;border-radius:8px" />

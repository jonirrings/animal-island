<script lang="ts">
  /**
   * Rate 组件的文档示例。
   *
   * 由 Examples.svelte 拆分而来，只负责 rate 一个组件的形态展示。
   */
  import { Rate } from '@animal-island/svelte';
</script>

<p class="docs-demo__label">基础用法（点击星星评分）</p>
<Rate defaultValue={3} />

<p class="docs-demo__label">size 尺寸</p>
<div class="docs-preview__row">
  <Rate size="small" defaultValue={2} />
  <Rate size="middle" defaultValue={3} />
  <Rate size="large" defaultValue={4} />
</div>

<p class="docs-demo__label">count 自定义星星数量</p>
<Rate count={10} defaultValue={6} />

<p class="docs-demo__label">只读（展示已有评分）</p>
<Rate defaultValue={4} readonly />

<p class="docs-demo__label">allowClear=false 再次点击同一颗不清空</p>
<Rate defaultValue={3} allowClear={false} />

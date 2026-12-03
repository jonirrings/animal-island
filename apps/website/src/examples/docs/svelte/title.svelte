<script lang="ts">
  /**
   * Title 组件的文档示例。
   *
   * 由 Examples.svelte 拆分而来，只负责 title 一个组件的形态展示。
   */
  import { Title } from '@animal-island/svelte';
  import type { TitleColor } from '@animal-island/svelte';
  import { PALETTE } from './shared';
</script>

<p class="docs-demo__label">全部类型（三种 variant）</p>
<div class="docs-preview__row">
  <Title variant="ribbon">飘带类型</Title>
  <Title variant="layer">双层纸</Title>
  <Title variant="tab">折角便签</Title>
</div>
<p class="docs-demo__label">配色变体（13 色全展开）</p>
<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:16px;width:100%">
  {#each PALETTE as [color, cn] (color)}
    <Title color={color as TitleColor} size="small">{cn}</Title>
  {/each}
</div>
<p class="docs-demo__label">size 尺寸</p>
<div class="docs-preview__row">
  <Title size="small">Small</Title>
  <Title size="middle">Middle</Title>
  <Title size="large">Large</Title>
</div>
<p class="docs-demo__label">支持英文文案</p>
<Title>LET'S PLAY!</Title>
<p class="docs-demo__label">飘带 Ribbon</p>
<Title variant="ribbon">飘带类型</Title>
<p class="docs-demo__label">双层纸 Layer</p>
<div class="docs-preview__row">
  <Title variant="layer" color="app-yellow">蜂蜜阳光</Title>
  <Title variant="layer" color="app-blue">海风信箱</Title>
</div>
<p class="docs-demo__label">折角便签 Tab</p>
<div class="docs-preview__row">
  <Title variant="tab" color="lime-green">青柠苏打</Title>
  <Title variant="tab" color="brown">热可可</Title>
</div>

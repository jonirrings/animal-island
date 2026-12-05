<script lang="ts">
  /**
   * Button 组件的文档示例。
   *
   * 由 Examples.svelte 拆分而来，只负责 button 一个组件的形态展示。
   */
  import { Button } from '@animal-island/svelte';
  import {
    SearchIcon,
    StarIcon,
  } from '@animal-island/svelte-icons';
</script>

{#snippet iconSearch()}<SearchIcon size={16} />{/snippet}
{#snippet iconStar()}<StarIcon size={16} />{/snippet}
{#snippet iconPlus()}<span>＋</span>{/snippet}

<p class="docs-demo__label">type 类型</p>
<div class="docs-preview__row">
  <Button type="primary">Primary</Button>
  <Button>Default</Button>
  <Button type="dashed">Dashed</Button>
  <Button type="text">Text</Button>
  <Button type="link">Link</Button>
</div>
<p class="docs-demo__label">danger / ghost / loading / disabled</p>
<div class="docs-preview__row">
  <Button type="primary" danger>Danger</Button>
  <Button type="primary" ghost>Ghost</Button>
  <Button type="primary" loading>Loading</Button>
  <Button type="primary" disabled>Disabled</Button>
</div>
<p class="docs-demo__label">size 尺寸</p>
<div class="docs-preview__row">
  <Button type="primary" size="small">Small</Button>
  <Button type="primary" size="middle">Middle</Button>
  <Button type="primary" size="large">Large</Button>
</div>
<p class="docs-demo__label">icon 图标</p>
<div class="docs-preview__row">
  <Button type="primary" icon={iconSearch}>搜索</Button>
  <Button icon={iconStar}>收藏</Button>
  <Button type="dashed" icon={iconPlus}>新增</Button>
</div>
<p class="docs-demo__label">block 块级</p>
<div style="max-width:320px">
  <Button type="primary" block>Block</Button>
</div>
<p class="docs-demo__label">danger 组合</p>
<div class="docs-preview__row">
  <Button type="primary" danger>Primary Danger</Button>
  <Button danger>Default Danger</Button>
  <Button type="dashed" danger>Dashed Danger</Button>
  <Button type="text" danger>Text Danger</Button>
  <Button type="link" danger>Link Danger</Button>
</div>

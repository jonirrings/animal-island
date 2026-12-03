<script lang="ts">
  /**
   * Card 组件的文档示例。
   *
   * 由 Examples.svelte 拆分而来，只负责 card 一个组件的形态展示。
   */
  import { Card } from '@animal-island/svelte';
  import { PALETTE, CARD_COLORS, CARD_PATTERNS, stack } from './shared';
</script>

<p class="docs-demo__label">type="default"（短文本 / 长文本）</p>
<div style="display:flex;flex-wrap:wrap;align-items:flex-start;gap:12px">
  <Card style="width:260px"><p>基础卡片</p></Card>
  <Card style="width:560px;max-width:100%">
    <p>长文本卡片示例：卡片组件适合展示一段介绍文字、列表内容或图文混排信息，内容过长时会自动换行并保持内边距一致。</p>
  </Card>
</div>
<p class="docs-demo__label">type="dashed"</p>
<div style="display:flex;flex-wrap:wrap;align-items:flex-start;gap:12px">
  <Card type="dashed" style="width:260px"><p>虚线边框卡片</p></Card>
  <Card type="dashed" style="width:360px;max-width:100%">
    <p>欢迎来到小岛！虚线边框适合用于轻量提示或次要信息展示。</p>
  </Card>
</div>
<p class="docs-demo__label">hoverable 启用 hover（默认关闭）</p>
<Card hoverable style="width:260px"><p>鼠标移上来看看</p></Card>
<p class="docs-demo__label">pattern — 风格花纹（14 种全展开）</p>
<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;width:100%">
  {#each CARD_PATTERNS as pattern (pattern)}
    <Card {pattern}>
      <div style="font-weight:700;font-size:14px;margin-bottom:4px">{pattern}</div>
      <div style="font-size:12px;opacity:0.85">{pattern === 'none' ? '无花纹' : PALETTE.find(([value]) => value === pattern)?.[1]}</div>
    </Card>
  {/each}
</div>
<p class="docs-demo__label">color 配色（13 色全展开）</p>
<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;width:100%">
  {#each CARD_COLORS as color (color)}
    <Card {color} style="padding:16px 20px">
      <div style="font-weight:700;font-size:14px;margin-bottom:4px">{color}</div>
      <div style="font-size:12px;opacity:0.85">{PALETTE.find(([value]) => value === color)?.[1]}</div>
    </Card>
  {/each}
</div>

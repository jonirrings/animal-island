<script lang="ts">
  /**
   * Tag 组件的文档示例。
   *
   * 由 Examples.svelte 拆分而来，只负责 tag 一个组件的形态展示。
   */
  import { Tag } from '@animal-island/svelte';
  import { FlameIcon } from '@animal-island/svelte-icons';
  import type { TagColor } from '@animal-island/svelte';
  import { TAG_COLORS, TAG_VARIANTS, PALETTE } from './shared';

  let tagItems = $state<{ name: string; color: TagColor }[]>([
    { name: 'Apple', color: 'app-pink' },
    { name: 'Banana', color: 'app-yellow' },
    { name: 'Grape', color: 'purple' },
    { name: 'Blueberry', color: 'app-blue' },
    { name: 'Mint', color: 'app-teal' },
    { name: 'Lime', color: 'lime-green' },
    { name: 'Orange', color: 'app-orange' },
  ]);
</script>

{#snippet flameIcon()}<FlameIcon size={18} style="vertical-align:middle" />{/snippet}

<p class="docs-demo__label">variant 风格变体（含带图标标签）</p>
<div class="docs-preview__row">
  <Tag variant="solid">solid</Tag>
  <Tag variant="outlined" color="app-blue">outlined</Tag>
  <Tag variant="soft" color="app-green">soft</Tag>
  <Tag variant="dashed" color="app-orange">dashed</Tag>
  <Tag variant="soft" color="app-red">{@render flameIcon()} hot</Tag>
</div>
<p class="docs-demo__label">size 尺寸</p>
<div class="docs-preview__row">
  <Tag size="small" color="app-blue">small</Tag>
  <Tag size="medium" color="app-blue">medium</Tag>
  <Tag size="large" color="app-blue">large</Tag>
</div>
{#each TAG_VARIANTS as variant (variant)}
  <p class="docs-demo__label">color 颜色（{variant} · 13 色）</p>
  <div style="display:flex;flex-wrap:wrap;gap:8px;width:100%">
    {#each TAG_COLORS as color (color)}
      <Tag {variant} {color}>{color}</Tag>
    {/each}
  </div>
{/each}
<p class="docs-demo__label">closable 可关闭（点击 × 移除）</p>
<div style="display:flex;flex-wrap:wrap;gap:8px;width:100%">
  {#each tagItems as item (item.name)}
    <Tag color={item.color} closable onClose={() => (tagItems = tagItems.filter((entry) => entry.name !== item.name))}>
      {item.name}
    </Tag>
  {/each}
  {#if tagItems.length === 0}
    <span style="font-size:12px;color:#a0936e">所有标签都已关闭</span>
  {/if}
</div>
<p class="docs-demo__label">onClick 可点击 / disabled</p>
<div class="docs-preview__row">
  <Tag color="app-blue" onClick={() => {}}>可点击</Tag>
  <Tag variant="outlined" color="app-green" onClick={() => {}}>outlined 可点击</Tag>
  <Tag color="brown" onClick={() => {}} disabled>disabled</Tag>
</div>

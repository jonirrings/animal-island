<script lang="ts">
  /**
   * Divider 组件的文档示例。
   *
   * 由 Examples.svelte 拆分而来，只负责 divider 一个组件的形态展示。
   */
  import { Divider } from '@animal-island/svelte';
  import { StarIcon } from '@animal-island/svelte-icons';
</script>

{#snippet iconStar()}<StarIcon size={16} />{/snippet}

<p class="docs-demo__label">六种装饰</p>
<div style="width:100%">
  <Divider />
  <Divider type="thin" />
  <Divider type="hairline" />
  <Divider type="wave-yellow" />
  <Divider type="squiggle" />
  <Divider type="ocean-wave" />
</div>
<p class="docs-demo__label">icon 图标循环</p>
<div style="width:100%">
  <Divider icon={iconStar} iconSize={20} iconGap={16} />
</div>

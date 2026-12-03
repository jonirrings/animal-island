<script lang="ts">
  /**
   * AvatarGroup 组件的文档示例。
   *
   * 由 Examples.svelte 拆分而来，只负责 avatar-group 一个组件的形态展示。
   */
  import { AvatarGroup } from '@animal-island/svelte';
</script>

{#snippet memberA()}A{/snippet}
{#snippet memberB()}B{/snippet}
{#snippet memberC()}C{/snippet}
{#snippet memberD()}D{/snippet}
{#snippet memberE()}E{/snippet}

<p class="docs-demo__label">maxCount=3 折叠为 +N</p>
<AvatarGroup maxCount={3} items={[memberA, memberB, memberC, memberD, memberE]} />
<p class="docs-demo__label">组级 size 下发给未指定尺寸的子项</p>
<AvatarGroup size="small" items={[memberA, memberB, memberC]} />
<p class="docs-demo__label">组级 shape / gap 透传</p>
<AvatarGroup size="small" shape="square" gap={12} items={[memberA, memberB, memberC]} />

<script lang="ts">
  /**
   * Skeleton 组件的文档示例。
   *
   * 由 Examples.svelte 拆分而来，只负责 skeleton 一个组件的形态展示。
   */
  import {
    Avatar,
    Button,
    Input,
    Skeleton,
    SkeletonAvatar,
    SkeletonButton,
    SkeletonInput,
  } from '@animal-island/svelte';

  let skeletonLoading = $state(true);
</script>

<p class="docs-demo__label">text / circle / rect</p>
<div class="docs-preview__row">
  <Skeleton width="160px" />
  <Skeleton variant="circle" widthValue={48} />
  <Skeleton variant="rect" widthValue={120} heightValue={72} />
</div>
<p class="docs-demo__label">paragraph 段落（rows / rowWidths）</p>
<div style="width:100%;max-width:360px">
  <Skeleton variant="paragraph" rows={4} />
</div>
<p class="docs-demo__label">预设：Button / Input / Avatar</p>
<div class="docs-preview__row">
  <SkeletonButton />
  <SkeletonInput />
  <SkeletonAvatar />
</div>
<p class="docs-demo__label">active=false 关闭流光</p>
<Skeleton width="200px" active={false} />
<p class="docs-demo__label">loading 切换（false 时渲染 children）</p>
<Button size="small" onclick={() => (skeletonLoading = !skeletonLoading)}>
  {skeletonLoading ? '模拟加载完成' : '重新加载'}
</Button>
<div style="margin-top:12px;width:100%;max-width:320px">
  <Skeleton loading={skeletonLoading}>
    <p style="margin:0">内容已经加载完成，骨架屏切换为真实内容。</p>
  </Skeleton>
</div>

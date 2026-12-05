<script lang="ts">
  /**
   * Skeleton 组件的文档示例。
   *
   * 段落顺序对齐参考站 animal-island-ui/demo/components/Skeleton：
   * loading 切换 → 四种 variant → Button / Input / Avatar 预设 → loading=false 渲染 children。
   * 末尾保留一条 active=false，因为契约里有 active 开关而上游只在 API 表里列出。
   */
  import {
    Button,
    Skeleton,
    SkeletonAvatar,
    SkeletonButton,
    SkeletonInput,
    Switch,
  } from '@animal-island/svelte';

  /** 变体卡片：与上游一样把每个 variant 放进一张浅色卡片里对照。 */
  const CARD =
    'width:240px;padding:16px;border-radius:16px;background:#fafaf5;border:1.5px solid #e8dcc8;display:flex;flex-direction:column;gap:10px';
  const CARD_TITLE = 'font-size:13px;font-weight:600;color:#9f927d';
  const SOFT = 'padding:12px;background:#e6f9f6;border-radius:12px;color:#19c8b9;font-weight:600';

  let loading = $state(true);
</script>

<p class="docs-demo__label">loading 切换</p>
<div class="docs-preview__row">
  <Switch aria-label="加载状态" checked={loading} onChange={(value) => (loading = value)} />
  <span style="font-size:13px;color:#725d42">{loading ? '加载中' : '已加载'}</span>
</div>

<p class="docs-demo__label">variant — text / circle / rect / paragraph 四种变体</p>
<div class="docs-preview__row">
  <div style={CARD}>
    <span style={CARD_TITLE}>text</span>
    <Skeleton loading={loading} variant="text" width="100%" />
    <Skeleton loading={loading} variant="text" width="80%" />
    <Skeleton loading={loading} variant="text" width="60%" />
  </div>
  <div style={CARD}>
    <span style={CARD_TITLE}>circle</span>
    <Skeleton loading={loading} variant="circle" widthValue={56} />
  </div>
  <div style={CARD}>
    <span style={CARD_TITLE}>rect</span>
    <Skeleton loading={loading} variant="rect" widthValue={200} heightValue={120} />
  </div>
  <div style={CARD}>
    <span style={CARD_TITLE}>paragraph</span>
    <Skeleton loading={loading} variant="paragraph" rows={4} />
  </div>
</div>

<p class="docs-demo__label">预设：Skeleton.Button / Skeleton.Input / Skeleton.Avatar</p>
<div class="docs-preview__row">
  <div style={CARD}>
    <span style={CARD_TITLE}>Button</span>
    {#if loading}
      <SkeletonButton size="middle" />
    {:else}
      <Button>加载完成</Button>
    {/if}
  </div>
  <div style={CARD}>
    <span style={CARD_TITLE}>Input</span>
    {#if loading}
      <SkeletonInput size="middle" />
    {:else}
      <span>输入框已加载</span>
    {/if}
  </div>
  <div style={CARD}>
    <span style={CARD_TITLE}>Avatar</span>
    <div style="display:flex;gap:8px">
      {#if loading}
        <SkeletonAvatar size="small" />
        <SkeletonAvatar size="middle" />
        <SkeletonAvatar size="large" />
      {:else}
        <span>头像已加载</span>
      {/if}
    </div>
  </div>
</div>

<p class="docs-demo__label">loading=false 时直接渲染 children</p>
<div style="max-width:320px">
  <Skeleton loading={false} variant="text">
    <div style={SOFT}>内容已加载，骨架屏自动隐藏</div>
  </Skeleton>
</div>

<p class="docs-demo__label">active=false 关闭流光</p>
<Skeleton width="200px" active={false} />

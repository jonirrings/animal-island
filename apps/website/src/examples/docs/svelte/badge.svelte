<script lang="ts">
  /**
   * Badge 组件的文档示例。
   *
   * 由 Examples.svelte 拆分而来，只负责 badge 一个组件的形态展示。
   */
  import {
    Avatar,
    Badge,
  } from '@animal-island/svelte';
  import {
    BellIcon,
    GiftIcon,
  } from '@animal-island/svelte-icons';
  import { BADGE_COLORS, chipStyle, PALETTE } from './shared';
</script>

{#snippet bellIcon()}<BellIcon size={24} />{/snippet}
{#snippet bellDotIcon()}<BellIcon size={26} />{/snippet}
{#snippet giftBadge()}<GiftIcon size={12} />{/snippet}

<p class="docs-demo__label">基本：包裹图标 / 头像</p>
<div class="docs-preview__row">
  <Badge count={5}><Avatar shape="square" size="large">{@render bellIcon()}</Avatar></Badge>
  <Badge count={12}><Avatar shape="square" size="large">狸</Avatar></Badge>
  <Badge count={giftBadge} color="purple"><Avatar shape="square" size="large">礼</Avatar></Badge>
</div>
<p class="docs-demo__label">count=0 默认隐藏，showZero 强制展示</p>
<div class="docs-preview__row">
  <Badge count={0}><span style={chipStyle}>默认隐藏</span></Badge>
  <Badge count={0} showZero><span style={chipStyle}>showZero</span></Badge>
</div>
<p class="docs-demo__label">独立使用：不包裹任何元素</p>
<div class="docs-preview__row">
  <Badge count={11} />
  <Badge count={25} color="app-teal" />
  <Badge count="新" color="app-orange" />
  <Badge count={0} showZero color="brown" />
</div>
<p class="docs-demo__label">封顶数字：超过 overflowCount（默认 99）显示为「99+」</p>
<div class="docs-preview__row">
  <Badge count={99}><span style={chipStyle}>99</span></Badge>
  <Badge count={100}><span style={chipStyle}>100 → 99+</span></Badge>
  <Badge count={100} overflowCount={10}><span style={chipStyle}>10 封顶</span></Badge>
  <Badge count={1000} overflowCount={999}><span style={chipStyle}>999 封顶</span></Badge>
</div>
<p class="docs-demo__label">小红点（无具体数字）</p>
<div class="docs-preview__row">
  <Badge dot><span style={chipStyle}>通知</span></Badge>
  <Badge dot color="app-green">{@render bellDotIcon()}</Badge>
  <Badge dot color="app-teal"><span style={chipStyle}>一段文字</span></Badge>
</div>
<p class="docs-demo__label">size 尺寸（medium / small）</p>
<div class="docs-preview__row">
  <Badge count={5} size="medium"><span style={chipStyle}>M</span></Badge>
  <Badge count={5} size="small"><span style={chipStyle}>S</span></Badge>
  <Badge count={5} size="small" color="app-blue" />
</div>
<p class="docs-demo__label">color 多彩徽标（12 色全展开）</p>
<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:12px;width:100%">
  {#each BADGE_COLORS as color (color)}
    <div style="display:flex;align-items:center;gap:8px;font-size:12px">
      <Badge count={12} {color} />
      <span>{color}</span>
    </div>
  {/each}
</div>

<script lang="ts">
  /**
   * Title 组件的文档示例。
   *
   * 由 Examples.svelte 拆分而来，只负责 title 一个组件的形态展示。
   *
   * 布局对齐参考站：每个分组坐在一块带圆点纹理的浅色面板上，标题下方配一条
   * 居中说明。面板与说明的样式在 `docs.css` 的 `.docs-demo__surface*` 里，
   * 四个框架共用同一套类名，不各自维护 style 工厂。
   */
  import { Title } from '@animal-island/svelte';
  import type { TitleColor } from '@animal-island/svelte';
  import { PALETTE, RIBBON_COLORS } from './shared';

  type TitleVariant = 'ribbon' | 'layer' | 'tab';
  type TitleSize = 'small' | 'middle' | 'large';

  /**
   * 三种 variant 的形状对比。
   *
   * 颜色写死而不是像参考站那样随机取色：随机值在静态生成与客户端 hydrate 之间
   * 会不一致。这里固定三种颜色，读者仍能专注在形状差异上。
   */
  const VARIANTS: [TitleVariant, string, TitleColor][] = [
    ['layer', '双层纸', 'purple'],
    ['ribbon', '飘带类型', 'app-orange'],
    ['tab', '折角便签', 'app-blue'],
  ];

  /** 三种尺寸，各配一块不同底色的面板，并排对比。 */
  const SIZES: [TitleSize, string, string, string][] = [
    ['small', '小尺寸', 'docs-demo__surface--coral', '小标题'],
    ['middle', '中尺寸（默认）', 'docs-demo__surface--mint', '中等标题'],
    ['large', '大尺寸', 'docs-demo__surface--lavender', '大号标题'],
  ];
</script>

<p class="docs-demo__label">全部类型（三种 variant）</p>
<div class="docs-demo__surface docs-demo__surface--sky">
  <div class="docs-demo__tiles">
    {#each VARIANTS as [variant, text, color] (variant)}
      <div class="docs-demo__tile">
        <Title {variant} {color}>{text}</Title>
        <span class="docs-demo__caption">variant="{variant}"</span>
      </div>
    {/each}
  </div>
</div>

<p class="docs-demo__label">配色变体（13 色全展开，默认飘带）</p>
<div class="docs-demo__surface docs-demo__surface--sand">
  <div class="docs-demo__tiles">
    {#each PALETTE as [color, cn] (color)}
      <div class="docs-demo__tile">
        <Title color={color as TitleColor}>{cn}</Title>
        <span
          class="docs-demo__caption docs-demo__caption--swatch"
          style="--swatch: {RIBBON_COLORS[color]}">{color}</span
        >
      </div>
    {/each}
  </div>
</div>

<p class="docs-demo__label">尺寸</p>
<div class="docs-demo__columns">
  {#each SIZES as [size, text, surface, title] (size)}
    <div class="docs-demo__column">
      <p class="docs-demo__label">{text}</p>
      <div class="docs-demo__surface {surface}">
        <Title {size}>{title}</Title>
      </div>
    </div>
  {/each}
</div>

<p class="docs-demo__label">支持英文文案</p>
<div class="docs-demo__surface docs-demo__surface--sky">
  <Title>LET'S PLAY!</Title>
</div>

<p class="docs-demo__label">飘带标题 Ribbon</p>
<div class="docs-demo__surface docs-demo__surface--green">
  <Title variant="ribbon">飘带类型</Title>
</div>

<p class="docs-demo__label">双层纸 Layer</p>
<div class="docs-demo__surface docs-demo__surface--green">
  <div class="docs-demo__tiles">
    <Title variant="layer" color="app-yellow">蜂蜜阳光</Title>
    <Title variant="layer" color="app-blue">海风信箱</Title>
  </div>
</div>

<p class="docs-demo__label">折角便签 Tab</p>
<div class="docs-demo__surface docs-demo__surface--lavender">
  <div class="docs-demo__tiles">
    <Title variant="tab" color="lime-green">青柠苏打</Title>
    <Title variant="tab" color="brown">热可可</Title>
  </div>
</div>

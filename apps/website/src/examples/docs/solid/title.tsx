/**
 * Title 组件的文档示例。
 *
 * 由 Examples.tsx 拆分而来，只负责 title 一个组件的形态展示。
 *
 * 布局对齐参考站：每个分组坐在一块带圆点纹理的浅色面板上，标题下方配一条
 * 居中说明。面板与说明的样式在 `docs.css` 的 `.docs-demo__surface*` 里，
 * 四个框架共用同一套类名，不各自维护 style 工厂。
 */

import { Title } from '@animal-island/solid';
import { For } from 'solid-js';
import type { TitleColor } from '@animal-island/solid';
import { label, PALETTE, RIBBON_COLORS } from './shared';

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

export default function TitleExample() {
  return (
    <>
      {label('全部类型（三种 variant）')}
      <div class="docs-demo__surface docs-demo__surface--sky">
        <div class="docs-demo__tiles">
          <For each={VARIANTS}>
            {([variant, text, color]) => (
              <div class="docs-demo__tile">
                <Title variant={variant} color={color}>
                  {text}
                </Title>
                <span class="docs-demo__caption">variant=&quot;{variant}&quot;</span>
              </div>
            )}
          </For>
        </div>
      </div>

      {label('配色变体（13 色全展开，默认飘带）')}
      <div class="docs-demo__surface docs-demo__surface--sand">
        <div class="docs-demo__tiles">
          <For each={PALETTE}>
            {([color, cn]) => (
              <div class="docs-demo__tile">
                <Title color={color as TitleColor}>{cn}</Title>
                <span
                  class="docs-demo__caption docs-demo__caption--swatch"
                  style={{ '--swatch': RIBBON_COLORS[color] }}
                >
                  {color}
                </span>
              </div>
            )}
          </For>
        </div>
      </div>

      {label('尺寸')}
      <div class="docs-demo__columns">
        <For each={SIZES}>
          {([size, text, surface, title]) => (
            <div class="docs-demo__column">
              <p class="docs-demo__label">{text}</p>
              <div class={`docs-demo__surface ${surface}`}>
                <Title size={size}>{title}</Title>
              </div>
            </div>
          )}
        </For>
      </div>

      {label('支持英文文案')}
      <div class="docs-demo__surface docs-demo__surface--sky">
        <Title>LET'S PLAY!</Title>
      </div>

      {label('飘带标题 Ribbon')}
      <div class="docs-demo__surface docs-demo__surface--green">
        <Title variant="ribbon">飘带类型</Title>
      </div>

      {label('双层纸 Layer')}
      <div class="docs-demo__surface docs-demo__surface--green">
        <div class="docs-demo__tiles">
          <Title variant="layer" color="app-yellow">
            蜂蜜阳光
          </Title>
          <Title variant="layer" color="app-blue">
            海风信箱
          </Title>
        </div>
      </div>

      {label('折角便签 Tab')}
      <div class="docs-demo__surface docs-demo__surface--lavender">
        <div class="docs-demo__tiles">
          <Title variant="tab" color="lime-green">
            青柠苏打
          </Title>
          <Title variant="tab" color="brown">
            热可可
          </Title>
        </div>
      </div>
    </>
  );
}

/**
 * Title 组件的文档示例。
 *
 * 由 Examples.ts 拆分而来，只负责 title 一个组件的形态展示。
 *
 * 布局对齐参考站：每个分组坐在一块带圆点纹理的浅色面板上，标题下方配一条
 * 居中说明。面板与说明的样式在 `docs.css` 的 `.docs-demo__surface*` 里，
 * 四个框架共用同一套类名，不各自维护 style 工厂。
 */

import { defineComponent, h, type VNode } from 'vue';
import { Title } from '@animal-island/vue';
import type { TitleColor } from '@animal-island/vue';
import { lbl, PALETTE, RIBBON_COLORS } from './shared';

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

/** 一组标题 + 说明的面板。 */
const tiles = (surface: string, children: VNode[]): VNode =>
  h('div', { class: `docs-demo__surface ${surface}` }, [
    h('div', { class: 'docs-demo__tiles' }, children),
  ]);

/** 单个标题 + 下方说明，居中。 */
const tile = (title: VNode, caption: VNode): VNode =>
  h('div', { class: 'docs-demo__tile' }, [title, caption]);

/**
 * 说明文字。
 *
 * 带 `swatch` 时在文字前加一个该色的圆点：直接把色值当文字颜色在浅底上不可读
 * （13 色里有 12 个低于 3:1），圆点保留颜色对应，文字保持深色。
 */
const caption = (text: string, swatch?: string): VNode =>
  h(
    'span',
    {
      class: swatch ? 'docs-demo__caption docs-demo__caption--swatch' : 'docs-demo__caption',
      style: swatch ? { '--swatch': swatch } : undefined,
    },
    text,
  );

export default defineComponent({
  name: 'TitleExample',
  setup() {
    return () => [
      lbl('全部类型（三种 variant）'),
      tiles(
        'docs-demo__surface--sky',
        VARIANTS.map(([variant, text, color]) =>
          tile(
            h(Title, { variant, color }, () => text),
            caption(`variant="${variant}"`),
          ),
        ),
      ),

      lbl('配色变体（13 色全展开，默认飘带）'),
      tiles(
        'docs-demo__surface--sand',
        PALETTE.map(([color, cn]) =>
          tile(
            h(Title, { color: color as TitleColor }, () => cn),
            caption(color, RIBBON_COLORS[color]),
          ),
        ),
      ),

      lbl('尺寸'),
      h(
        'div',
        { class: 'docs-demo__columns' },
        SIZES.map(([size, text, surface, title]) =>
          h('div', { class: 'docs-demo__column' }, [
            h('p', { class: 'docs-demo__label' }, text),
            h('div', { class: `docs-demo__surface ${surface}` }, [
              h(Title, { size }, () => title),
            ]),
          ]),
        ),
      ),

      lbl('支持英文文案'),
      tiles('docs-demo__surface--sky', [h(Title, null, () => "LET'S PLAY!")]),

      lbl('飘带标题 Ribbon'),
      tiles('docs-demo__surface--green', [h(Title, { variant: 'ribbon' }, () => '飘带类型')]),

      lbl('双层纸 Layer'),
      tiles('docs-demo__surface--green', [
        h(Title, { variant: 'layer', color: 'app-yellow' }, () => '蜂蜜阳光'),
        h(Title, { variant: 'layer', color: 'app-blue' }, () => '海风信箱'),
      ]),

      lbl('折角便签 Tab'),
      tiles('docs-demo__surface--lavender', [
        h(Title, { variant: 'tab', color: 'lime-green' }, () => '青柠苏打'),
        h(Title, { variant: 'tab', color: 'brown' }, () => '热可可'),
      ]),
    ];
  },
});

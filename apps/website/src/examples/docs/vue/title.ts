/**
 * Title 组件的文档示例。
 *
 * 由 Examples.ts 拆分而来，只负责 title 一个组件的形态展示。
 */

import { defineComponent, h, type VNode } from 'vue';
import { Title } from '@animal-island/vue';
import type { TitleColor } from '@animal-island/vue';
import { lbl, r, grid, PALETTE } from './shared';

export default defineComponent({
  name: 'TitleExample',
  setup() {
    return () => [
        lbl('全部类型（三种 variant）'),
        r(
          h(Title, { variant: 'ribbon' }, () => '飘带类型'),
          h(Title, { variant: 'layer' }, () => '双层纸'),
          h(Title, { variant: 'tab' }, () => '折角便签'),
        ),
        lbl('配色变体（13 色全展开）'),
        grid(
          { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '16px', width: '100%' },
          ...PALETTE.map(([color, cn]) => h(Title, { color: color as TitleColor, size: 'small' }, () => cn)),
        ),
        lbl('size 尺寸'),
        r(
          h(Title, { size: 'small' }, () => 'Small'),
          h(Title, { size: 'middle' }, () => 'Middle'),
          h(Title, { size: 'large' }, () => 'Large'),
        ),
        lbl('支持英文文案'),
        h(Title, null, () => "LET'S PLAY!"),
        lbl('飘带 Ribbon'),
        h(Title, { variant: 'ribbon' }, () => '飘带类型'),
        lbl('双层纸 Layer'),
        r(
          h(Title, { variant: 'layer', color: 'app-yellow' }, () => '蜂蜜阳光'),
          h(Title, { variant: 'layer', color: 'app-blue' }, () => '海风信箱'),
        ),
        lbl('折角便签 Tab'),
        r(
          h(Title, { variant: 'tab', color: 'lime-green' }, () => '青柠苏打'),
          h(Title, { variant: 'tab', color: 'brown' }, () => '热可可'),
        ),
      ];
  },
});

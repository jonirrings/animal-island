/**
 * Divider 组件的文档示例。
 *
 * 由 Examples.ts 拆分而来，只负责 divider 一个组件的形态展示。
 */

import { defineComponent, h, type VNode } from 'vue';
import { Divider } from '@animal-island/vue';
import { StarIcon } from '@animal-island/vue-icons';
import { lbl, grid } from './shared';

export default defineComponent({
  name: 'DividerExample',
  setup() {
    return () => [
        lbl('六种装饰'),
        grid(
          { width: '100%' },
          h(Divider),
          h(Divider, { type: 'thin' }),
          h(Divider, { type: 'hairline' }),
          h(Divider, { type: 'wave-yellow' }),
          h(Divider, { type: 'squiggle' }),
          h(Divider, { type: 'ocean-wave' }),
        ),
        lbl('icon 图标循环'),
        grid({ width: '100%' }, h(Divider, { icon: StarIcon, iconSize: 20, iconGap: 16 })),
      ];
  },
});

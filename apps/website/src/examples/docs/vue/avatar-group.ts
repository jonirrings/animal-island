/**
 * AvatarGroup 组件的文档示例。
 *
 * 由 Examples.ts 拆分而来，只负责 avatar-group 一个组件的形态展示。
 */

import { defineComponent, h, type VNode } from 'vue';
import {
  Avatar,
  AvatarGroup,
} from '@animal-island/vue';
import { lbl } from './shared';

export default defineComponent({
  name: 'AvatarGroupExample',
  setup() {
    return () => [
        lbl('maxCount=3 折叠为 +N'),
        h(AvatarGroup, { maxCount: 3 }, {
          default: () => ['A', 'B', 'C', 'D', 'E'].map((ch) => h(Avatar, null, () => ch)),
        }),
        lbl('组级 size 下发给未指定尺寸的子项'),
        h(AvatarGroup, { size: 'small' }, {
          default: () => ['A', 'B', 'C'].map((ch) => h(Avatar, null, () => ch)),
        }),
        lbl('组级 shape / gap 透传'),
        h(AvatarGroup, { size: 'small', shape: 'square', gap: 12 }, {
          default: () => ['甲', '乙', '丙'].map((ch) => h(Avatar, null, () => ch)),
        }),
      ];
  },
});

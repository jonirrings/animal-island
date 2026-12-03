/**
 * Skeleton 组件的文档示例。
 *
 * 由 Examples.ts 拆分而来，只负责 skeleton 一个组件的形态展示。
 */

import { defineComponent, ref, h, type VNode } from 'vue';
import {
  Avatar,
  Button,
  Input,
  Skeleton,
  SkeletonAvatar,
  SkeletonButton,
  SkeletonInput,
} from '@animal-island/vue';
import { lbl, r, grid } from './shared';

const skeletonLoading = ref(true);

export default defineComponent({
  name: 'SkeletonExample',
  setup() {
    const skeletonLoading = ref(true);

    return () => [
        lbl('text / circle / rect'),
        r(
          h(Skeleton, { width: '160px' }),
          h(Skeleton, { variant: 'circle', widthValue: 48 }),
          h(Skeleton, { variant: 'rect', widthValue: 120, heightValue: 72 }),
        ),
        lbl('paragraph 段落（rows / rowWidths）'),
        grid({ width: '100%', maxWidth: '360px' }, h(Skeleton, { variant: 'paragraph', rows: 4 })),
        lbl('预设：Button / Input / Avatar'),
        r(h(SkeletonButton), h(SkeletonInput), h(SkeletonAvatar)),
        lbl('active=false 关闭流光'),
        h(Skeleton, { width: '200px', active: false }),
        lbl('loading 切换（false 时渲染 children）'),
        h(Button, { size: 'small', onClick: () => { skeletonLoading.value = !skeletonLoading.value; } }, () =>
          skeletonLoading.value ? '模拟加载完成' : '重新加载',
        ),
        grid(
          { marginTop: '12px', width: '100%', maxWidth: '320px' },
          h(Skeleton, { loading: skeletonLoading.value }, {
            default: () => h('p', { style: { margin: 0 } }, '内容已经加载完成，骨架屏切换为真实内容。'),
          }),
        ),
      ];
  },
});

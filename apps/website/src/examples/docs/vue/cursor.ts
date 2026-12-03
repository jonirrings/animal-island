/**
 * Cursor 组件的文档示例。
 *
 * 由 Examples.ts 拆分而来，只负责 cursor 一个组件的形态展示。
 */

import { defineComponent, h, type VNode } from 'vue';
import { Cursor } from '@animal-island/vue';
import { lbl } from './shared';

export default defineComponent({
  name: 'CursorExample',
  setup() {
    return () => [
        lbl('默认 forceAll（容器内所有元素都用手绘箭头）'),
        h(Cursor, null, {
          default: () =>
            h(
              'div',
              { style: { padding: '16px 20px', background: '#fffdf7', borderRadius: '12px' } },
              '鼠标移入后整块区域都是手绘箭头。',
            ),
        }),
        lbl('forceAll=false（交互元素保留 pointer）'),
        h(Cursor, { forceAll: false }, {
          default: () =>
            h(
              'div',
              { style: { padding: '16px 20px', background: '#fffdf7', borderRadius: '12px' } },
              '鼠标移入会变成手绘箭头，里面的链接仍是 pointer。',
            ),
        }),
        lbl('type=raindrop'),
        h(Cursor, { type: 'raindrop', forceAll: false }, {
          default: () =>
            h(
              'div',
              { style: { padding: '16px 20px', background: '#fffdf7', borderRadius: '12px' } },
              '蓝色雨滴光标',
            ),
        }),
      ];
  },
});

/**
 * Typewriter 组件的文档示例。
 *
 * 由 Examples.ts 拆分而来，只负责 typewriter 一个组件的形态展示。
 */

import { defineComponent, h, type VNode } from 'vue';
import { Typewriter } from '@animal-island/vue';
import { lbl, txt } from './shared';

export default defineComponent({
  name: 'TypewriterExample',
  setup() {
    return () => [
        lbl('基础用法（逐字显示，无包裹元素）'),
        h('div', { style: { fontSize: '16px', lineHeight: '1.8' } }, [
          h(Typewriter, { speed: 60 }, () => '这段文字会逐字显示，且没有任何外层包裹元素。'),
        ]),
        lbl('保留元素结构'),
        h('div', { style: { fontSize: '15px', lineHeight: '1.9' } }, [
          h(Typewriter, { speed: 25 }, () => [
            h('p', [txt('span', '段落里的 '), h('strong', '加粗'), txt('span', ' 与 '), h('em', '斜体'), txt('span', ' 都会保留。')]),
          ]),
        ]),
      ];
  },
});

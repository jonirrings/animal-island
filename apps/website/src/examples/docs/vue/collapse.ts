/**
 * Collapse 组件的文档示例。
 *
 * 由 Examples.ts 拆分而来，只负责 collapse 一个组件的形态展示。
 */

import { defineComponent, h, type VNode } from 'vue';
import { Collapse } from '@animal-island/vue';
import { lbl } from './shared';

export default defineComponent({
  name: 'CollapseExample',
  setup() {
    return () => [
        lbl('基础用法'),
        h(Collapse, { question: '什么是 Animal Island？', answer: '一套手绘风格的四框架组件库。' }),
        lbl('defaultExpanded'),
        h(Collapse, { question: '默认展开', answer: '这条默认是展开的。', defaultExpanded: true }),
        lbl('disabled'),
        h(Collapse, { question: '禁用', answer: '禁用时点击不切换。', disabled: true }),
      ];
  },
});

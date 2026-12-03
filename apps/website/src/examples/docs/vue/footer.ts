/**
 * Footer 组件的文档示例。
 *
 * 由 Examples.ts 拆分而来，只负责 footer 一个组件的形态展示。
 */

import { defineComponent, h, type VNode } from 'vue';
import { Footer } from '@animal-island/vue';
import { lbl } from './shared';

export default defineComponent({
  name: 'FooterExample',
  setup() {
    return () => [
        lbl('默认文案'),
        h(Footer),
        lbl('自定义文字与年份'),
        h(Footer, { text: '保留所有权利。', year: 2024 }),
        lbl('自定义样式'),
        h(Footer, { text: '保留所有权利。', year: 2024, style: { padding: '16px', borderRadius: '12px' } }),
      ];
  },
});

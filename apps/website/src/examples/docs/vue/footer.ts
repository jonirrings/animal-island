/**
 * Footer 组件的文档示例。
 *
 * 段落顺序对齐参考站 animal-island-ui/demo/components/Footer：
 * 默认 → 自定义文案 → 自定义年份 / 样式。
 */

import { defineComponent, h, type VNode } from 'vue';
import { Footer } from '@animal-island/vue';
import { lbl } from './shared';

export default defineComponent({
  name: 'FooterExample',
  setup() {
    return (): VNode[] => [
      lbl('默认（© 当前年份 All Rights Reserved.）'),
      h(Footer),
      lbl('自定义文案'),
      h(Footer, { text: 'Pocket Projects Inc.' }),
      lbl('自定义年份 / 样式'),
      h(Footer, { text: 'Acme Ltd.', year: 2020, style: { background: '#f7f3ea', borderRadius: '8px' } }),
    ];
  },
});

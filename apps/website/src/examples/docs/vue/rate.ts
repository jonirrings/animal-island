/**
 * Rate 组件的文档示例。
 *
 * 由 Examples.ts 拆分而来，只负责 rate 一个组件的形态展示。
 */
import { Rate } from '@animal-island/vue';
import { defineComponent, h } from 'vue';

import { lbl, r } from './shared';

export default defineComponent({
  name: 'RateExample',
  setup() {
    return () => [
      lbl('基础用法（点击星星评分）'),
      h(Rate, { defaultValue: 3 }),
      lbl('size 尺寸'),
      r(
        h(Rate, { size: 'small', defaultValue: 2 }),
        h(Rate, { size: 'middle', defaultValue: 3 }),
        h(Rate, { size: 'large', defaultValue: 4 }),
      ),
      lbl('count 自定义星星数量'),
      h(Rate, { count: 10, defaultValue: 6 }),
      lbl('只读（展示已有评分）'),
      h(Rate, { defaultValue: 4, readonly: true }),
      lbl('allowClear=false 再次点击同一颗不清空'),
      h(Rate, { defaultValue: 3, allowClear: false }),
    ];
  },
});

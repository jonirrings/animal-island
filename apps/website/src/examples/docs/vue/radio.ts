/**
 * Radio 组件的文档示例。
 *
 * 由 Examples.ts 拆分而来，只负责 radio 一个组件的形态展示。
 */
import { Radio } from '@animal-island/vue';
import { defineComponent, h } from 'vue';

import { lbl, r } from './shared';

const options = [
  { label: '薄荷岛', value: 'mint' },
  { label: '蜜桃岛', value: 'peach' },
  { label: '珊瑚岛', value: 'coral' },
];

const withDisabled = [
  { label: '可选', value: 'a' },
  { label: '禁用项', value: 'b', disabled: true },
  { label: '可选', value: 'c' },
];

export default defineComponent({
  name: 'RadioExample',
  setup() {
    return () => [
      lbl('水平排列（方向键切换）'),
      h(Radio, { options, defaultValue: 'mint' }),
      lbl('size 尺寸'),
      h(Radio, { options, size: 'small', defaultValue: 'mint' }),
      h(Radio, { options, size: 'middle', defaultValue: 'peach' }),
      h(Radio, { options, size: 'large', defaultValue: 'coral' }),
      lbl('direction=vertical'),
      h(Radio, { options, direction: 'vertical', defaultValue: 'peach' }),
      lbl('选项级禁用 / 组级禁用'),
      r(
        h(Radio, { options: withDisabled, defaultValue: 'a' }),
        h(Radio, { options, disabled: true, defaultValue: 'mint' }),
      ),
    ];
  },
});

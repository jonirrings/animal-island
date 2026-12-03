/**
 * Checkbox 组件的文档示例。
 *
 * 由 Examples.ts 拆分而来，只负责 checkbox 一个组件的形态展示。
 */
import { Checkbox } from '@animal-island/vue';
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
  name: 'CheckboxExample',
  setup() {
    return () => [
      lbl('基础用法（受控）'),
      h(Checkbox, { options, value: ['mint'] }),
      lbl('size 尺寸'),
      h(Checkbox, { options, size: 'small', defaultValue: ['mint'] }),
      h(Checkbox, { options, size: 'middle', defaultValue: ['mint', 'peach'] }),
      h(Checkbox, { options, size: 'large', defaultValue: ['coral'] }),
      lbl('direction=vertical'),
      h(Checkbox, { options, direction: 'vertical', defaultValue: ['mint'] }),
      lbl('选项级禁用 / 组级禁用'),
      r(
        h(Checkbox, { options: withDisabled, defaultValue: ['a'] }),
        h(Checkbox, { options, disabled: true }),
      ),
    ];
  },
});

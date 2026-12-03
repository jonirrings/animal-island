/**
 * Switch 组件的文档示例。
 *
 * 由 Examples.ts 拆分而来，只负责 switch 一个组件的形态展示。
 */
import { Switch } from '@animal-island/vue';
import { defineComponent, h } from 'vue';

import { lbl, r } from './shared';

export default defineComponent({
  name: 'SwitchExample',
  setup() {
    return () => [
      lbl('基础用法'),
      r(
        h(Switch, { 'aria-label': '基础开关' }),
        h(Switch, { 'aria-label': '默认打开', defaultChecked: true }),
      ),
      lbl('size 尺寸（default / small）'),
      r(
        h(Switch, { 'aria-label': '默认尺寸', defaultChecked: true }),
        h(Switch, { 'aria-label': '小尺寸', size: 'small', defaultChecked: true }),
      ),
      lbl('checkedChildren / unCheckedChildren'),
      h(Switch, {
        'aria-label': '带文案',
        checkedChildren: '开',
        unCheckedChildren: '关',
        defaultChecked: true,
      }),
      lbl('disabled / loading'),
      r(
        h(Switch, { 'aria-label': '禁用', disabled: true, defaultChecked: true }),
        h(Switch, { 'aria-label': '加载中', loading: true }),
      ),
    ];
  },
});

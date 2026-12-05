/**
 * Switch 组件的文档示例。
 *
 * 段落顺序对齐参考站 animal-island-ui/demo/components/Switch：
 * 基础用法（受控 + ON / OFF）→ checkedChildren / unCheckedChildren → size → disabled / loading。
 */
import { Switch } from '@animal-island/vue';
import { defineComponent, h, ref, type VNode } from 'vue';

import { lbl, r } from './shared';

export default defineComponent({
  name: 'SwitchExample',
  setup() {
    const checked = ref(false);

    return (): VNode[] => [
      lbl('基础用法（受控）'),
      r(
        h(Switch, {
          ariaLabel: '基础开关',
          checked: checked.value,
          onChange: (value: boolean) => {
            checked.value = value;
          },
        }),
        h('span', { style: { fontSize: '13px' } }, checked.value ? 'ON' : 'OFF'),
      ),
      lbl('checkedChildren / unCheckedChildren 自定义文案'),
      r(
        h(Switch, {
          ariaLabel: '带文案（开）',
          checkedChildren: '开',
          unCheckedChildren: '关',
          defaultChecked: true,
        }),
        h(Switch, { ariaLabel: '带文案（关）', checkedChildren: '开', unCheckedChildren: '关' }),
      ),
      lbl('size 尺寸（default / small）'),
      r(
        h(Switch, { ariaLabel: '默认尺寸', defaultChecked: true }),
        h(Switch, { ariaLabel: '小尺寸', size: 'small', defaultChecked: true }),
      ),
      lbl('disabled / loading 状态'),
      r(
        h(Switch, { ariaLabel: '禁用', disabled: true }),
        h(Switch, { ariaLabel: '加载中', loading: true, defaultChecked: true }),
      ),
    ];
  },
});

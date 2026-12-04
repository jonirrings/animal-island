/**
 * TimePicker 组件的文档示例。
 *
 * 对应参考站 animal-island-ui/demo 的 TimePicker 页面：默认三列、format 控制两列、
 * 步进、清除、校验状态与尺寸。
 */

import { defineComponent, h, ref, type VNode } from 'vue';
import { TimePicker } from '@animal-island/vue';
import { lbl } from './shared';

const fieldStyle = {
  display: 'flex',
  flexDirection: 'column',
  gap: '14px',
  width: '260px',
} as const;

export default defineComponent({
  name: 'TimePickerExample',
  setup() {
    const open = ref(false);
    const field = (...children: VNode[]): VNode => h('div', { style: fieldStyle }, children);

    return (): VNode[] => [
      lbl('基础用法 — 时 / 分 / 秒三列，此刻与确定'),
      field(h(TimePicker, { defaultValue: '09:30:00', ariaLabel: '选择时间' })),

      lbl('format="HH:mm" — 只显示两列，面板同步收窄'),
      field(h(TimePicker, { format: 'HH:mm', placeholder: '选个时刻', ariaLabel: '选择时分' })),

      lbl('步进 — hourStep / minuteStep'),
      field(
        h(TimePicker, { hourStep: 6, minuteStep: 15, defaultValue: '12:00:00', ariaLabel: '步进选择' }),
      ),

      lbl('allowClear — 有值时显示清除按钮'),
      field(h(TimePicker, { defaultValue: '08:15:00', allowClear: true, ariaLabel: '可清除的时间' })),

      lbl('size / status — 只影响触发区'),
      field(
        h(TimePicker, { size: 'small', defaultValue: '07:00:00', ariaLabel: '小号时间' }),
        h(TimePicker, { status: 'error', defaultValue: '10:30:00', ariaLabel: '错误状态时间' }),
        h(TimePicker, { status: 'warning', defaultValue: '10:30:00', ariaLabel: '警告状态时间' }),
      ),

      lbl('受控展开 open + onOpenChange'),
      field(
        h(TimePicker, {
          open: open.value,
          'onUpdate:open': (next: boolean) => {
            open.value = next;
          },
          defaultValue: '18:45:00',
          ariaLabel: '受控展开的时间',
        }),
      ),
      h('p', { class: 'docs-preview__note' }, `面板当前${open.value ? '展开' : '收起'}`),
    ];
  },
});

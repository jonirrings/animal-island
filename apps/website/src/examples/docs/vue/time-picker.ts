/**
 * TimePicker 组件的文档示例。
 *
 * 对应参考站 animal-island-ui/demo 的 TimePicker 页面：受控 / 非受控、format 控制列数、
 * 步进、清除、三种尺寸、校验状态、禁用，以及受控展开。
 */

import { defineComponent, h, ref, type VNode } from 'vue';
import { TimePicker } from '@animal-island/vue';
import { lbl } from './shared';

const fieldStyle = { display: 'flex', flexDirection: 'column', gap: '14px', width: '260px' } as const;
const rowStyle = { display: 'flex', gap: '14px', flexWrap: 'wrap' } as const;

const note = (text: string): VNode => h('p', { class: 'docs-preview__note' }, text);

export default defineComponent({
  name: 'TimePickerExample',
  setup() {
    const value = ref<string | null>('09:30:00');
    const open = ref(false);

    const field = (...children: VNode[]): VNode => h('div', { style: fieldStyle }, children);
    const row = (...children: VNode[]): VNode => h('div', { style: rowStyle }, children);

    return (): VNode[] => [
      lbl('受控模式 — value 绑定当前值，点「确定」才提交'),
      field(
        h(TimePicker, {
          value: value.value,
          'onUpdate:value': (next: string | null) => {
            value.value = next;
          },
          ariaLabel: '选择时间',
        }),
      ),
      note(`当前值：${value.value ?? '（空）'}`),

      lbl('非受控默认值 + 自定义格式（不含秒）— format="HH:mm"'),
      field(h(TimePicker, { defaultValue: '14:30:00', format: 'HH:mm', ariaLabel: '选择时分' })),

      lbl('步进 — minuteStep 15 分钟一档，hourStep 控制小时列'),
      field(
        h(TimePicker, { minuteStep: 15, defaultValue: '09:30:00', ariaLabel: '15 分钟一档' }),
        h(TimePicker, { hourStep: 6, defaultValue: '12:00:00', ariaLabel: '6 小时一档' }),
      ),

      lbl('允许清空 — allowClear'),
      field(h(TimePicker, { defaultValue: '08:15:00', allowClear: true, ariaLabel: '可清除的时间' })),

      lbl('三种尺寸 — small / middle / large'),
      row(
        h(TimePicker, { size: 'small', defaultValue: '07:00:00', ariaLabel: '小号时间' }),
        h(TimePicker, { size: 'middle', defaultValue: '07:00:00', ariaLabel: '中号时间' }),
        h(TimePicker, { size: 'large', defaultValue: '07:00:00', ariaLabel: '大号时间' }),
      ),

      lbl('校验状态 — error / warning，只影响触发区描边'),
      row(
        h(TimePicker, { status: 'error', defaultValue: '10:30:00', ariaLabel: '错误状态时间' }),
        h(TimePicker, { status: 'warning', defaultValue: '10:30:00', ariaLabel: '警告状态时间' }),
      ),

      lbl('禁用状态 — disabled'),
      field(h(TimePicker, { disabled: true, defaultValue: '09:30:00', ariaLabel: '禁用的时间' })),

      lbl('受控展开 — open + onOpenChange'),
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
      note(`面板当前${open.value ? '展开' : '收起'}`),
    ];
  },
});

/**
 * DatePicker 组件的文档示例。
 *
 * 对应参考站 animal-island-ui/demo 的 DatePicker 页面：单日期、范围双月、
 * 月份粒度、清空与禁用。日期写死为 2026 年 6 月。
 */

import { defineComponent, h, ref, type VNode } from 'vue';
import { DatePicker, type DatePickerValue } from '@animal-island/vue';
import { lbl } from './shared';

const fieldStyle = { display: 'flex', flexDirection: 'column', gap: '14px', width: '260px' } as const;
const note = (text: string): VNode => h('p', { class: 'docs-preview__note' }, text);

export default defineComponent({
  name: 'DatePickerExample',
  setup() {
    const single = ref<DatePickerValue>('2026-06-15');
    const range = ref<DatePickerValue>(['2026-06-10', '2026-06-20']);
    const field = (...children: VNode[]) => h('div', { style: fieldStyle }, children);

    return (): VNode[] => [
      lbl('基础用法 — 点日期改待选值，点「确定」才提交'),
      field(
        h(DatePicker, {
          value: single.value,
          'onUpdate:value': (next: DatePickerValue) => {
            single.value = next;
          },
          ariaLabel: '选择日期',
        }),
      ),
      note(`当前值：${single.value ? String(single.value) : '（空）'}`),

      lbl('range — 双月面板，点两次选起止'),
      field(
        h(DatePicker, {
          range: true,
          value: range.value,
          'onUpdate:value': (next: DatePickerValue) => {
            range.value = next;
          },
          ariaLabel: '选择日期范围',
        }),
      ),
      note(`当前范围：${Array.isArray(range.value) ? range.value.join(' ~ ') : '（空）'}`),

      lbl('picker="month" — 打开就是月份面板'),
      field(h(DatePicker, { picker: 'month', defaultValue: '2026-06', ariaLabel: '选择月份' })),

      lbl('allowClear — 有值时显示清除按钮'),
      field(h(DatePicker, { allowClear: true, defaultValue: '2026-06-15', ariaLabel: '可清空的日期' })),

      lbl('size / status — 只影响触发区'),
      field(
        h(DatePicker, { size: 'small', defaultValue: '2026-06-15', ariaLabel: '小号日期' }),
        h(DatePicker, { status: 'error', defaultValue: '2026-06-15', ariaLabel: '错误状态日期' }),
      ),

      lbl('disabled'),
      field(h(DatePicker, { disabled: true, placeholder: '不可选', ariaLabel: '禁用的日期' })),
    ];
  },
});

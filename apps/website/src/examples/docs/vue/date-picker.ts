/**
 * DatePicker 组件的文档示例。
 *
 * 对应参考站 animal-island-ui/demo 的 DatePicker 页面：受控 / 非受控、自定义格式、
 * 清空 + 禁用日期、三种尺寸、校验状态、禁用、隐藏「今天」、月份粒度，以及两种范围选择。
 * 日期写死为 2026 年 6 月。
 */

import { defineComponent, h, ref, type VNode } from 'vue';
import { DatePicker, type DatePickerValue } from '@animal-island/vue';
import { lbl } from './shared';

const fieldStyle = { display: 'flex', flexDirection: 'column', gap: '14px', width: '260px' } as const;
const rowStyle = { display: 'flex', gap: '14px', flexWrap: 'wrap' } as const;

/** 周末不可选。 */
const disableWeekend = (date: Date) => date.getDay() === 0 || date.getDay() === 6;

const note = (text: string): VNode => h('p', { class: 'docs-preview__note' }, text);

export default defineComponent({
  name: 'DatePickerExample',
  setup() {
    const single = ref<DatePickerValue>('2026-06-15');
    const range = ref<DatePickerValue>(['2026-06-10', '2026-06-20']);

    const field = (...children: VNode[]): VNode => h('div', { style: fieldStyle }, children);
    const row = (...children: VNode[]): VNode => h('div', { style: rowStyle }, children);

    return (): VNode[] => [
      lbl('受控模式 — value 绑定当前值，点「确定」才提交'),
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

      lbl('非受控默认值 + 自定义格式'),
      field(
        h(DatePicker, {
          defaultValue: '2026-06-15',
          format: 'YYYY年MM月DD日',
          ariaLabel: '自定义格式的日期',
        }),
      ),

      lbl('允许清空 + 禁用日期（周末）'),
      field(
        h(DatePicker, {
          defaultValue: '2026-06-01',
          allowClear: true,
          disabledDate: disableWeekend,
          ariaLabel: '禁用周末的日期',
        }),
      ),

      lbl('三种尺寸 — small / middle / large'),
      row(
        h(DatePicker, { size: 'small', defaultValue: '2026-06-15', ariaLabel: '小号日期' }),
        h(DatePicker, { size: 'middle', defaultValue: '2026-06-15', ariaLabel: '中号日期' }),
        h(DatePicker, { size: 'large', defaultValue: '2026-06-15', ariaLabel: '大号日期' }),
      ),

      lbl('校验状态 — error / warning，只影响触发区描边'),
      row(
        h(DatePicker, { status: 'error', defaultValue: '2026-06-15', ariaLabel: '错误状态日期' }),
        h(DatePicker, { status: 'warning', defaultValue: '2026-06-15', ariaLabel: '警告状态日期' }),
      ),

      lbl('禁用状态 — disabled'),
      field(h(DatePicker, { disabled: true, defaultValue: '2026-06-15', ariaLabel: '禁用的日期' })),

      lbl('隐藏「今天」快捷按钮 — showToday=false'),
      field(h(DatePicker, { showToday: false, ariaLabel: '没有今天快捷按钮的日期' })),

      lbl('月份选择模式 — picker="month"'),
      field(h(DatePicker, { picker: 'month', defaultValue: '2026-06', ariaLabel: '选择月份' })),

      lbl('范围选择 — 开始日期 ~ 结束日期'),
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

      lbl('范围 + 清空 + 禁用周末'),
      field(
        h(DatePicker, {
          range: true,
          defaultValue: ['2026-06-01', '2026-06-15'],
          allowClear: true,
          disabledDate: disableWeekend,
          ariaLabel: '可清空并禁用周末的范围',
        }),
      ),
    ];
  },
});

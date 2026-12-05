/**
 * Calendar 组件的文档示例。
 *
 * 与参考站 animal-island-ui/demo 的 Calendar 页逐段对齐：基础事项（含跨天连续条）、受控的日期 / 面板月份、以及拖拽创建事项。
 */

import { defineComponent, h, ref, type VNode } from 'vue';
import { Calendar, type CalendarColor, type CalendarEvent } from '@animal-island/vue';
import { lbl } from './shared';

const events: CalendarEvent[] = [
  { title: '早市', start: '2026-06-03', color: 'teal' },
  { title: '出海', start: '2026-06-03', end: '2026-06-05', color: 'amber' },
  { title: '音乐会', start: '2026-06-11', end: '2026-06-13', color: 'purple' },
  { title: '集会', start: '2026-06-03' },
  { title: '演出', start: '2026-06-03' },
];

const panelStyle = { width: '100%', maxWidth: '760px' } as const;

/** 拖拽新建的事项按「事件一 / 事件二 …」依次命名，配色也循环取用。 */
const CREATED_NAMES = ['事件一', '事件二', '事件三', '事件四', '事件五'];
const CREATED_COLORS: CalendarColor[] = ['teal', 'amber', 'coral', 'green', 'purple'];
const note = (text: string): VNode => h('p', { class: 'docs-preview__note' }, text);

export default defineComponent({
  name: 'CalendarExample',
  setup() {
    const date = ref('2026-06-15');
    const panelMonth = ref('2026-06');
    const created = ref<CalendarEvent[]>([]);
    const panelBox = (...children: VNode[]) => h('div', { style: panelStyle }, children);

    return (): VNode[] => [
      lbl('基础用法 — 事项与跨天连续条'),
      panelBox(
        h(Calendar, {
          defaultValue: '2026-06-15',
          events,
          ariaLabel: '带事项的日历',
        }),
      ),

      lbl('受控模式 — value / panelValue 配合 onChange / onPanelChange'),
      panelBox(
        h(Calendar, {
          value: date.value,
          panelValue: panelMonth.value,
          onChange: (next: string) => {
            date.value = next;
          },
          onPanelChange: (month: string) => {
            panelMonth.value = month;
          },
          ariaLabel: '受控日历',
        }),
      ),
      note(`当前选中：${date.value}，面板月份：${panelMonth.value}`),

      lbl('draggableEvents — 按住日期格拖到另一格创建事项'),
      panelBox(
        h(Calendar, {
          defaultPanelValue: '2026-06-01',
          defaultValue: '2026-06-15',
          events: [...events, ...created.value],
          draggableEvents: true,
          onEventCreate: (start: string, end: string) => {
            const index = created.value.length;
            created.value = [
              ...created.value,
              {
                title: CREATED_NAMES[index % CREATED_NAMES.length]!,
                start,
                end,
                color: CREATED_COLORS[index % CREATED_COLORS.length]!,
              },
            ];
          },
          ariaLabel: '可拖拽的日历',
        }),
      ),
      note(
        created.value.length > 0
          ? `已创建 ${created.value.length} 条：${created.value
              .map((item) => `${item.title}（${item.start} ~ ${item.end}）`)
              .join('，')}`
          : '在网格里按住左键横向拖一段试试',
      ),
    ];
  },
});

/**
 * Calendar 组件的文档示例。
 *
 * 对应参考站 animal-island-ui/demo 的 Calendar 页面：月网格、跨天事项条与
 * 拖拽创建。事项与面板月份都写死为 2026 年 6 月。
 */

import { defineComponent, h, ref, type VNode } from 'vue';
import { Calendar, type CalendarEvent } from '@animal-island/vue';
import { lbl } from './shared';

const events: CalendarEvent[] = [
  { title: '早市', start: '2026-06-03', color: 'teal' },
  { title: '出海', start: '2026-06-03', end: '2026-06-05', color: 'amber' },
  { title: '音乐会', start: '2026-06-11', end: '2026-06-13', color: 'purple' },
  { title: '集会', start: '2026-06-03' },
  { title: '演出', start: '2026-06-03' },
];

const panelStyle = { width: '100%', maxWidth: '760px' } as const;
const note = (text: string): VNode => h('p', { class: 'docs-preview__note' }, text);

export default defineComponent({
  name: 'CalendarExample',
  setup() {
    const date = ref('2026-06-15');
    const created = ref('');
    const panel = (...children: VNode[]) => h('div', { style: panelStyle }, children);

    return (): VNode[] => [
      lbl('基础用法 — 点选日期，方向键移动光标，PageUp / PageDown 翻月'),
      panel(
        h(Calendar, {
          defaultValue: '2026-06-15',
          onChange: (next: string) => {
            date.value = next;
          },
          ariaLabel: '岛屿日历',
        }),
      ),
      note(`选中：${date.value}`),

      lbl('events — 跨天事项按周切段；同一天超过两条折叠为 +N'),
      panel(
        h(Calendar, {
          defaultPanelValue: '2026-06-01',
          defaultValue: '2026-06-15',
          events,
          ariaLabel: '带事项的日历',
        }),
      ),

      lbl('draggableEvents — 按住日期格拖到另一格创建事项'),
      panel(
        h(Calendar, {
          defaultPanelValue: '2026-06-01',
          defaultValue: '2026-06-15',
          events,
          draggableEvents: true,
          onEventCreate: (start: string, end: string) => {
            created.value = `${start} ~ ${end}`;
          },
          ariaLabel: '可拖拽的日历',
        }),
      ),
      note(created.value ? `刚创建：${created.value}` : '在网格里按住左键横向拖一段试试'),
    ];
  },
});

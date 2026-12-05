/**
 * Calendar 组件的文档示例。
 *
 * 与参考站 animal-island-ui/demo 的 Calendar 页逐段对齐：基础事项（含跨天连续条）、受控的日期 / 面板月份、以及拖拽创建事项。
 */

import { Calendar, type CalendarColor, type CalendarEvent } from '@animal-island/solid';
import { createMemo, createSignal } from 'solid-js';
import type { JSX } from '@solidjs/web';
import { label } from './shared';

const events: CalendarEvent[] = [
  { title: '早市', start: '2026-06-03', color: 'teal' },
  { title: '出海', start: '2026-06-03', end: '2026-06-05', color: 'amber' },
  { title: '音乐会', start: '2026-06-11', end: '2026-06-13', color: 'purple' },
  { title: '集会', start: '2026-06-03' },
  { title: '演出', start: '2026-06-03' },
];

const panelStyle = { width: '100%', 'max-width': '760px' } as const;

/** 拖拽新建的事项按「事件一 / 事件二 …」依次命名，配色也循环取用。 */
const CREATED_NAMES = ['事件一', '事件二', '事件三', '事件四', '事件五'];
const CREATED_COLORS: CalendarColor[] = ['teal', 'amber', 'coral', 'green', 'purple'];

export default function CalendarExample(): JSX.Element {
  const [date, setDate] = createSignal('2026-06-15');
  const [panel, setPanel] = createSignal('2026-06');
  const [created, setCreated] = createSignal<CalendarEvent[]>([]);
  const allEvents = createMemo(() => [...events, ...created()]);

  return (
    <>
      {label('基础用法 — 事项与跨天连续条')}
      <div style={panelStyle}>
        <Calendar defaultValue="2026-06-15" events={events} ariaLabel="带事项的日历" />
      </div>

      {label('受控模式 — value / panelValue 配合 onChange / onPanelChange')}
      <div style={panelStyle}>
        <Calendar
          value={date()}
          panelValue={panel()}
          onChange={setDate}
          onPanelChange={setPanel}
          ariaLabel="受控日历"
        />
      </div>
      <p class="docs-preview__note">
        当前选中：{date()}，面板月份：{panel()}
      </p>

      {label('draggableEvents — 按住日期格拖到另一格创建事项')}
      <div style={panelStyle}>
        <Calendar
          defaultPanelValue="2026-06-01"
          defaultValue="2026-06-15"
          events={allEvents()}
          draggableEvents
          onEventCreate={(start, end) => {
            const index = created().length;
            setCreated((prev) => [
              ...prev,
              {
                title: CREATED_NAMES[index % CREATED_NAMES.length]!,
                start,
                end,
                color: CREATED_COLORS[index % CREATED_COLORS.length]!,
              },
            ]);
          }}
          ariaLabel="可拖拽的日历"
        />
      </div>
      <p class="docs-preview__note">
        {created().length > 0
          ? `已创建 ${created().length} 条：${created()
              .map((item) => `${item.title}（${item.start} ~ ${item.end}）`)
              .join('，')}`
          : '在网格里按住左键横向拖一段试试'}
      </p>
    </>
  );
}

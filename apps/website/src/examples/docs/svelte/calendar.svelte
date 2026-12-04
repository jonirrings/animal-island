<script lang="ts">
  /**
   * Calendar 组件的文档示例。
   *
   * 对应参考站 animal-island-ui/demo 的 Calendar 页面：月网格、跨天事项条与
   * 拖拽创建。事项与面板月份都写死为 2026 年 6 月。
   */
  import {
    Calendar,
    type CalendarColor,
    type CalendarEvent,
  } from '@animal-island/svelte';

  const events: CalendarEvent[] = [
    { title: '早市', start: '2026-06-03', color: 'teal' },
    { title: '出海', start: '2026-06-03', end: '2026-06-05', color: 'amber' },
    { title: '音乐会', start: '2026-06-11', end: '2026-06-13', color: 'purple' },
    { title: '集会', start: '2026-06-03' },
    { title: '演出', start: '2026-06-03' },
  ];

  const panel = 'width:100%;max-width:760px';

  /** 拖拽新建的事项按「事件一 / 事件二 …」依次命名，配色也循环取用。 */
  const CREATED_NAMES = ['事件一', '事件二', '事件三', '事件四', '事件五'];
  const CREATED_COLORS: CalendarColor[] = ['teal', 'amber', 'coral', 'green', 'purple'];

  let date = $state('2026-06-15');
  let created = $state<CalendarEvent[]>([]);
  const allEvents = $derived([...events, ...created]);
</script>

<p class="docs-demo__label">基础用法 — 点选日期，方向键移动光标，PageUp / PageDown 翻月</p>
<div style={panel}>
  <Calendar defaultValue="2026-06-15" onChange={(next) => (date = next)} ariaLabel="岛屿日历" />
</div>
<p class="docs-preview__note">选中：{date}</p>

<p class="docs-demo__label">events — 跨天事项按周切段；同一天超过两条折叠为 +N</p>
<div style={panel}>
  <Calendar
    defaultPanelValue="2026-06-01"
    defaultValue="2026-06-15"
    {events}
    ariaLabel="带事项的日历"
  />
</div>

<p class="docs-demo__label">draggableEvents — 按住日期格拖到另一格创建事项</p>
<div style={panel}>
  <Calendar
    defaultPanelValue="2026-06-01"
    defaultValue="2026-06-15"
    events={allEvents}
    draggableEvents
    onEventCreate={(start, end) => {
      const index = created.length;
      created = [
        ...created,
        {
          title: CREATED_NAMES[index % CREATED_NAMES.length]!,
          start,
          end,
          color: CREATED_COLORS[index % CREATED_COLORS.length]!,
        },
      ];
    }}
    ariaLabel="可拖拽的日历"
  />
</div>
<p class="docs-preview__note">
  {#if created.length > 0}
    {`已创建 ${created.length} 条：${created
      .map((item) => `${item.title}（${item.start} ~ ${item.end}）`)
      .join('，')}`}
  {:else}
    在网格里按住左键横向拖一段试试
  {/if}
</p>

<script lang="ts">
  import { Calendar, type CalendarEvent } from '@animal-island/svelte';

  interface Props {
    value?: string;
    panelValue?: string;
    events?: boolean;
    showEventTime?: boolean;
    draggable?: boolean;
    controlled?: boolean;
    ariaLabel?: string;
  }

  let {
    value = '2026-06-15',
    panelValue = '2026-06-01',
    events = false,
    showEventTime = true,
    draggable = false,
    controlled = false,
    ariaLabel = '日历',
  }: Props = $props();

  const fixtureEvents: CalendarEvent[] = [
    { title: '早市', start: '2026-06-03', color: 'teal' },
    { title: '出海', start: '2026-06-03', end: '2026-06-05', color: 'amber' },
    { title: '集会', start: '2026-06-03' },
    { title: '演出', start: '2026-06-03' },
    { title: '浇花', start: '2026-06-16' },
  ];

  // svelte-ignore state_referenced_locally
  let innerValue = $state(value);
</script>

<div style="padding: 40px; max-width: 760px">
  <Calendar
    value={controlled ? innerValue : undefined}
    defaultValue={value}
    defaultPanelValue={panelValue}
    events={events ? fixtureEvents : []}
    {showEventTime}
    draggableEvents={draggable}
    {ariaLabel}
    onChange={(date) => {
      innerValue = date;
      (window as unknown as { __calendarValue?: string }).__calendarValue = date;
    }}
    onPanelChange={(month) => {
      (window as unknown as { __panelMonth?: string }).__panelMonth = month;
    }}
    onEventCreate={(start, end) => {
      (window as unknown as { __eventRange?: [string, string] }).__eventRange = [start, end];
    }}
  />
</div>

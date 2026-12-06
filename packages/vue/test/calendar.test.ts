import { enableAutoUnmount, mount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vite-plus/test';
import { nextTick } from 'vue';

import { Calendar } from '../src/calendar/index.js';

enableAutoUnmount(afterEach);

const part = (name: string) => document.querySelector<HTMLElement>(`[data-part="${name}"]`);
const parts = (name: string) =>
  Array.from(document.querySelectorAll<HTMLElement>(`[data-part="${name}"]`));
const cell = (iso: string) => {
  // 无障碍名是「2026年6月22日」这种含可见数字的自然语言日期，不是 ISO。
  const [year, month, day] = iso.split('-').map(Number);
  return document.querySelector<HTMLElement>(
    `[data-part="cell"][aria-label="${year}年${month}月${day}日"]`,
  );
};

const EVENTS = [
  { title: '早市', start: '2026-06-03' },
  { title: '出海', start: '2026-06-03', end: '2026-06-05' },
  { title: '集会', start: '2026-06-03' },
  { title: '演出', start: '2026-06-03' },
];

const base = { defaultValue: '2026-06-15', defaultPanelValue: '2026-06-01' };

describe('Calendar', () => {
  it('root 是 grid，6 周 × 7 列', () => {
    mount(Calendar, { attachTo: document.body, props: base });

    // root 里还有 header / weekRow，不能是 grid；grid 在日期容器上。
    expect(part('root')!.getAttribute('role')).toBe('group');
    expect(part('grid')!.getAttribute('role')).toBe('grid');
    expect(part('week')!.getAttribute('role')).toBe('row');
    expect(part('root')!.getAttribute('aria-label')).toBe('日历');
    expect(parts('week')).toHaveLength(6);
    expect(parts('weekCell')).toHaveLength(7);
    expect(parts('cell')).toHaveLength(42);
  });

  it('头部三段式：nav → title → nav', () => {
    mount(Calendar, { attachTo: document.body, props: base });

    const header = part('header')!;
    expect([...header.children].map((c) => c.getAttribute('data-part'))).toEqual([
      'nav',
      'title',
      'nav',
    ]);
    expect(header.querySelectorAll('[data-part="nav"]')).toHaveLength(2);
    expect(part('prevYear')!.getAttribute('aria-label')).toBe('上一年');
    expect(part('nextYear')!.getAttribute('aria-label')).toBe('下一年');
    expect(part('today')!.textContent!.trim()).toBe('今天');
  });

  it('上一年 / 下一年按 12 个月翻页', async () => {
    mount(Calendar, { attachTo: document.body, props: base });

    await part('nextYear')!.click();
    await nextTick();
    expect(part('title')!.textContent).toBe('2027年6月');
    await part('prevYear')!.click();
    await nextTick();
    await part('prevYear')!.click();
    await nextTick();
    expect(part('title')!.textContent).toBe('2025年6月');
  });

  it('头部图标来自图标包，不是文字字符', () => {
    mount(Calendar, { attachTo: document.body, props: base });

    // 标题的月历与四个翻页按钮里的标记都应是内联 SVG；
    // 换成「‹ › « »」这类字符时 textContent 会非空，这条会红。
    expect(part('title')!.querySelector('svg')).not.toBeNull();
    for (const name of ['prevYear', 'prev', 'next', 'nextYear'] as const) {
      const button = part(name)!;
      expect(button.querySelector('svg')).not.toBeNull();
      expect(button.textContent!.trim()).toBe('');
    }
  });

  it('网格起点是当月 1 日所在周的周日', () => {
    mount(Calendar, { attachTo: document.body, props: base });
    expect(parts('cell')[0]!.getAttribute('aria-label')).toBe('2026年5月31日');
    expect(parts('cell')[0]!.hasAttribute('data-outside')).toBe(true);
  });

  it('选中日期带 data-selected，只有一格进入 Tab 序列', () => {
    mount(Calendar, { attachTo: document.body, props: base });
    expect(document.querySelectorAll('[data-part="cell"][data-selected]')).toHaveLength(1);
    expect(document.querySelectorAll('[data-part="cell"][tabindex="0"]')).toHaveLength(1);
  });

  it('点选日期触发 onChange', async () => {
    const seen: string[] = [];
    mount(Calendar, { attachTo: document.body, props: { ...base, onChange: (date: string) => seen.push(date) } });

    await cell('2026-06-22')!.click();
    await nextTick();
    expect(seen).toEqual(['2026-06-22']);
  });

  it('翻月更新标题并回调 onPanelChange', async () => {
    const months: string[] = [];
    mount(Calendar, { attachTo: document.body, props: { ...base, onPanelChange: (month: string) => months.push(month) } });

    expect(part('title')!.textContent).toBe('2026年6月');
    await part('next')!.click();
    await nextTick();

    expect(part('title')!.textContent).toBe('2026年7月');
    expect(months).toEqual(['2026-07']);
  });

  it('事项按周切段，超过两行的折叠为 +N', () => {
    mount(Calendar, { attachTo: document.body, props: { ...base, events: EVENTS } });

    expect(parts('event')).toHaveLength(2);
    expect(parts('event')[0]!.textContent).toContain('早市');
    expect(parts('event')[1]!.textContent).toContain('出海');
    expect(parts('overflow')).toHaveLength(1);
    expect(parts('overflow')[0]!.textContent).toBe('+2');
    expect(parts('overflow')[0]!.getAttribute('aria-label')).toBe('还有 2 条');
  });

  it('跨天事项只有首段显示时间', () => {
    mount(Calendar, {
      attachTo: document.body,
      props: { ...base, events: [{ title: '出海', start: '2026-06-05', end: '2026-06-10' }] },
    });

    const segments = parts('event');
    expect(segments).toHaveLength(2);
    expect(segments[0]!.hasAttribute('data-continues-to')).toBe(true);
    expect(segments[1]!.hasAttribute('data-continues-from')).toBe(true);
    expect(parts('eventTime')).toHaveLength(1);
  });

  it('键盘翻月后焦点留在网格内', async () => {
    mount(Calendar, { attachTo: document.body, props: base });
    const first = document.querySelector<HTMLElement>('[data-part="cell"][tabindex="0"]')!;
    first.focus();
    expect(document.activeElement).toBe(first);

    first.dispatchEvent(new KeyboardEvent('keydown', { key: 'PageDown', bubbles: true }));
    await nextTick();
    await nextTick();

    expect(part('title')!.textContent).toBe('2026年7月');
    expect(document.activeElement?.getAttribute('data-part')).toBe('cell');
    expect(document.activeElement?.getAttribute('aria-label')).toBe('2026年7月15日');
  });

  it('非法日期被跳过', () => {
    mount(Calendar, {
      attachTo: document.body,
      props: { ...base, events: [{ title: '不存在的日子', start: '2026-02-30' }] },
    });
    expect(parts('event')).toHaveLength(0);
  });
});

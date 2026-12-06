import { fireEvent, render } from '@testing-library/svelte';
import { tick } from 'svelte';
import { afterEach, describe, expect, it } from 'vite-plus/test';

import { DatePicker } from '../src/date-picker/index.js';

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

const mountPicker = (props: Record<string, unknown> = {}) => render(DatePicker, { props });

describe('DatePicker', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('closed 时是 combobox，显示占位文案，无面板', () => {
    mountPicker();

    const trigger = part('trigger')!;
    expect(trigger.getAttribute('role')).toBe('combobox');
    expect(trigger.getAttribute('aria-haspopup')).toBe('dialog');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(part('value')!.textContent).toBe('请选择日期');
    expect(part('value')!.hasAttribute('data-placeholder')).toBe(true);
    expect(part('root')!.getAttribute('data-state')).toBe('closed');
    expect(part('root')!.className).toBe('animal-date-picker animal-date-picker--middle');
    expect(part('panel')).toBeNull();
  });

  it('已有值时按 format 回填', () => {
    mountPicker({ defaultValue: '2026-06-15' });
    expect(part('value')!.textContent).toBe('2026-06-15');
    expect(part('value')!.hasAttribute('data-placeholder')).toBe(false);
  });

  it('展开后渲染 42 格，网格起点是当月 1 日所在周的周日', async () => {
    mountPicker({ defaultValue: '2026-06-15' });
    await fireEvent.click(part('trigger')!);
    await tick();

    expect(part('panel')!.getAttribute('role')).toBe('dialog');
    expect(parts('cell')).toHaveLength(42);
    expect(parts('weekCell')).toHaveLength(7);
    expect(parts('cell')[0]!.getAttribute('aria-label')).toBe('2026年5月31日');
    expect(parts('cell')[0]!.hasAttribute('data-outside')).toBe(true);
    expect(parts('cell')[1]!.getAttribute('aria-label')).toBe('2026年6月1日');
  });

  it('点选只改待选值，点确定才提交', async () => {
    const seen: unknown[] = [];
    mountPicker({ defaultValue: '2026-06-15', onChange: (next: unknown) => seen.push(next) });
    await fireEvent.click(part('trigger')!);
    await tick();

    await fireEvent.click(cell('2026-06-20')!);
    await tick();
    expect(seen).toHaveLength(0);
    expect(
      document.querySelector('[data-part="cell"][data-selected]')!.getAttribute('aria-label'),
    ).toBe('2026年6月20日');

    await fireEvent.click(part('confirm')!);
    await tick();
    expect(seen).toEqual(['2026-06-20']);
    expect(part('panel')).toBeNull();
  });

  it('范围模式渲染两个 body，已有范围带端点与中间段', async () => {
    mountPicker({ range: true, defaultValue: ['2026-06-10', '2026-06-20'] });
    await fireEvent.click(part('trigger')!);
    await tick();

    expect(parts('body')).toHaveLength(2);
    expect(parts('cell')).toHaveLength(84);
    expect(part('value')!.textContent).toBe('2026-06-10 ~ 2026-06-20');
    expect(document.querySelectorAll('[data-part="cell"][data-range-start]')).toHaveLength(1);
    expect(document.querySelectorAll('[data-part="cell"][data-range-end]')).toHaveLength(1);
    expect(document.querySelectorAll('[data-part="cell"][data-in-range]')).toHaveLength(9);
  });

  it('picker=month 打开就是月份面板', async () => {
    mountPicker({ picker: 'month', defaultValue: '2026-06' });
    expect(part('value')!.textContent).toBe('2026-06');

    await fireEvent.click(part('trigger')!);
    await tick();
    expect(parts('panelCell')).toHaveLength(12);
    expect(parts('cell')).toHaveLength(0);
  });

  it('disabled 时不展开', async () => {
    mountPicker({ disabled: true });
    expect(part('root')!.hasAttribute('data-disabled')).toBe(true);
    expect(part('trigger')!.getAttribute('tabindex')).toBe('-1');

    await fireEvent.click(part('trigger')!);
    await tick();
    expect(part('panel')).toBeNull();
  });

  it('allowClear 清空并回调 null', async () => {
    const seen: unknown[] = [];
    mountPicker({
      allowClear: true,
      defaultValue: '2026-06-15',
      onChange: (next: unknown) => seen.push(next),
    });

    const clear = part('clear')!;
    expect(clear.getAttribute('aria-label')).toBe('清除日期');
    await fireEvent.click(clear);
    await tick();

    expect(seen).toEqual([null]);
    expect(part('value')!.textContent).toBe('请选择日期');
  });
});

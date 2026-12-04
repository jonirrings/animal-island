import { describe, expect, it } from 'vite-plus/test';

import {
  CALENDAR_CELLS,
  addDays,
  addMonths,
  advanceRangeClick,
  createDate,
  dayNumber,
  formatDateValue,
  fromDayNumber,
  gridStartOf,
  isBetweenDay,
  layoutCalendarEvents,
  monthMatrix,
  normalizeRange,
  parseDateValue,
  resolveDragRange,
  resolveRangeCell,
  sameDay,
  toDayValue,
  toMonthValue,
  weekdayLabels,
  yearGrid,
} from '../src/calendar.js';

describe('日期序号的往返', () => {
  it('同一日历日往返一致，不受时间部分影响', () => {
    const date = createDate(2026, 5, 8);
    expect(sameDay(fromDayNumber(dayNumber(date)), date)).toBe(true);
  });

  it('跨月与跨年累加', () => {
    expect(toDayValue(addDays(createDate(2026, 0, 31), 1))).toBe('2026-02-01');
    expect(toDayValue(addDays(createDate(2026, 11, 31), 1))).toBe('2027-01-01');
    expect(toDayValue(addDays(createDate(2026, 0, 1), -1))).toBe('2025-12-31');
  });

  it('加月份时收敛到月末', () => {
    expect(toDayValue(addMonths(createDate(2026, 0, 31), 1))).toBe('2026-02-28');
    expect(toDayValue(addMonths(createDate(2024, 0, 31), 1))).toBe('2024-02-29');
    expect(toDayValue(addMonths(createDate(2026, 4, 15), -1))).toBe('2026-04-15');
  });
});

describe('parseDateValue', () => {
  it('接受 YYYY-MM-DD 与 YYYY-M-D', () => {
    expect(toDayValue(parseDateValue('2026-06-08')!)).toBe('2026-06-08');
    expect(toDayValue(parseDateValue('2026-6-8')!)).toBe('2026-06-08');
  });

  it('拒绝越界日期，而不是进位', () => {
    expect(parseDateValue('2026-02-30')).toBeNull();
    expect(parseDateValue('2026-13-01')).toBeNull();
    expect(parseDateValue('2026-00-10')).toBeNull();
    expect(parseDateValue('2026-04-31')).toBeNull();
  });

  it('接受闰日，拒绝平年 2 月 29', () => {
    expect(toDayValue(parseDateValue('2024-02-29')!)).toBe('2024-02-29');
    expect(parseDateValue('2023-02-29')).toBeNull();
  });

  it('拒绝非日期文本与空值', () => {
    for (const input of ['', null, undefined, 'today', '2026', '2026-06', 'abc-06-08']) {
      expect(parseDateValue(input)).toBeNull();
    }
  });

  it('monthOnly 只接受年月，并归到 1 日', () => {
    expect(toMonthValue(parseDateValue('2026-06', { monthOnly: true })!)).toBe('2026-06');
    expect(toDayValue(parseDateValue('2026-6', { monthOnly: true })!)).toBe('2026-06-01');
    expect(parseDateValue('2026-06-08', { monthOnly: true })).toBeNull();
  });
});

describe('monthMatrix', () => {
  it('固定 42 格，周日起始', () => {
    const cells = monthMatrix(createDate(2026, 5, 8));
    expect(cells).toHaveLength(CALENDAR_CELLS);
    expect(cells[0]!.date.getDay()).toBe(0);
    expect(cells[41]!.date.getDay()).toBe(6);
  });

  it('首格是本月 1 日所在周的周日，并标记上下月补齐格', () => {
    // 2026-06-01 是周一，因此首格是 5-31（周日），并且属于上月。
    const cells = monthMatrix(createDate(2026, 5, 1));
    expect(cells[0]!.key).toBe('2026-05-31');
    expect(cells[0]!.outside).toBe(true);
    expect(cells[1]!.key).toBe('2026-06-01');
    expect(cells[1]!.outside).toBe(false);
    expect(cells.filter((cell) => !cell.outside)).toHaveLength(30);
  });

  it('网格起点与 gridStartOf 一致', () => {
    const view = createDate(2026, 1, 15);
    expect(monthMatrix(view)[0]!.key).toBe(toDayValue(gridStartOf(view)));
  });
});

describe('范围归一与高亮', () => {
  it('两端颠倒时交换', () => {
    const range = normalizeRange(createDate(2026, 5, 20), createDate(2026, 5, 10));
    expect(toDayValue(range.start)).toBe('2026-06-10');
    expect(toDayValue(range.end)).toBe('2026-06-20');
  });

  it('已选范围给出端点与中间段', () => {
    const start = createDate(2026, 5, 10);
    const end = createDate(2026, 5, 20);
    const selection = { rangeStart: null, rangeEnd: null, hover: null };

    expect(resolveRangeCell(start, selection, { start, end })).toEqual({
      isStart: true,
      isEnd: false,
      inRange: false,
    });
    expect(resolveRangeCell(end, selection, { start, end }).isEnd).toBe(true);
    expect(resolveRangeCell(createDate(2026, 5, 15), selection, { start, end }).inRange).toBe(true);
    expect(resolveRangeCell(createDate(2026, 5, 21), selection, { start, end }).inRange).toBe(
      false,
    );
  });

  it('进行中的选择优先于已选范围，并支持反向悬停预览', () => {
    const rangeStart = createDate(2026, 5, 15);
    const hover = createDate(2026, 5, 10);
    const selected = { start: createDate(2026, 0, 1), end: createDate(2026, 0, 2) };

    // 悬停到起点之前：悬停日成为预览起点。
    expect(
      resolveRangeCell(createDate(2026, 5, 10), { rangeStart, rangeEnd: null, hover }, selected)
        .isStart,
    ).toBe(true);
    expect(
      resolveRangeCell(createDate(2026, 5, 15), { rangeStart, rangeEnd: null, hover }, selected)
        .isEnd,
    ).toBe(true);
    // 已选范围不再参与。
    expect(
      resolveRangeCell(createDate(2026, 0, 1), { rangeStart, rangeEnd: null, hover }, selected)
        .inRange,
    ).toBe(false);
  });

  it('点击推进：起点 → 终点 → 重新开始', () => {
    const first = advanceRangeClick({ rangeStart: null, rangeEnd: null }, createDate(2026, 5, 10));
    expect(toDayValue(first.rangeStart!)).toBe('2026-06-10');
    expect(first.complete).toBe(false);

    const second = advanceRangeClick(first, createDate(2026, 5, 20));
    expect(toDayValue(second.rangeEnd!)).toBe('2026-06-20');
    expect(second.complete).toBe(true);

    const third = advanceRangeClick(second, createDate(2026, 6, 1));
    expect(toDayValue(third.rangeStart!)).toBe('2026-07-01');
    expect(third.rangeEnd).toBeNull();
  });

  it('第二次点击早于起点时改以它为起点', () => {
    const result = advanceRangeClick(
      { rangeStart: createDate(2026, 5, 20), rangeEnd: null },
      createDate(2026, 5, 10),
    );
    expect(toDayValue(result.rangeStart!)).toBe('2026-06-10');
    expect(result.rangeEnd).toBeNull();
  });
});

describe('layoutCalendarEvents', () => {
  // 2026-06-01 是周一，因此 6 月的网格起点是 5-31（周日）。
  const gridStart = gridStartOf(createDate(2026, 5, 1));

  it('单日事项落在对应格子的第一行', () => {
    const { segments } = layoutCalendarEvents([{ start: '2026-06-03' }], gridStart);
    expect(segments).toHaveLength(1);
    expect(segments[0]).toMatchObject({ row: 0, span: 1, continuesFrom: false, continuesTo: false });
    // 6-03 是周三：网格下标 3（5-31 为 0）。
    expect(segments[0]!.firstIndex).toBe(3);
  });

  it('同一格的两条事项各占一行，顺序即输入顺序', () => {
    const { segments } = layoutCalendarEvents(
      [{ start: '2026-06-03' }, { start: '2026-06-03' }],
      gridStart,
    );
    expect(segments.map((segment) => segment.row)).toEqual([0, 1]);
  });

  it('同一天超过上限的事项折叠为 overflow', () => {
    const { segments, overflow } = layoutCalendarEvents(
      [{ start: '2026-06-03' }, { start: '2026-06-03' }, { start: '2026-06-03' }],
      gridStart,
    );
    expect(segments).toHaveLength(2);
    expect(overflow[3]).toBe(1);
  });

  it('跨天事项按周切段，续接段不再显示起始时间', () => {
    // 6-05（周五）到 6-10（下周三）：第一周铺 5-05 到 6 列，第二周从 0 列续接。
    const { segments } = layoutCalendarEvents([{ start: '2026-06-05', end: '2026-06-10' }], gridStart);
    expect(segments).toHaveLength(2);

    const [first, second] = segments;
    expect(first).toMatchObject({ column: 5, span: 2, continuesFrom: false, continuesTo: true });
    expect(second).toMatchObject({ column: 0, span: 4, continuesFrom: true, continuesTo: false });
  });

  it('跨三周的事项各周都有片段', () => {
    const { segments } = layoutCalendarEvents([{ start: '2026-06-03', end: '2026-06-20' }], gridStart);
    expect(segments).toHaveLength(3);
    expect(segments.map((segment) => segment.span)).toEqual([4, 7, 7]);
  });

  it('非法日期被跳过，不影响其它事项', () => {
    const { segments } = layoutCalendarEvents(
      [{ start: '2026-02-30' }, { start: '2026-06-03' }],
      gridStart,
    );
    expect(segments).toHaveLength(1);
    expect(segments[0]!.eventIndex).toBe(1);
  });

  it('结束早于开始时视为单日', () => {
    const { segments } = layoutCalendarEvents([{ start: '2026-06-05', end: '2026-06-01' }], gridStart);
    expect(segments[0]).toMatchObject({ span: 1, continuesFrom: false });
  });

  it('溢出的跨天段整段计入每一格的 overflow', () => {
    const { overflow } = layoutCalendarEvents(
      [
        { start: '2026-06-03', end: '2026-06-04' },
        { start: '2026-06-03', end: '2026-06-04' },
        { start: '2026-06-03', end: '2026-06-04' },
      ],
      gridStart,
    );
    expect(overflow.slice(3, 5)).toEqual([1, 1]);
  });
});

describe('拖拽区间', () => {
  it('方向不限，结果总是闭区间且起点在前', () => {
    expect(resolveDragRange(createDate(2026, 5, 10), createDate(2026, 5, 14))).toEqual({
      start: '2026-06-10',
      end: '2026-06-14',
    });
    expect(resolveDragRange(createDate(2026, 5, 14), createDate(2026, 5, 10))).toEqual({
      start: '2026-06-10',
      end: '2026-06-14',
    });
  });
});

describe('格式化与标签', () => {
  it('复用 Time 的 token 表', () => {
    const date = createDate(2026, 5, 8);
    expect(formatDateValue(date, 'YYYY-MM-DD')).toBe('2026-06-08');
    expect(formatDateValue(date, 'YYYY年M月D日')).toBe('2026年6月8日');
    expect(formatDateValue(date, '[YYYY]')).toBe('YYYY');
  });

  it('星期与月份标签按语言给出', () => {
    expect(weekdayLabels('zh-cn')).toHaveLength(7);
    expect(weekdayLabels('en')).toHaveLength(7);
    expect(weekdayLabels('zh-cn')[0]).toBe('日');
  });

  it('年份面板是 12 个连续年份，按 12 对齐', () => {
    expect(yearGrid(createDate(2026, 5, 8))[0]).toBe(2016);
    expect(yearGrid(createDate(2026, 5, 8))).toHaveLength(12);
  });
});

describe('isBetweenDay', () => {
  it('端点为开区间', () => {
    const start = createDate(2026, 5, 10);
    const end = createDate(2026, 5, 20);
    expect(isBetweenDay(start, start, end)).toBe(false);
    expect(isBetweenDay(end, start, end)).toBe(false);
    expect(isBetweenDay(createDate(2026, 5, 11), start, end)).toBe(true);
  });
});

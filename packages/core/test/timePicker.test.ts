import { describe, expect, it } from 'vite-plus/test';

import {
  TIME_PICKER_ITEM_HEIGHT,
  computeTimePanelPlacement,
  formatTimeValue,
  hasSecondsToken,
  parseTimeValue,
  timeListScrollTop,
  timePartOptions,
  toTimeValue,
} from '../src/timePicker.js';

describe('parseTimeValue', () => {
  it('接受 H:m / HH:mm / HH:mm:ss', () => {
    expect(parseTimeValue('9:5')).toEqual({ h: 9, m: 5, s: 0 });
    expect(parseTimeValue('09:05')).toEqual({ h: 9, m: 5, s: 0 });
    expect(parseTimeValue('23:59:59')).toEqual({ h: 23, m: 59, s: 59 });
    expect(parseTimeValue(' 08:30:15 ')).toEqual({ h: 8, m: 30, s: 15 });
  });

  it('越界值返回 null，不宽松进位', () => {
    expect(parseTimeValue('24:00:00')).toBeNull();
    expect(parseTimeValue('09:60:00')).toBeNull();
    expect(parseTimeValue('09:00:60')).toBeNull();
  });

  it('格式不符与空值返回 null', () => {
    expect(parseTimeValue('')).toBeNull();
    expect(parseTimeValue(null)).toBeNull();
    expect(parseTimeValue(undefined)).toBeNull();
    expect(parseTimeValue('9')).toBeNull();
    expect(parseTimeValue('9:')).toBeNull();
    expect(parseTimeValue('09:00:00:00')).toBeNull();
    expect(parseTimeValue('abc')).toBeNull();
  });
});

describe('toTimeValue', () => {
  it('总是补零到 HH:mm:ss', () => {
    expect(toTimeValue({ h: 9, m: 5, s: 0 })).toBe('09:05:00');
    expect(toTimeValue({ h: 0, m: 0, s: 0 })).toBe('00:00:00');
    expect(toTimeValue({ h: 23, m: 59, s: 59 })).toBe('23:59:59');
  });

  it('与 parseTimeValue 往返一致', () => {
    const input = '07:08:09';
    expect(toTimeValue(parseTimeValue(input)!)).toBe(input);
  });
});

describe('formatTimeValue', () => {
  it('默认格式输出 HH:mm:ss', () => {
    expect(formatTimeValue({ h: 9, m: 5, s: 3 }, 'HH:mm:ss')).toBe('09:05:03');
  });

  it('支持 H / h / A / 字面量', () => {
    expect(formatTimeValue({ h: 9, m: 5, s: 0 }, 'H:mm')).toBe('9:05');
    expect(formatTimeValue({ h: 0, m: 30, s: 0 }, 'h:mm A')).toBe('12:30 AM');
    expect(formatTimeValue({ h: 15, m: 0, s: 0 }, 'h A')).toBe('3 PM');
    expect(formatTimeValue({ h: 9, m: 5, s: 0 }, '[at] HH:mm')).toBe('at 09:05');
  });
});

describe('hasSecondsToken', () => {
  it('识别裸 ss', () => {
    expect(hasSecondsToken('HH:mm:ss')).toBe(true);
    expect(hasSecondsToken('HH:mm')).toBe(false);
    expect(hasSecondsToken('HH:mm s')).toBe(false);
  });

  it('转义里的 ss 不算', () => {
    expect(hasSecondsToken('[ss] HH:mm')).toBe(false);
    expect(hasSecondsToken('HH:mm:[ss]')).toBe(false);
  });
});

describe('timePartOptions', () => {
  it('默认每秒每小时', () => {
    const options = timePartOptions('HH:mm:ss');
    expect(options.hours).toHaveLength(24);
    expect(options.minutes).toHaveLength(60);
    expect(options.seconds).toHaveLength(60);
    expect(options.hours[0]).toBe(0);
    expect(options.minutes[59]).toBe(59);
  });

  it('format 不含 ss 时秒列为空', () => {
    expect(timePartOptions('HH:mm').seconds).toEqual([]);
  });

  it('按步进过滤', () => {
    const options = timePartOptions('HH:mm:ss', { hours: 6, minutes: 15, seconds: 10 });
    expect(options.hours).toEqual([0, 6, 12, 18]);
    expect(options.minutes).toEqual([0, 15, 30, 45]);
    expect(options.seconds).toEqual([0, 10, 20, 30, 40, 50]);
  });

  it('步进 <= 0 按 1 处理', () => {
    expect(timePartOptions('HH:mm', { hours: 0 }).hours).toHaveLength(24);
    expect(timePartOptions('HH:mm', { hours: -5 }).hours).toHaveLength(24);
  });
});

describe('timeListScrollTop', () => {
  it('把选中项滚到列表中央', () => {
    // 列表高 152，项高 38：第 9 项的中心对齐列表中心。
    const top = timeListScrollTop(9, 1, 152);
    expect(top).toBe(9 * TIME_PICKER_ITEM_HEIGHT - 152 / 2 + TIME_PICKER_ITEM_HEIGHT / 2);
  });

  it('按步进换算索引', () => {
    expect(timeListScrollTop(30, 15, 152)).toBe(
      2 * TIME_PICKER_ITEM_HEIGHT - 152 / 2 + TIME_PICKER_ITEM_HEIGHT / 2,
    );
  });

  it('结果不小于 0', () => {
    expect(timeListScrollTop(0, 1, 400)).toBe(0);
  });
});

describe('computeTimePanelPlacement', () => {
  const trigger = (top: number, bottom: number, left = 100, right = 300) => ({
    top,
    bottom,
    left,
    right,
  });

  it('下方放得下时向下、左对齐', () => {
    expect(
      computeTimePanelPlacement({
        trigger: trigger(100, 140),
        viewport: { width: 1000, height: 900 },
        panelWidth: 248,
      }),
    ).toEqual({ side: 'below', align: 'start' });
  });

  it('下方放不下且上方更宽裕时向上', () => {
    expect(
      computeTimePanelPlacement({
        trigger: trigger(700, 740),
        viewport: { width: 1000, height: 800 },
        panelWidth: 248,
      }).side,
    ).toBe('above');
  });

  it('下方放不下但上方也没更多空间时保持向下', () => {
    // 下方 40、上方 60：上方更大 → 向上；这里构造上方更小的情况：下方 60、上方 20。
    expect(
      computeTimePanelPlacement({
        trigger: trigger(20, 740),
        viewport: { width: 1000, height: 800 },
        panelWidth: 248,
      }).side,
    ).toBe('below');
  });

  it('右侧放不下时右对齐', () => {
    expect(
      computeTimePanelPlacement({
        trigger: trigger(100, 140, 800, 980),
        viewport: { width: 1000, height: 900 },
        panelWidth: 248,
      }).align,
    ).toBe('end');
  });

  it('自定义面板高度参与判断', () => {
    expect(
      computeTimePanelPlacement({
        trigger: trigger(400, 440),
        viewport: { width: 1000, height: 800 },
        panelWidth: 248,
        panelHeight: 100,
      }).side,
    ).toBe('below');
  });
});

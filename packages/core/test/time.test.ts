import { describe, expect, it } from 'vite-plus/test';

import {
  TIME_PLACEHOLDER,
  defaultTimeDateFormat,
  formatTime,
  resolveTimeParts,
} from '../src/time.js';

/** 本地时间构造，避免测试机时区影响 getHours / getDay。 */
const monday = new Date(2026, 5, 8, 9, 30, 5);

describe('formatTime', () => {
  it('支持年月日的长短 token', () => {
    expect(formatTime(monday, 'YYYY/MM/DD', 'en')).toBe('2026/06/08');
    expect(formatTime(monday, 'YY-M-D', 'en')).toBe('26-6-8');
  });

  it('英文月份与星期名字', () => {
    expect(formatTime(monday, 'MMMM MMM', 'en')).toBe('June Jun');
    expect(formatTime(monday, 'dddd ddd dd d', 'en')).toBe('Monday Mon Mo 1');
  });

  it('中文月份与星期名字', () => {
    expect(formatTime(monday, 'MMMM MMM M月D日', 'zh-cn')).toBe('六月 6月 6月8日');
    expect(formatTime(monday, 'dddd ddd dd', 'zh-cn')).toBe('星期一 周一 一');
  });

  it('时分秒与 12 小时制', () => {
    expect(formatTime(monday, 'HH:mm:ss', 'en')).toBe('09:30:05');
    expect(formatTime(monday, 'h:mm A', 'en')).toBe('9:30 AM');
    const afternoon = new Date(2026, 5, 8, 13, 5, 0);
    expect(formatTime(afternoon, 'hh:mm a', 'en')).toBe('01:05 pm');
  });

  it('午夜与正午的 12 小时制', () => {
    expect(formatTime(new Date(2026, 5, 8, 0, 0), 'h A', 'en')).toBe('12 AM');
    expect(formatTime(new Date(2026, 5, 8, 12, 0), 'h A', 'en')).toBe('12 PM');
  });

  it('方括号里的内容按字面输出', () => {
    expect(formatTime(monday, '[第]D[天]', 'zh-cn')).toBe('第8天');
    expect(formatTime(monday, '[YYYY]', 'en')).toBe('YYYY');
  });

  it('未识别的字符原样保留', () => {
    expect(formatTime(monday, 'YYYY年M月D日 星期', 'zh-cn')).toBe('2026年6月8日 星期');
  });
});

describe('defaultTimeDateFormat', () => {
  it('按语言给出习惯写法', () => {
    expect(defaultTimeDateFormat('en')).toBe('MMM D');
    expect(defaultTimeDateFormat('zh-cn')).toBe('M月D日');
  });
});

describe('resolveTimeParts', () => {
  it('拆出小时、分钟、星期与月日', () => {
    expect(resolveTimeParts(monday)).toEqual({
      hour: '09',
      minute: '30',
      weekday: 'Monday',
      monthDay: 'Jun 8',
    });
  });

  it('locale 与两个格式 prop 生效', () => {
    expect(
      resolveTimeParts(monday, {
        locale: 'zh-cn',
        weekdayFormat: 'ddd',
        dateFormat: 'YYYY年M月D日',
      }),
    ).toEqual({
      hour: '09',
      minute: '30',
      weekday: '周一',
      monthDay: '2026年6月8日',
    });
  });

  it('null 返回占位串', () => {
    expect(resolveTimeParts(null)).toEqual(TIME_PLACEHOLDER);
    expect(TIME_PLACEHOLDER.hour).toBe('--');
  });
});

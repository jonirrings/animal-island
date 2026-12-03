import { describe, expect, it } from 'vite-plus/test';

import {
  avatarTextScale,
  fitsSquare,
  iconCycles,
  normalizeThumbSize,
  toNumeric,
} from '../src/text.js';

describe('toNumeric', () => {
  it('数字原样返回', () => {
    expect(toNumeric(0)).toBe(0);
    expect(toNumeric(100)).toBe(100);
  });

  it('纯数字字符串转成数字', () => {
    expect(toNumeric('12')).toBe(12);
    expect(toNumeric(' 7 ')).toBe(7);
  });

  it('空内容与非数字字符串返回 null', () => {
    expect(toNumeric('')).toBeNull();
    expect(toNumeric('   ')).toBeNull();
    expect(toNumeric('99+')).toBeNull();
    expect(toNumeric('热更')).toBeNull();
  });

  it('非字符串 / 数字的节点返回 null', () => {
    expect(toNumeric(null)).toBeNull();
    expect(toNumeric(undefined)).toBeNull();
    expect(toNumeric({})).toBeNull();
  });
});

describe('fitsSquare', () => {
  it('1–2 位半角内容放得下', () => {
    expect(fitsSquare('1')).toBe(true);
    expect(fitsSquare('99')).toBe(true);
    expect(fitsSquare(7)).toBe(true);
  });

  it('3 位以上回退为胶囊', () => {
    expect(fitsSquare('100')).toBe(false);
    expect(fitsSquare('99+')).toBe(false);
    expect(fitsSquare(1000)).toBe(false);
  });

  it('两格全角字放不下', () => {
    expect(fitsSquare('热更')).toBe(false);
    expect(fitsSquare('壹贰')).toBe(false);
  });

  it('单个全角字仍然放得下', () => {
    expect(fitsSquare('热')).toBe(true);
  });

  it('空内容与节点内容放不下', () => {
    expect(fitsSquare('')).toBe(false);
    expect(fitsSquare('   ')).toBe(false);
    expect(fitsSquare(null)).toBe(false);
    expect(fitsSquare({})).toBe(false);
  });

  it('maxLength 可调', () => {
    expect(fitsSquare('100', 3)).toBe(true);
  });
});

describe('iconCycles', () => {
  it('按容器宽度算出循环次数', () => {
    expect(iconCycles(120, 24, 8)).toBe(3);
    expect(iconCycles(96, 24, 8)).toBe(3);
  });

  it('不足一个周期时至少返回 1', () => {
    expect(iconCycles(10, 24, 8)).toBe(1);
    expect(iconCycles(0, 24, 8)).toBe(1);
  });

  it('周期为 0 或非法时不除零', () => {
    expect(iconCycles(120, 0, 0)).toBe(1);
    expect(iconCycles(Number.NaN, 24, 8)).toBe(1);
  });
});

describe('normalizeThumbSize', () => {
  it('正常值原样返回', () => {
    expect(normalizeThumbSize(6)).toBe(6);
    expect(normalizeThumbSize(0)).toBe(0);
  });

  it('缺省时回退默认值', () => {
    expect(normalizeThumbSize(undefined)).toBe(8);
    expect(normalizeThumbSize(undefined, 10)).toBe(10);
  });

  it('负数按 0，非有限数回退默认值', () => {
    expect(normalizeThumbSize(-3)).toBe(0);
    expect(normalizeThumbSize(Number.NaN)).toBe(8);
    expect(normalizeThumbSize(Number.POSITIVE_INFINITY)).toBe(8);
  });
});

describe('avatarTextScale', () => {
  it('文字放得下时不缩放', () => {
    expect(avatarTextScale(20, 40, 4)).toBe(1);
  });

  it('文字超宽时按可用宽度等比缩小', () => {
    // 可用 40 - 8 = 32，文字 64 → 0.5
    expect(avatarTextScale(64, 40, 4)).toBe(0.5);
  });

  it('边界条件返回 1', () => {
    expect(avatarTextScale(0, 40, 4)).toBe(1);
    expect(avatarTextScale(Number.NaN, 40, 4)).toBe(1);
    expect(avatarTextScale(20, 10, 8)).toBe(1);
  });
});

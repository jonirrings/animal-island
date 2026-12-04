import { describe, expect, it } from 'vite-plus/test';

import {
  clampPage,
  digitsOnly,
  fillTemplate,
  paginationItems,
  paginationPageCount,
} from '../src/pagination.js';

describe('paginationPageCount', () => {
  it('向上取整，至少一页', () => {
    expect(paginationPageCount(50, 10)).toBe(5);
    expect(paginationPageCount(51, 10)).toBe(6);
    expect(paginationPageCount(0, 10)).toBe(1);
  });

  it('负数总量按 0 处理', () => {
    expect(paginationPageCount(-10, 10)).toBe(1);
  });

  it('pageSize 非正数兜底为 1', () => {
    expect(paginationPageCount(5, 0)).toBe(5);
    expect(paginationPageCount(5, -1)).toBe(5);
  });
});

describe('clampPage', () => {
  it('收敛到合法范围', () => {
    expect(clampPage(0, 5)).toBe(1);
    expect(clampPage(9, 5)).toBe(5);
    expect(clampPage(3, 5)).toBe(3);
  });

  it('小数截断，非有限数回到第一页', () => {
    expect(clampPage(2.9, 5)).toBe(2);
    expect(clampPage(Number.NaN, 5)).toBe(1);
    expect(clampPage(Number.POSITIVE_INFINITY, 5)).toBe(1);
  });
});

describe('paginationItems', () => {
  it('七页及以内全部展开', () => {
    expect(paginationItems(1, 1)).toEqual([1]);
    expect(paginationItems(4, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it('靠前时只有右侧省略号', () => {
    expect(paginationItems(1, 10)).toEqual([1, 2, 3, 'ellipsis-right', 10]);
    expect(paginationItems(3, 10)).toEqual([1, 2, 3, 4, 'ellipsis-right', 10]);
  });

  it('中间时两侧都有省略号', () => {
    expect(paginationItems(5, 10)).toEqual([
      1,
      'ellipsis-left',
      4,
      5,
      6,
      'ellipsis-right',
      10,
    ]);
  });

  it('靠后时只有左侧省略号', () => {
    expect(paginationItems(10, 10)).toEqual([1, 'ellipsis-left', 9, 10]);
    expect(paginationItems(8, 10)).toEqual([1, 'ellipsis-left', 7, 8, 9, 10]);
  });
});

describe('digitsOnly', () => {
  it('只保留数字', () => {
    expect(digitsOnly('12a3')).toBe('123');
    expect(digitsOnly('-1')).toBe('1');
    expect(digitsOnly('abc')).toBe('');
  });
});

describe('fillTemplate', () => {
  it('替换已知占位符，重复出现全部替换', () => {
    expect(fillTemplate('共 {total} 条', { total: 123 })).toBe('共 123 条');
    expect(fillTemplate('每页 {size} 条，{size} 条/页', { size: 20 })).toBe(
      '每页 20 条，20 条/页',
    );
  });

  it('未知占位符原样保留', () => {
    expect(fillTemplate('{unknown}', {})).toBe('{unknown}');
  });
});

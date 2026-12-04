import { describe, expect, it } from 'vite-plus/test';

import {
  filterSelectOptions,
  moveSelectActive,
  resolveSelectActive,
  type SelectOption,
} from '../src/select.js';

const options: SelectOption[] = [
  { key: 'a', label: '苹果' },
  { key: 'b', label: 'Banana' },
  { key: 'c', label: '樱桃' },
];

describe('filterSelectOptions', () => {
  it('没有查询词时返回同一个数组引用', () => {
    expect(filterSelectOptions(options, null)).toBe(options);
    expect(filterSelectOptions(options, '')).toBe(options);
  });

  it('默认按 label 子串匹配，忽略大小写', () => {
    expect(filterSelectOptions(options, 'ban').map((o) => o.key)).toEqual(['b']);
    expect(filterSelectOptions(options, '樱').map((o) => o.key)).toEqual(['c']);
  });

  it('接受自定义匹配函数', () => {
    const result = filterSelectOptions(options, 'B', (query, option) =>
      option.key.startsWith(query.toLowerCase()),
    );
    expect(result.map((o) => o.key)).toEqual(['b']);
  });
});

describe('moveSelectActive', () => {
  it('首尾循环', () => {
    expect(moveSelectActive(options, 'a', 1)).toBe('b');
    expect(moveSelectActive(options, 'c', 1)).toBe('a');
    expect(moveSelectActive(options, 'a', -1)).toBe('c');
  });

  it('没有高亮时向下取第一项、向上取最后一项', () => {
    expect(moveSelectActive(options, null, 1)).toBe('a');
    expect(moveSelectActive(options, null, -1)).toBe('c');
    expect(moveSelectActive(options, 'missing', 1)).toBe('a');
  });

  it('空列表返回 null', () => {
    expect(moveSelectActive([], null, 1)).toBeNull();
  });
});

describe('resolveSelectActive', () => {
  it('保留仍然可见的旧高亮', () => {
    expect(resolveSelectActive(options, 'b', 'a')).toBe('b');
  });

  it('旧高亮不在列表里时落到当前选中项', () => {
    expect(resolveSelectActive(options, 'gone', 'c')).toBe('c');
  });

  it('都没有时落到第一项，空列表为 null', () => {
    expect(resolveSelectActive(options, null, 'nope')).toBe('a');
    expect(resolveSelectActive([], null, 'nope')).toBeNull();
  });
});

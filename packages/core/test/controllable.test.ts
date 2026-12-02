import { describe, expect, it, vi } from 'vite-plus/test';

import {
  emitChange,
  isControlled,
  resolveValue,
  toggleValue,
} from '../src/controllable.js';

describe('isControlled', () => {
  it('undefined 表示非受控', () => {
    expect(isControlled(undefined)).toBe(false);
  });

  it('false / 0 / null 都是受控值', () => {
    expect(isControlled(false)).toBe(true);
    expect(isControlled(0)).toBe(true);
    expect(isControlled(null)).toBe(true);
  });
});

describe('resolveValue', () => {
  it('受控时用外部值', () => {
    expect(resolveValue(false, true)).toBe(false);
  });

  it('非受控时用内部值', () => {
    expect(resolveValue(undefined, true)).toBe(true);
  });
});

describe('emitChange', () => {
  it('把值与变更原因一起传给处理器', () => {
    const handler = vi.fn();
    expect(emitChange(true, handler)).toBe(true);
    expect(handler).toHaveBeenCalledWith(true, { reason: 'user' });
  });

  it('没有处理器时也返回新值', () => {
    expect(emitChange('next', undefined, 'api')).toBe('next');
  });

  it('可以指定变更原因', () => {
    const handler = vi.fn();
    emitChange(1, handler, 'controlled');
    expect(handler).toHaveBeenCalledWith(1, { reason: 'controlled' });
  });
});

describe('toggleValue', () => {
  it('取反', () => {
    expect(toggleValue(false)).toBe(true);
    expect(toggleValue(true)).toBe(false);
  });
});

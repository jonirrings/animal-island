import { describe, expect, it } from 'vite-plus/test';

import { createScrollLock } from '../src/scrollLock.js';

function fakeBody(overflow = ''): HTMLElement {
  return { style: { overflow } } as HTMLElement;
}

describe('createScrollLock', () => {
  it('第一次 lock 写入 hidden，并记住原值', () => {
    const body = fakeBody('scroll');
    const lock = createScrollLock(() => body);

    lock.lock();
    expect(body.style.overflow).toBe('hidden');
    expect(lock.locked).toBe(true);
  });

  it('嵌套 lock 只恢复一次，且写回原值而不是空串', () => {
    const body = fakeBody('auto');
    const lock = createScrollLock(() => body);

    lock.lock();
    lock.lock();
    lock.unlock();
    expect(body.style.overflow).toBe('hidden');

    lock.unlock();
    expect(body.style.overflow).toBe('auto');
    expect(lock.locked).toBe(false);
  });

  it('多余的 unlock 不改变状态', () => {
    const body = fakeBody('');
    const lock = createScrollLock(() => body);

    lock.unlock();
    expect(body.style.overflow).toBe('');
    expect(lock.locked).toBe(false);
  });

  it('没有 body 时仍然计数，避免 SSR 下提前恢复', () => {
    let body: HTMLElement | null = null;
    const lock = createScrollLock(() => body);

    lock.lock();
    expect(lock.locked).toBe(true);

    body = fakeBody('');
    lock.unlock();
    expect(lock.locked).toBe(false);
  });

  it('恢复时未变化的值不会被清空', () => {
    const body = fakeBody('hidden');
    const lock = createScrollLock(() => body);

    lock.lock();
    lock.unlock();
    // 进入前就是 hidden，恢复后仍是 hidden。
    expect(body.style.overflow).toBe('hidden');
  });
});

import { describe, expect, it, vi } from 'vite-plus/test';

import {
  NOTIFICATION_DEFAULT_DURATION,
  NOTIFICATION_POSITIONS,
  createNotificationStore,
  notificationPlacement,
  notificationPositionClass,
} from '../src/notification.js';

/** 手工调度：测试里推进时间不依赖真实定时器。 */
function createHarness() {
  const timers = new Map<number, { callback: () => void; due: number }>();
  let now = 0;
  let seq = 0;

  const store = createNotificationStore({
    now: () => now,
    schedule: (callback, ms) => {
      seq += 1;
      timers.set(seq, { callback, due: now + ms });
      return seq;
    },
    cancel: (handle) => {
      timers.delete(handle as number);
    },
  });

  const advance = (ms: number) => {
    now += ms;
    for (const [id, timer] of [...timers].sort((a, b) => a[1].due - b[1].due)) {
      if (timer.due <= now) {
        timers.delete(id);
        timer.callback();
      }
    }
  };

  return { store, advance, timers };
}

describe('notificationPlacement / notificationPositionClass', () => {
  it('上三组归 top，下三组归 bottom', () => {
    expect(notificationPlacement('top')).toBe('top');
    expect(notificationPlacement('topLeft')).toBe('top');
    expect(notificationPlacement('topRight')).toBe('top');
    expect(notificationPlacement('bottom')).toBe('bottom');
    expect(notificationPlacement('bottomLeft')).toBe('bottom');
    expect(notificationPlacement('bottomRight')).toBe('bottom');
  });

  it('位置类名是 kebab-case', () => {
    expect(notificationPositionClass('top')).toBe('top');
    expect(notificationPositionClass('topLeft')).toBe('top-left');
    expect(notificationPositionClass('bottomRight')).toBe('bottom-right');
  });

  it('六个位置都列在顺序表里', () => {
    expect([...NOTIFICATION_POSITIONS]).toEqual([
      'top',
      'topLeft',
      'topRight',
      'bottom',
      'bottomLeft',
      'bottomRight',
    ]);
  });
});

describe('createNotificationStore', () => {
  it('open 补齐默认值并返回 key', () => {
    const { store } = createHarness();
    const key = store.open({ message: '你好' });

    expect(key).toMatch(/^animal-notification-/);
    const [item] = store.getItems();
    expect(item.type).toBe('info');
    expect(item.position).toBe('top');
    expect(item.placement).toBe('top');
    expect(item.duration).toBe(NOTIFICATION_DEFAULT_DURATION);
    expect(item.leaving).toBe(false);
  });

  it('字符串参数等价于只传 message', () => {
    const { store } = createHarness();
    store.open('纯文本');
    expect(store.getItems()[0].message).toBe('纯文本');
  });

  it('方法默认类型与 config.type 的优先级', () => {
    const { store } = createHarness();
    store.open({ message: 'a' }, 'success');
    store.open({ message: 'b', type: 'error' }, 'success');

    const [first, second] = store.getItems();
    expect(first.type).toBe('success');
    // config 显式写 type 时以它为准（上游实现会覆盖成方法默认值，属于缺陷）。
    expect(second.type).toBe('error');
  });

  it('同 key 更新而不是新增，并保留位置', () => {
    const { store } = createHarness();
    store.open({ message: '旧', key: 'k', position: 'topRight' });
    store.open({ message: '新', key: 'k' });

    const items = store.getItems();
    expect(items).toHaveLength(1);
    expect(items[0].message).toBe('新');
    // 第二次没传 position，回到默认 top —— 与上游「整条替换」一致。
    expect(items[0].position).toBe('top');
  });

  it('duration 到期后进入 leaving，再过 250ms 才移除并触发 onClose', () => {
    const { store, advance } = createHarness();
    const onClose = vi.fn();
    store.open({ message: '自动', duration: 2, onClose });

    advance(1999);
    expect(store.getItems()).toHaveLength(1);
    expect(store.getItems()[0].leaving).toBe(false);

    advance(1);
    expect(store.getItems()).toHaveLength(1);
    expect(store.getItems()[0].leaving).toBe(true);
    expect(onClose).not.toHaveBeenCalled();

    advance(250);
    expect(store.getItems()).toHaveLength(0);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('duration=0 不自动关闭', () => {
    const { store, advance } = createHarness();
    store.open({ message: '常驻', duration: 0 });

    advance(60_000);
    expect(store.getItems()).toHaveLength(1);
    expect(store.getItems()[0].leaving).toBe(false);
  });

  it('dismiss 幂等：重复调用不会二次排程', () => {
    const { store, advance, timers } = createHarness();
    store.open({ message: 'x', duration: 0 });

    store.dismiss('animal-notification-1');
    const pending = timers.size;
    store.dismiss('animal-notification-1');

    expect(timers.size).toBe(pending);
    advance(250);
    expect(store.getItems()).toHaveLength(0);
  });

  it('destroy(key) 立即移除并触发 onClose', () => {
    const { store } = createHarness();
    const onClose = vi.fn();
    store.open({ message: 'x', key: 'k', duration: 0, onClose });

    store.destroy('k');
    expect(store.getItems()).toHaveLength(0);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('destroy() 清空全部，每条都收到 onClose', () => {
    const { store } = createHarness();
    const first = vi.fn();
    const second = vi.fn();
    store.open({ message: 'a', duration: 0, onClose: first });
    store.open({ message: 'b', duration: 0, onClose: second });

    store.destroy();
    expect(store.getItems()).toHaveLength(0);
    expect(first).toHaveBeenCalledTimes(1);
    expect(second).toHaveBeenCalledTimes(1);
  });

  it('destroy 不存在的 key 是空操作', () => {
    const { store } = createHarness();
    store.open({ message: 'x', duration: 0 });

    store.destroy('nope');
    expect(store.getItems()).toHaveLength(1);
  });

  it('先移除再触发 onClose（调用方在 onClose 里查到的 DOM 已是移除后）', () => {
    const { store } = createHarness();
    let seen: readonly unknown[] | null = null;
    store.open({
      message: 'x',
      duration: 0,
      onClose: () => {
        seen = store.getItems();
      },
    });

    store.destroy('animal-notification-1');
    expect(seen).toEqual([]);
  });

  it('订阅者收到变化；没有变化时快照引用不变', () => {
    const { store } = createHarness();
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);

    const before = store.getItems();
    expect(store.getItems()).toBe(before);

    store.open({ message: 'x', duration: 0 });
    expect(listener).toHaveBeenCalledTimes(1);
    expect(store.getItems()).not.toBe(before);

    unsubscribe();
    store.destroy();
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('onOpen 每次 open 都调用（宿主用它做幂等挂载）', () => {
    const onOpen = vi.fn();
    const store = createNotificationStore({ onOpen, schedule: () => 0, cancel: () => {} });

    store.open({ message: 'a' });
    store.open({ message: 'b' });
    expect(onOpen).toHaveBeenCalledTimes(2);
  });

  it('reset 清空但不触发 onClose', () => {
    const { store } = createHarness();
    const onClose = vi.fn();
    store.open({ message: 'x', duration: 0, onClose });

    store.reset();
    expect(store.getItems()).toHaveLength(0);
    expect(onClose).not.toHaveBeenCalled();
  });

  it('自定义默认时长', () => {
    const store = createNotificationStore({ defaultDuration: 10, schedule: () => 0, cancel: () => {} });
    store.open({ message: 'x' });
    expect(store.getItems()[0].duration).toBe(10);
  });
});

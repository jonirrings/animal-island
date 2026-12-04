import { act } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';

import { Notification, resetNotificationHost } from '../src/notification/index.js';

const part = (name: string) =>
  document.querySelector<HTMLElement>(`[data-part="${name}"]`);
const parts = (name: string) =>
  Array.from(document.querySelectorAll<HTMLElement>(`[data-part="${name}"]`));

/** 命令式调用会触发模块级 store 的订阅，必须包在 act 里。 */
const run = (callback: () => void) => {
  act(() => callback());
};

const advance = (ms: number) => {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
};

describe('Notification', () => {
  afterEach(() => {
    act(() => resetNotificationHost());
    vi.useRealTimers();
  });

  it('首次 open 自动挂载宿主并渲染一条通知', () => {
    vi.useFakeTimers();
    expect(document.querySelector('[data-animal-notification-host]')).toBeNull();

    run(() => Notification.success({ message: '保存成功' }));

    const host = document.querySelector('[data-animal-notification-host]')!;
    expect(host.className).toBe('animal-notification-host');
    expect(part('root')).not.toBeNull();
    expect(part('title')!.textContent).toBe('保存成功');
  });

  it('四种类型输出各自的修饰符与默认图标', () => {
    vi.useFakeTimers();
    run(() => {
      Notification.success({ message: 's', duration: 0 });
      Notification.info({ message: 'i', duration: 0 });
      Notification.warning({ message: 'w', duration: 0 });
      Notification.error({ message: 'e', duration: 0 });
    });

    const roots = parts('root');
    expect(roots.map((el) => el.className.split(' ')[1])).toEqual([
      'animal-notification--success',
      'animal-notification--info',
      'animal-notification--warning',
      'animal-notification--error',
    ]);
    // 默认图标是内联 SVG，形状来自 core。
    expect(parts('icon')[0].querySelector('svg')).not.toBeNull();
    expect(parts('icon')[0].querySelector('svg')!.getAttribute('aria-hidden')).toBe('true');
  });

  it('按 position 分组，容器类名是 kebab-case', () => {
    vi.useFakeTimers();
    run(() => {
      Notification.info({ message: 'a', position: 'topLeft', duration: 0 });
      Notification.info({ message: 'b', position: 'bottomRight', duration: 0 });
    });

    const containers = parts('container');
    expect(containers).toHaveLength(2);
    expect(containers[0].className).toBe(
      'animal-notification__container animal-notification__container--top-left',
    );
    expect(containers[1].className).toBe(
      'animal-notification__container animal-notification__container--bottom-right',
    );
  });

  it('同一位置的多个通知共用一个容器，并保持插入顺序', () => {
    vi.useFakeTimers();
    run(() => {
      Notification.info({ message: '第一条', duration: 0 });
      Notification.info({ message: '第二条', duration: 0 });
    });

    expect(parts('container')).toHaveLength(1);
    expect(parts('title').map((el) => el.textContent)).toEqual(['第一条', '第二条']);
  });

  it('description、btn 与自定义图标', () => {
    vi.useFakeTimers();
    run(() =>
      Notification.info({
        message: '带正文',
        description: '这里是说明',
        btn: <button type="button">撤销</button>,
        icon: <span data-testid="custom-icon">!</span>,
        duration: 0,
      }),
    );

    expect(part('description')!.textContent).toBe('这里是说明');
    expect(part('actions')!.textContent).toBe('撤销');
    expect(document.querySelector('[data-testid="custom-icon"]')).not.toBeNull();
    // 自定义图标时不再渲染默认 SVG。
    expect(part('icon')!.querySelector('svg')).toBeNull();
  });

  it('没有 description 与 btn 时不渲染空容器', () => {
    vi.useFakeTimers();
    run(() => Notification.info({ message: '只有标题', duration: 0 }));

    expect(part('description')).toBeNull();
    expect(part('actions')).toBeNull();
  });

  it('关闭按钮进入 leaving，250ms 后才移除并触发 onClose', () => {
    vi.useFakeTimers();
    const onClose = vi.fn();
    run(() => Notification.info({ message: 'x', duration: 0, onClose }));

    const close = part('close')!;
    expect(close.getAttribute('aria-label')).toBe('关闭');
    expect(close.tagName).toBe('BUTTON');

    run(() => close.click());
    expect(part('root')!.hasAttribute('data-leaving')).toBe(true);
    expect(onClose).not.toHaveBeenCalled();

    advance(250);
    expect(part('root')).toBeNull();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('duration 到期后自动关闭', () => {
    vi.useFakeTimers();
    const onClose = vi.fn();
    run(() => Notification.info({ message: '自动', duration: 2, onClose }));

    advance(1999);
    expect(part('root')!.hasAttribute('data-leaving')).toBe(false);

    advance(1);
    expect(part('root')!.hasAttribute('data-leaving')).toBe(true);

    advance(250);
    expect(part('root')).toBeNull();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('duration=0 不自动关闭', () => {
    vi.useFakeTimers();
    run(() => Notification.info({ message: '常驻', duration: 0 }));

    advance(60_000);
    expect(part('root')).not.toBeNull();
  });

  it('destroy(key) 移除指定的一条，destroy() 清空全部', () => {
    vi.useFakeTimers();
    const first = vi.fn();
    const second = vi.fn();
    run(() => {
      Notification.info({ message: 'a', key: 'a', duration: 0, onClose: first });
      Notification.info({ message: 'b', key: 'b', duration: 0, onClose: second });
    });

    run(() => Notification.destroy('a'));
    expect(parts('title').map((el) => el.textContent)).toEqual(['b']);
    expect(first).toHaveBeenCalledTimes(1);
    expect(second).not.toHaveBeenCalled();

    run(() => Notification.destroy());
    expect(part('root')).toBeNull();
    expect(second).toHaveBeenCalledTimes(1);
  });

  it('同 key 再次 open 会更新内容而不是新增', () => {
    vi.useFakeTimers();
    run(() => Notification.info({ message: '旧', key: 'k', duration: 0 }));
    run(() => Notification.success({ message: '新', key: 'k', duration: 0 }));

    expect(parts('root')).toHaveLength(1);
    expect(part('title')!.textContent).toBe('新');
    expect(part('root')!.className).toContain('animal-notification--success');
  });

  it('字符串参数等价于只传 message', () => {
    vi.useFakeTimers();
    run(() => Notification.open('纯文本'));

    expect(part('title')!.textContent).toBe('纯文本');
    expect(part('root')!.className).toContain('animal-notification--info');
  });

  it('config.type 优先于方法默认值', () => {
    vi.useFakeTimers();
    run(() => Notification.success({ message: 'x', type: 'error', duration: 0 }));

    expect(part('root')!.className).toContain('animal-notification--error');
  });

  it('角色与实时播报：error 用 alert + assertive，其余 status + polite', () => {
    vi.useFakeTimers();
    run(() => {
      Notification.error({ message: 'e', duration: 0 });
      Notification.info({ message: 'i', duration: 0 });
    });

    const [errorRoot, infoRoot] = parts('root');
    expect(errorRoot.getAttribute('role')).toBe('alert');
    expect(errorRoot.getAttribute('aria-live')).toBe('assertive');
    expect(infoRoot.getAttribute('role')).toBe('status');
    expect(infoRoot.getAttribute('aria-live')).toBe('polite');
    expect(infoRoot.getAttribute('aria-atomic')).toBe('true');
  });

  it('可点击通知：data-clickable、role=button、Enter 与点击都触发', () => {
    vi.useFakeTimers();
    const onClick = vi.fn();
    run(() => Notification.info({ message: '点我', duration: 0, onClick }));

    const root = part('root')!;
    expect(root.hasAttribute('data-clickable')).toBe(true);
    expect(root.getAttribute('role')).toBe('button');
    expect(root.getAttribute('tabindex')).toBe('0');

    run(() => root.click());
    expect(onClick).toHaveBeenCalledTimes(1);

    run(() => {
      root.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    });
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it('点关闭按钮不会同时触发 onClick', () => {
    vi.useFakeTimers();
    const onClick = vi.fn();
    run(() => Notification.info({ message: 'x', duration: 0, onClick }));

    run(() => part('close')!.click());
    expect(onClick).not.toHaveBeenCalled();
  });

  it('className 与 style 作用在卡片上', () => {
    vi.useFakeTimers();
    run(() =>
      Notification.info({ message: 'x', className: 'mine', style: { width: '200px' }, duration: 0 }),
    );

    const root = part('root')!;
    expect(root.className).toContain('mine');
    expect(root.style.width).toBe('200px');
  });

  it('自定义 closeIcon', () => {
    vi.useFakeTimers();
    run(() =>
      Notification.info({
        message: 'x',
        duration: 0,
        closeIcon: <span data-testid="custom-close">✕</span>,
      }),
    );

    expect(document.querySelector('[data-testid="custom-close"]')).not.toBeNull();
  });

  it('bottom 位置用对应的出场方向修饰符', () => {
    vi.useFakeTimers();
    run(() => Notification.info({ message: 'x', position: 'bottomLeft', duration: 0 }));

    expect(part('root')!.className).toContain('animal-notification--bottom');
  });
});

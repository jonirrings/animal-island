import { afterEach, describe, expect, it, vi } from 'vite-plus/test';

import { flush as solidFlush } from 'solid-js';

import { Notification, resetNotificationHost } from '../src/notification/index.js';

/**
 * 首次 open 的宿主挂载被推迟到微任务（见 ensureMounted 的注释），
 * 所以每次交互后要先跑微任务再冲刷 Solid 的更新队列。
 */
const flush = async () => {
  await Promise.resolve();
  solidFlush();
  await Promise.resolve();
  solidFlush();
};

const part = (name: string) => document.querySelector<HTMLElement>(`[data-part="${name}"]`);
const parts = (name: string) =>
  Array.from(document.querySelectorAll<HTMLElement>(`[data-part="${name}"]`));

describe('Notification', () => {
  afterEach(async () => {
    resetNotificationHost();
    await flush();
    vi.useRealTimers();
  });

  it('首次 open 自动挂载宿主并渲染一条通知', async () => {
    vi.useFakeTimers();
    expect(document.querySelector('[data-animal-notification-host]')).toBeNull();

    Notification.success({ message: '保存成功' });
    await flush();

    const host = document.querySelector('[data-animal-notification-host]')!;
    expect(host.className).toBe('animal-notification-host');
    expect(part('root')).not.toBeNull();
    expect(part('title')!.textContent!.trim()).toBe('保存成功');
  });

  it('四种类型输出各自的修饰符与默认图标', async () => {
    vi.useFakeTimers();
    Notification.success({ message: 's', duration: 0 });
    Notification.info({ message: 'i', duration: 0 });
    Notification.warning({ message: 'w', duration: 0 });
    Notification.error({ message: 'e', duration: 0 });
    await flush();

    const roots = parts('root');
    expect(roots.map((el) => el.className.split(' ')[1])).toEqual([
      'animal-notification--success',
      'animal-notification--info',
      'animal-notification--warning',
      'animal-notification--error',
    ]);
    expect(parts('icon')[0].querySelector('svg')).not.toBeNull();
  });

  it('按 position 分组，容器类名是 kebab-case', async () => {
    vi.useFakeTimers();
    Notification.info({ message: 'a', position: 'topLeft', duration: 0 });
    Notification.info({ message: 'b', position: 'bottomRight', duration: 0 });
    await flush();

    const containers = parts('container');
    expect(containers).toHaveLength(2);
    expect(containers[0].className).toBe(
      'animal-notification__container animal-notification__container--top-left',
    );
    expect(containers[1].className).toBe(
      'animal-notification__container animal-notification__container--bottom-right',
    );
  });

  it('同一位置的多个通知共用一个容器，并保持插入顺序', async () => {
    vi.useFakeTimers();
    Notification.info({ message: '第一条', duration: 0 });
    Notification.info({ message: '第二条', duration: 0 });
    await flush();

    expect(parts('container')).toHaveLength(1);
    expect(parts('title').map((el) => el.textContent!.trim())).toEqual(['第一条', '第二条']);
  });

  it('description、btn 与自定义图标', async () => {
    vi.useFakeTimers();
    Notification.info({
      message: '带正文',
      description: '这里是说明',
      btn: <button type="button">撤销</button>,
      icon: <span data-testid="custom-icon">!</span>,
      duration: 0,
    });
    await flush();

    expect(part('description')!.textContent!.trim()).toBe('这里是说明');
    expect(part('actions')!.textContent!.trim()).toBe('撤销');
    expect(document.querySelector('[data-testid="custom-icon"]')).not.toBeNull();
    expect(part('icon')!.querySelector('svg')).toBeNull();
  });

  it('没有 description 与 btn 时不渲染空容器', async () => {
    vi.useFakeTimers();
    Notification.info({ message: '只有标题', duration: 0 });
    await flush();

    expect(part('description')).toBeNull();
    expect(part('actions')).toBeNull();
  });

  it('关闭按钮进入 leaving，250ms 后才移除并触发 onClose', async () => {
    vi.useFakeTimers();
    const onClose = vi.fn();
    Notification.info({ message: 'x', duration: 0, onClose });
    await flush();

    const close = part('close')!;
    expect(close.getAttribute('aria-label')).toBe('关闭');

    close.click();
    await flush();
    expect(part('root')!.hasAttribute('data-leaving')).toBe(true);
    expect(onClose).not.toHaveBeenCalled();

    vi.advanceTimersByTime(250);
    await flush();
    expect(part('root')).toBeNull();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('duration 到期后自动关闭', async () => {
    vi.useFakeTimers();
    const onClose = vi.fn();
    Notification.info({ message: '自动', duration: 2, onClose });
    await flush();

    vi.advanceTimersByTime(1999);
    await flush();
    expect(part('root')!.hasAttribute('data-leaving')).toBe(false);

    vi.advanceTimersByTime(1);
    await flush();
    expect(part('root')!.hasAttribute('data-leaving')).toBe(true);

    vi.advanceTimersByTime(250);
    await flush();
    expect(part('root')).toBeNull();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('duration=0 不自动关闭', async () => {
    vi.useFakeTimers();
    Notification.info({ message: '常驻', duration: 0 });
    await flush();

    vi.advanceTimersByTime(60_000);
    await flush();
    expect(part('root')).not.toBeNull();
  });

  it('destroy(key) 移除指定的一条，destroy() 清空全部', async () => {
    vi.useFakeTimers();
    const first = vi.fn();
    const second = vi.fn();
    Notification.info({ message: 'a', key: 'a', duration: 0, onClose: first });
    Notification.info({ message: 'b', key: 'b', duration: 0, onClose: second });
    await flush();

    Notification.destroy('a');
    await flush();
    expect(parts('title').map((el) => el.textContent!.trim())).toEqual(['b']);
    expect(first).toHaveBeenCalledTimes(1);
    expect(second).not.toHaveBeenCalled();

    Notification.destroy();
    await flush();
    expect(part('root')).toBeNull();
    expect(second).toHaveBeenCalledTimes(1);
  });

  it('同 key 再次 open 会更新内容而不是新增', async () => {
    vi.useFakeTimers();
    Notification.info({ message: '旧', key: 'k', duration: 0 });
    await flush();
    Notification.success({ message: '新', key: 'k', duration: 0 });
    await flush();

    expect(parts('root')).toHaveLength(1);
    expect(part('title')!.textContent!.trim()).toBe('新');
    expect(part('root')!.className).toContain('animal-notification--success');
  });

  it('字符串参数等价于只传 message', async () => {
    vi.useFakeTimers();
    Notification.open('纯文本');
    await flush();

    expect(part('title')!.textContent!.trim()).toBe('纯文本');
    expect(part('root')!.className).toContain('animal-notification--info');
  });

  it('config.type 优先于方法默认值', async () => {
    vi.useFakeTimers();
    Notification.success({ message: 'x', type: 'error', duration: 0 });
    await flush();

    expect(part('root')!.className).toContain('animal-notification--error');
  });

  it('角色与实时播报：error 用 alert + assertive，其余 status + polite', async () => {
    vi.useFakeTimers();
    Notification.error({ message: 'e', duration: 0 });
    Notification.info({ message: 'i', duration: 0 });
    await flush();

    const [errorRoot, infoRoot] = parts('root');
    expect(errorRoot.getAttribute('role')).toBe('alert');
    expect(errorRoot.getAttribute('aria-live')).toBe('assertive');
    expect(infoRoot.getAttribute('role')).toBe('status');
    expect(infoRoot.getAttribute('aria-live')).toBe('polite');
    expect(infoRoot.getAttribute('aria-atomic')).toBe('true');
  });

  it('可点击通知：data-clickable、role=button、Enter 与点击都触发', async () => {
    vi.useFakeTimers();
    const onClick = vi.fn();
    Notification.info({ message: '点我', duration: 0, onClick });
    await flush();

    const root = part('root')!;
    expect(root.hasAttribute('data-clickable')).toBe(true);
    expect(root.getAttribute('role')).toBe('button');
    expect(root.getAttribute('tabindex')).toBe('0');

    root.click();
    await flush();
    expect(onClick).toHaveBeenCalledTimes(1);

    root.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    await flush();
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it('点关闭按钮不会同时触发 onClick', async () => {
    vi.useFakeTimers();
    const onClick = vi.fn();
    Notification.info({ message: 'x', duration: 0, onClick });
    await flush();

    part('close')!.click();
    await flush();
    expect(onClick).not.toHaveBeenCalled();
  });

  it('className 与 style 作用在卡片上', async () => {
    vi.useFakeTimers();
    Notification.info({ message: 'x', className: 'mine', style: { width: '200px' }, duration: 0 });
    await flush();

    const root = part('root')!;
    expect(root.className).toContain('mine');
    expect(root.style.width).toBe('200px');
  });

  it('自定义 closeIcon', async () => {
    vi.useFakeTimers();
    Notification.info({
      message: 'x',
      duration: 0,
      closeIcon: <span data-testid="custom-close">✕</span>,
    });
    await flush();

    expect(document.querySelector('[data-testid="custom-close"]')).not.toBeNull();
  });

  it('bottom 位置用对应的出场方向修饰符', async () => {
    vi.useFakeTimers();
    Notification.info({ message: 'x', position: 'bottomLeft', duration: 0 });
    await flush();

    expect(part('root')!.className).toContain('animal-notification--bottom');
  });
});

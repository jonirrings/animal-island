/**
 * Notification 的队列与计时。
 *
 * 命令式通知是四框架差异最大的组件：每次 `open()` 都要在组件树之外造一个根节点，
 * 而框架之间唯一能共享的是「有哪几条、每条什么状态、什么时候该消失」。
 * 因此队列、自动关闭计时与退场延迟都放在这里，四框架只做两件事：
 * 订阅这个 store 渲染，以及首次 open 时把宿主挂到 body。
 *
 * 退场为什么也要在这里：上游是「点 × → 播 250ms 动画 → 动画结束才移除」。
 * 若把定时器留给四份实现，React 的 effect、Vue 的 watch、Solid 的 createEffect、
 * Svelte 的 $effect 各有各的时序陷阱，最终表现为某个框架少播一次动画或多留一条通知。
 */

export type NotificationType = 'success' | 'info' | 'warning' | 'error';

export type NotificationPosition =
  | 'top'
  | 'topLeft'
  | 'topRight'
  | 'bottom'
  | 'bottomLeft'
  | 'bottomRight';

/** 出场动画的方向，由 position 推导。 */
export type NotificationPlacement = 'top' | 'bottom';

/** 渲染顺序固定，容器按这个顺序分组，避免四个框架各排一套。 */
export const NOTIFICATION_POSITIONS = [
  'top',
  'topLeft',
  'topRight',
  'bottom',
  'bottomLeft',
  'bottomRight',
] as const satisfies readonly NotificationPosition[];

/** 自动关闭的默认时长（秒）。传 0 表示不自动关闭。 */
export const NOTIFICATION_DEFAULT_DURATION = 4.5;

/** 退场动画时长；与样式里的 0.25s 对齐。 */
export const NOTIFICATION_LEAVE_MS = 250;

const PLACEMENT: Record<NotificationPosition, NotificationPlacement> = {
  top: 'top',
  topLeft: 'top',
  topRight: 'top',
  bottom: 'bottom',
  bottomLeft: 'bottom',
  bottomRight: 'bottom',
};

/** position → 出场方向。未知值按 top 处理，与上游一致。 */
export function notificationPlacement(position: NotificationPosition): NotificationPlacement {
  return PLACEMENT[position] ?? 'top';
}

/** position → 修饰符类名片段（`topLeft` → `top-left`）。 */
export function notificationPositionClass(position: NotificationPosition): string {
  return position.replace(/[A-Z]/g, (char) => `-${char.toLowerCase()}`);
}

/**
 * 默认图标的形状数据。
 *
 * 放在 core 是为了「只有一份」：四个内联 SVG 各写一遍，改一处漏三处。
 * 这里只描述形状，不产出 DOM —— 由各框架用自己语法渲染。
 */
export interface NotificationIconShape {
  kind: 'path' | 'circle';
  /** kind=path 时的路径 */
  d?: string;
  /** kind=circle 时的圆心与半径 */
  cx?: number;
  cy?: number;
  r?: number;
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  strokeLinecap?: 'round';
  strokeLinejoin?: 'round';
}

export const NOTIFICATION_ICONS: Record<NotificationType, readonly NotificationIconShape[]> = {
  success: [
    {
      kind: 'path',
      d: 'M5 12.5l4.5 4.5L19 7.5',
      fill: 'none',
      stroke: 'currentColor',
      strokeWidth: 3,
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
    },
  ],
  info: [
    { kind: 'circle', cx: 12, cy: 7, r: 1.6, fill: 'currentColor' },
    {
      kind: 'path',
      d: 'M12 11v7',
      fill: 'none',
      stroke: 'currentColor',
      strokeWidth: 3,
      strokeLinecap: 'round',
    },
  ],
  warning: [
    {
      kind: 'path',
      d: 'M12 4l9.5 16.5h-19z',
      fill: 'none',
      stroke: 'currentColor',
      strokeWidth: 2.5,
      strokeLinejoin: 'round',
    },
    {
      kind: 'path',
      d: 'M12 10v4M12 16.5v.01',
      fill: 'none',
      stroke: 'currentColor',
      strokeWidth: 2.5,
      strokeLinecap: 'round',
    },
  ],
  error: [
    {
      kind: 'path',
      d: 'M6.5 6.5l11 11M17.5 6.5l-11 11',
      fill: 'none',
      stroke: 'currentColor',
      strokeWidth: 3,
      strokeLinecap: 'round',
    },
  ],
};

export interface NotificationConfig<Node = unknown> {
  /** 标题（必填） */
  message: Node;
  /** 正文 */
  description?: Node;
  /** 自动关闭时长（秒）；0 不自动关闭 */
  duration?: number;
  /** 出现位置，默认 top */
  position?: NotificationPosition;
  /** 类型；方法的默认值（如 `success`）在未显式给出时生效 */
  type?: NotificationType;
  /** 自定义图标，优先于 type 的默认图标 */
  icon?: Node;
  /** 操作按钮，渲染在关闭按钮左侧 */
  btn?: Node;
  /** 唯一 key；同 key 再次 open 会更新现有通知而不是新增 */
  key?: string;
  /** 关闭回调（点 × / 到期 / destroy 都会触发） */
  onClose?: () => void;
  /** 点击通知本体的回调 */
  onClick?: () => void;
  /** 自定义关闭图标 */
  closeIcon?: Node;
  /** 使用方类名 */
  className?: string;
  /** 使用方内联样式；类型由各框架决定 */
  style?: unknown;
}

export interface NotificationItem<Node = unknown> extends NotificationConfig<Node> {
  key: string;
  type: NotificationType;
  position: NotificationPosition;
  placement: NotificationPlacement;
  /** 补齐后的时长（秒），不是原始 config 里可能缺失的值 */
  duration: number;
  createdAt: number;
  /** 已进入退场动画；此刻仍在 DOM 里 */
  leaving: boolean;
}

export interface NotificationStoreOptions {
  /** 默认时长（秒），默认 4.5 */
  defaultDuration?: number;
  /** 退场动画时长（毫秒），默认 250 */
  leaveDelay?: number;
  /** 时间源，测试可注入 */
  now?: () => number;
  /** 定时器，测试可注入 */
  schedule?: (callback: () => void, ms: number) => unknown;
  /** 取消定时器 */
  cancel?: (handle: unknown) => void;
  /** 每次 open 之后调用；各框架在这里把宿主挂到 body（需要幂等） */
  onOpen?: () => void;
}

export interface NotificationStore<Node = unknown> {
  subscribe: (listener: () => void) => () => void;
  /** 当前快照；没有变化时返回同一个引用（React 的 useSyncExternalStore 依赖这一点） */
  getItems: () => readonly NotificationItem<Node>[];
  /** 打开一条；返回它的 key */
  open: (config: NotificationConfig<Node> | Node, type?: NotificationType) => string | null;
  /** 立即移除（不播退场动画），并触发 onClose */
  destroy: (key?: string) => void;
  /** 进入退场：先播动画，动画结束后移除 */
  dismiss: (key: string) => void;
  /** 清空所有通知与定时器，不触发 onClose；仅供测试 */
  reset: () => void;
}

/**
 * 创建一个通知队列。
 *
 * 每个组件包在模块级各建一个，因此通知是「包级单例」：同一个包的所有调用共享一个队列，
 * 不同框架包之间互不干扰（与上游的模块级 store 行为一致）。
 */
export function createNotificationStore<Node = unknown>(
  options: NotificationStoreOptions = {},
): NotificationStore<Node> {
  const defaultDuration = options.defaultDuration ?? NOTIFICATION_DEFAULT_DURATION;
  const leaveDelay = options.leaveDelay ?? NOTIFICATION_LEAVE_MS;
  const now = options.now ?? (() => Date.now());
  const schedule =
    options.schedule ??
    ((callback: () => void, ms: number) => (typeof setTimeout === 'function' ? setTimeout(callback, ms) : null));
  const cancel =
    options.cancel ??
    ((handle: unknown) => {
      if (typeof clearTimeout === 'function') clearTimeout(handle as ReturnType<typeof setTimeout>);
    });

  const listeners = new Set<() => void>();
  const durationTimers = new Map<string, unknown>();
  const leaveTimers = new Map<string, unknown>();

  let items: NotificationItem<Node>[] = [];
  let snapshot: readonly NotificationItem<Node>[] = items;
  let counter = 0;

  const emit = (next: NotificationItem<Node>[]): void => {
    items = next;
    snapshot = next;
    for (const listener of listeners) listener();
  };

  const clearTimer = (map: Map<string, unknown>, key: string): void => {
    const handle = map.get(key);
    if (handle !== undefined) {
      cancel(handle);
      map.delete(key);
    }
  };

  const clearTimers = (key: string): void => {
    clearTimer(durationTimers, key);
    clearTimer(leaveTimers, key);
  };

  const armDuration = (item: NotificationItem<Node>): void => {
    clearTimer(durationTimers, item.key);
    if (!(item.duration > 0)) return;
    const handle = schedule(() => dismiss(item.key), item.duration * 1000);
    durationTimers.set(item.key, handle);
  };

  const remove = (key: string): void => {
    const item = items.find((entry) => entry.key === key);
    if (!item) return;
    clearTimers(key);
    emit(items.filter((entry) => entry.key !== key));
    // 顺序与上游一致：先从 DOM 移除，再通知调用方。
    item.onClose?.();
  };

  const dismiss = (key: string): void => {
    const item = items.find((entry) => entry.key === key);
    if (!item || item.leaving) return;

    clearTimer(durationTimers, key);
    emit(items.map((entry) => (entry.key === key ? { ...entry, leaving: true } : entry)));

    const handle = schedule(() => {
      leaveTimers.delete(key);
      remove(key);
    }, leaveDelay);
    leaveTimers.set(key, handle);
  };

  const open = (
    input: NotificationConfig<Node> | Node,
    type: NotificationType = 'info',
  ): string | null => {
    const isConfig =
      typeof input === 'object' && input !== null && !Array.isArray(input);
    const config: NotificationConfig<Node> = isConfig
      ? (input as NotificationConfig<Node>)
      : ({ message: input } as NotificationConfig<Node>);

    counter += 1;
    const key = config.key ?? `animal-notification-${counter}`;
    const position = config.position ?? 'top';

    const item: NotificationItem<Node> = {
      ...config,
      key,
      // config.type 优先于方法默认值：`open({ type: 'error' })` 应当显示 error。
      // 上游实现里 config.type 会被方法的默认值覆盖，属于实现缺陷。
      type: config.type ?? type,
      position,
      placement: notificationPlacement(position),
      duration: config.duration ?? defaultDuration,
      createdAt: now(),
      leaving: false,
    };

    const index = items.findIndex((entry) => entry.key === key);
    if (index >= 0) {
      // 同 key 更新：替换内容并重新计时，不新增一条。
      clearTimers(key);
      const next = items.slice();
      next[index] = item;
      emit(next);
    } else {
      emit([...items, item]);
    }

    armDuration(item);
    options.onOpen?.();
    return key;
  };

  const destroy = (key?: string): void => {
    if (key !== undefined) {
      remove(key);
      return;
    }

    if (items.length === 0) return;
    const removed = items;
    for (const item of removed) clearTimers(item.key);
    emit([]);
    for (const item of removed) item.onClose?.();
  };

  return {
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    getItems: () => snapshot,
    open,
    destroy,
    dismiss,
    reset() {
      for (const item of items) clearTimers(item.key);
      emit([]);
    },
  };
}

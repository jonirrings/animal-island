/**
 * 受控 / 非受控的公共语义。
 *
 * 语义只在契约里定义一次，各框架只做命名映射（PORTING-PLAN §6.3）：
 *   React  value + onChange          Vue  v-model（defineModel）
 *   Solid  value + onChange          Svelte  bind:value
 *
 * 注意：`onChange` 语义是「值变了」，不是 DOM 的 change 事件。
 * React 的 onChange 实际绑定 input；Solid 与 Svelte 必须显式绑 onInput；
 * Vue 走 update:modelValue。四者最终都归到这里的同一个入口。
 */

/** 变更原因，供使用方区分「用户操作」与「受控值同步」。 */
export type ChangeReason = 'user' | 'controlled' | 'api';

export interface ChangeDetails {
  reason: ChangeReason;
}

export type ChangeHandler<T> = (value: T, details: ChangeDetails) => void;

/** 受控判定：`undefined` 表示非受控。`null` 是合法值，不算非受控。 */
export function isControlled<T>(value: T | undefined): value is T {
  return value !== undefined;
}

/** 取值：受控时用外部值，否则用内部状态。 */
export function resolveValue<T>(value: T | undefined, fallback: T): T {
  return value === undefined ? fallback : value;
}

/**
 * 向外派发一次变更。
 *
 * 受控模式下组件不改内部状态，只通知使用方；非受控模式由调用方自己写回内部状态。
 * 返回值是「本次变更后的值」，调用方用它决定是否更新本地状态。
 */
export function emitChange<T>(
  next: T,
  handler: ChangeHandler<T> | undefined,
  reason: ChangeReason = 'user',
): T {
  handler?.(next, { reason });
  return next;
}

/** 切换布尔的快捷方式，避免四个框架各写一遍取反。 */
export function toggleValue(current: boolean): boolean {
  return !current;
}

import { zhCN } from './zh-CN.js';
import type { DeepPartial, Messages } from './types.js';

export type { DeepPartial, Messages } from './types.js';
export { zhCN } from './zh-CN.js';

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

/**
 * 把覆盖文案深合并到基准文案上，返回新对象，不修改入参。
 *
 * 只递归普通对象：数组、类实例与标量一律整体替换，避免把 `Intl.DateTimeFormat`
 * 之类的实例拆坏。`undefined` 视为「不覆盖」，便于各框架把可选 prop 直接传进来。
 */
export function mergeMessages<T extends object>(base: T, override?: DeepPartial<T> | null): T {
  if (override == null) return base;

  const merged: Record<string, unknown> = { ...(base as Record<string, unknown>) };

  for (const [key, value] of Object.entries(override as Record<string, unknown>)) {
    if (value === undefined) continue;
    const current = merged[key];

    if (isPlainObject(value) && isPlainObject(current)) {
      merged[key] = mergeMessages(current, value as DeepPartial<typeof current>);
    } else {
      merged[key] = value;
    }
  }

  return merged as T;
}

/** 内置默认文案（zh-CN），供未提供任何覆盖时直接取用。 */
export const defaultMessages: Messages = zhCN;

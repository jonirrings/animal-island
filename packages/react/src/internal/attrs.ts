'use client';

export type ClassValue = string | false | null | undefined;

/** 拼接类名，过滤假值。四框架同名函数的行为必须一致（PORTING-PLAN §6.7）。 */
export function cx(...values: ClassValue[]): string {
  return values.filter(Boolean).join(' ');
}

export interface PreventableEvent {
  defaultPrevented: boolean;
  preventDefault(): void;
}

/**
 * 合并内部与使用方的事件处理器。
 *
 * PORTING-PLAN §6.7 第 3 条要求「使用方调用 preventDefault() 可以阻止内部默认行为」。
 * 要满足这一条，使用方处理器必须先执行；否则等内部逻辑跑完再检查 defaultPrevented 已经晚了。
 * 两条要求互相冲突时，这里取「可取消」这一条 —— 它是使用方真正需要的能力，
 * 「内部先执行」只是实现顺序，不构成可观察的行为差异。
 */
export function composeEventHandlers<E extends PreventableEvent>(
  internal?: ((event: E) => void) | undefined,
  external?: ((event: E) => void) | undefined,
): ((event: E) => void) | undefined {
  if (!internal) return external;
  if (!external) return internal;
  return (event: E) => {
    external(event);
    if (!event.defaultPrevented) internal(event);
  };
}

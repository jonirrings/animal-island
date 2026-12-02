/**
 * 拼接类名，过滤假值。四框架同名函数的行为必须一致（PORTING-PLAN §6.7）。
 *
 * 参数类型放宽到 unknown：Svelte 的 `class` prop 是 ClassValue（字符串 / 数组 / 对象），
 * 直接透传过来时不应在库内部再要求使用方做一次收窄。
 */
export function cx(...values: unknown[]): string {
  const classes: string[] = [];

  const push = (value: unknown): void => {
    if (!value) return;

    if (typeof value === 'string') {
      classes.push(value);
      return;
    }

    if (Array.isArray(value)) {
      for (const item of value) push(item);
      return;
    }

    if (typeof value === 'object') {
      for (const [key, enabled] of Object.entries(value as Record<string, unknown>)) {
        if (enabled) classes.push(key);
      }
    }
  };

  for (const value of values) push(value);

  return classes.join(' ');
}

/**
 * 分页的页数计算与页码序列。
 *
 * 页码序列必须四框架逐字一致：同一组 total / pageSize / current 在 React 与
 * Svelte 里不能一个显示「1 … 4 5 6 … 10」、另一个显示「1 … 5 6 7 … 10」。
 */

/** 页码项：数字页码，或左右省略号。 */
export type PaginationItem = number | 'ellipsis-left' | 'ellipsis-right';

/**
 * 总页数。
 *
 * `pageSize <= 0` 兜底为 1：上游直接用它做除数，传 0 会得到 `Infinity`，
 * 页码序列随之崩掉。缺省 10 由组件的 props 提供。
 */
export function paginationPageCount(total: number, pageSize: number): number {
  const size = pageSize > 0 ? pageSize : 1;
  return Math.max(1, Math.ceil(Math.max(0, total) / size));
}

/** 把任意页码收敛到 `[1, pageCount]`；非有限数回落到第一页。 */
export function clampPage(page: number, pageCount: number): number {
  if (!Number.isFinite(page)) return 1;
  return Math.min(Math.max(1, Math.trunc(page)), pageCount);
}

/**
 * 页码序列：首尾页始终可见，中间给当前页左右各一页，其余用省略号。
 *
 * 七页及以内全部展开，不出现省略号。
 */
export function paginationItems(current: number, pageCount: number): PaginationItem[] {
  if (pageCount <= 7) {
    return Array.from({ length: pageCount }, (_, index) => index + 1);
  }

  const items: PaginationItem[] = [1];
  if (current > 3) items.push('ellipsis-left');

  const start = Math.max(2, current - 1);
  const end = Math.min(pageCount - 1, current + 1);
  for (let page = start; page <= end; page += 1) items.push(page);

  if (current < pageCount - 2) items.push('ellipsis-right');
  items.push(pageCount);
  return items;
}

/** 快速跳转输入框只接受数字：过滤掉其它字符，保留空串。 */
export function digitsOnly(text: string): string {
  return text.replace(/[^\d]/g, '');
}

/**
 * 填文案模板：把 `{name}` 换成对应值。
 *
 * 分页的可见文案与可访问名都带数字（「共 123 条」「每页 20 条」），
 * 而契约里的 messages 只能是静态字符串，因此约定用 `{name}` 占位。
 * 未知占位符原样保留，方便使用方发现自己拼错了键。
 */
export function fillTemplate(
  template: string,
  values: Record<string, string | number>,
): string {
  return template.replace(/\{([a-zA-Z][a-zA-Z0-9]*)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match,
  );
}

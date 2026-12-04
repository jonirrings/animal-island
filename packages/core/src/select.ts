/**
 * Select 的纯行为。
 *
 * 四框架必须逐字一致的三件事：关键字过滤、方向键的循环移动、展开时高亮落在哪一项。
 * 它们都不碰 DOM，写四遍只会得到四种「差一项」的边界处理。
 */

export interface SelectOption {
  key: string;
  label: string;
}

/** 过滤规则：query 已经由调用方归一（空串表示没有搜索词）。 */
export type SelectMatcher = (query: string, option: SelectOption) => boolean;

/** 默认匹配：label 的子串，忽略大小写。 */
export function defaultSelectMatcher(query: string, option: SelectOption): boolean {
  return option.label.toLowerCase().includes(query.toLowerCase());
}

/**
 * 按查询词过滤选项。
 *
 * `query` 为 null / 空串时返回原数组（同一个引用，调用方可以据此跳过重算）。
 */
export function filterSelectOptions(
  options: readonly SelectOption[],
  query: string | null,
  matcher: SelectMatcher = defaultSelectMatcher,
): readonly SelectOption[] {
  if (!query) return options;
  return options.filter((option) => matcher(query, option));
}

/**
 * 方向键移动高亮。
 *
 * 首尾循环；没有高亮时向下落到第一项、向上落到最后一项（与原生 `<select>` 一致）。
 * 选项为空时返回 null。
 */
export function moveSelectActive(
  options: readonly SelectOption[],
  activeKey: string | null,
  delta: 1 | -1,
): string | null {
  if (options.length === 0) return null;

  const index = options.findIndex((option) => option.key === activeKey);
  if (index < 0) {
    return delta === 1 ? options[0].key : options[options.length - 1].key;
  }

  const next = (index + delta + options.length) % options.length;
  return options[next].key;
}

/**
 * 展开时高亮该落在哪一项。
 *
 * 保留仍然可见的旧高亮；否则落在当前选中项；再否则落在第一项。
 * 过滤后原来的高亮可能已经不在列表里，这条规则同时覆盖了那种情况。
 */
export function resolveSelectActive(
  options: readonly SelectOption[],
  activeKey: string | null,
  currentValue: string,
): string | null {
  if (activeKey !== null && options.some((option) => option.key === activeKey)) {
    return activeKey;
  }
  return (
    options.find((option) => option.key === currentValue)?.key ?? options[0]?.key ?? null
  );
}

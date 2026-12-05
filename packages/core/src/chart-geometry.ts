/**
 * Chart 的纯几何原语。
 *
 * 单独成文件是为了打断循环依赖：各族布局（笛卡尔 / 极坐标 / 特殊）都要用这些函数，
 * 而布局入口又要调用各族。几何只依赖数字，不依赖任何类型或状态，放在最底层。
 */


/** 只接受真正的有限数，避免把空字符串与 null 当作零。 */
export function finite(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

/** 把角度投影为以十二点方向为起点、顺时针为正的坐标。 */
export function polar(cx: number, cy: number, radius: number, angle: number): [number, number] {
  return [cx + radius * Math.sin(angle), cy - radius * Math.cos(angle)];
}

/**
 * 圆弧路径。完整圆拆成两段半圆 —— 起止点重合时 SVG 会画出空路径。
 */
export function arc(
  cx: number,
  cy: number,
  radius: number,
  start: number,
  end: number,
): string {
  const a = polar(cx, cy, radius, start);
  const mid = polar(cx, cy, radius, (start + end) / 2);
  const b = polar(cx, cy, radius, end);
  return `M${a[0]},${a[1]} A${radius},${radius} 0 0 1 ${mid[0]},${mid[1]} A${radius},${radius} 0 0 1 ${b[0]},${b[1]}`;
}

/** 闭合扇区；`inner` 为 0 时退化成到圆心的两条直线。 */
export function sector(
  cx: number,
  cy: number,
  outer: number,
  inner: number,
  start: number,
  end: number,
): string {
  const a = polar(cx, cy, inner, end);
  const mid = polar(cx, cy, inner, (start + end) / 2);
  const c = polar(cx, cy, inner, start);
  return (
    arc(cx, cy, outer, start, end) +
    (inner > 0
      ? ` L${a[0]},${a[1]} A${inner},${inner} 0 0 0 ${mid[0]},${mid[1]} A${inner},${inner} 0 0 0 ${c[0]},${c[1]} Z`
      : ` L${cx},${cy} Z`)
  );
}

/** 直线或横向控制点曲线；控制点的 y 不越过相邻端点。 */
export function linePath(points: readonly (readonly [number, number])[], smooth = false): string {
  return points
    .map(([x, y], index) => {
      if (index === 0) return `M${x},${y}`;
      if (!smooth) return `L${x},${y}`;
      const [px, py] = points[index - 1];
      const midX = (px + x) / 2;
      return `C${midX},${py} ${midX},${y} ${x},${y}`;
    })
    .join(' ');
}

/** 截断长标签；完整名称仍保留在提示与无障碍名里。 */
export function shortLabel(text: string, max = 9): string {
  // 按 Unicode 字符截断，避免拆开代理对。
  const letters = Array.from(text);
  return letters.length > max ? `${letters.slice(0, max).join('')}…` : text;
}

/** 可读数值范围。负值保留；常量或全零数据扩展出非零跨度。 */
export function chartExtent(
  values: readonly number[],
  min?: number,
  max?: number,
  includeZero = true,
): [number, number] {
  let low = includeZero || values.length === 0 ? 0 : values[0];
  let high = low;

  for (const value of values) {
    low = Math.min(low, value);
    high = Math.max(high, value);
  }

  // 指定边界无条件采纳（与上游一致）；若调用方把 min/max 写反，
  // 下面的 high <= low 分支会把跨度扩展成正数，不会画出倒置的坐标轴。
  if (finite(min)) low = min;
  if (finite(max)) high = max;
  if (high <= low) high = low + Math.max(1, Math.abs(low) * 0.1);
  return [low, high];
}

/** 自动刻度用 1 / 2 / 2.5 / 5 的十进制步长，避免出现 19.75 这类刻度。 */
export function chartTicks(values: readonly number[], min?: number, max?: number): number[] {
  const [low, high] = chartExtent(values, min, max);

  if (finite(min) || finite(max)) {
    return Array.from({ length: 5 }, (_, index) => low + ((high - low) * index) / 4);
  }

  const target = (high - low) / 4;
  const magnitude = 10 ** Math.floor(Math.log10(target));
  const step =
    ([1, 2, 2.5, 5, 10].find((candidate) => candidate * magnitude >= target) ?? 10) * magnitude;
  const start = Math.floor(low / step);
  const end = Math.ceil(high / step);

  return Array.from({ length: end - start + 1 }, (_, index) =>
    // 去掉浮点尾差（0.30000000000000004 这类）
    Number(((start + index) * step).toPrecision(12)),
  );
}


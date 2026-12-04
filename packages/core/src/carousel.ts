/**
 * 轮播索引的归一到边界处理。
 *
 * 四框架必须对同一组 `(index, length, loop)` 得出同一个下标：
 * 循环模式下 `-1` 是最后一张，非循环模式下 `-1` 是第一张；空列表恒为 0。
 */

/** 把索引收敛到 `[0, length - 1]`；空列表与非有限数回到 0。 */
export function carouselClamp(index: number, length: number): number {
  if (length <= 0 || !Number.isFinite(index)) return 0;
  return Math.min(Math.max(Math.trunc(index), 0), length - 1);
}

/** 循环模式下取模，非循环模式下收敛。 */
export function carouselNormalize(index: number, length: number, loop: boolean): number {
  if (length <= 0 || !Number.isFinite(index)) return 0;
  const value = Math.trunc(index);
  if (!loop) return carouselClamp(value, length);
  return ((value % length) + length) % length;
}

/**
 * 文本度量：按「显示出来的字有多宽」决定盒型。
 *
 * Badge 这类组件要在正圆与胶囊之间切换，判断依据是显示文本的长度与字符宽度，
 * 与框架无关，因此放在 core 里只写一遍（PORTING-PLAN §6.5 规则 2）。
 */

/**
 * 纯数字或纯数字字符串才参与数值换算，其余内容返回 null。
 *
 * `''`、`' '` 这类空内容不算数字；`'1e3'` 这类 Number() 能解析的写法按数字处理，
 * 与两版存量实现一致。
 */
export function toNumeric(value: unknown): number | null {
  if (typeof value === 'number') return value;
  if (typeof value === 'string' && value.trim() !== '' && !Number.isNaN(Number(value))) {
    return Number(value);
  }
  return null;
}

/**
 * 全角 / CJK 字符在正方形里会顶破边长：
 * CJK 部首与汉字（2E80–9FFF）、兼容汉字（F900–FAFF）、全角与半角形式（FF00–FFEF）。
 */
const FULLWIDTH = /[\u2E80-\u9FFF\uF900-\uFAFF\uFF00-\uFFEF]/;

/**
 * 内容能否塞进一个正方形（对圆角 999px 的盒子来说就是正圆）。
 *
 * 数字按显示文本量长度 —— 100 / 1000 会自动落回胶囊，与字符串走同一套判定。
 * 两格全角字（如「热更」）即使只有两位也会超宽，同样判为放不下。
 */
export function fitsSquare(value: unknown, maxLength = 2): boolean {
  const text =
    typeof value === 'number' ? String(value) : typeof value === 'string' ? value.trim() : null;

  if (text === null || text.length === 0 || text.length > maxLength) return false;
  return !(text.length === maxLength && FULLWIDTH.test(text));
}

/**
 * 图标分割线/装饰带需要铺满整行：按容器宽度算出「图标 + 连接线」的循环次数。
 *
 * 宽度与周期都可能为 0（未挂载、容器隐藏），此时至少返回 1，
 * 避免渲染出空容器；四框架的测量时机不同，但算式必须一致。
 */
export function iconCycles(width: number, iconSize: number, iconGap: number): number {
  const cycle = iconSize + iconGap;
  if (!Number.isFinite(width) || !Number.isFinite(cycle) || cycle <= 0) return 1;
  return Math.max(1, Math.floor(width / cycle));
}

/**
 * 滚动条滑块粗细的归一化。
 *
 * 负值会让整条宽度声明失效、退回 15px 的系统滚动条（比默认还宽），因此按 0 处理；
 * 非有限数回退默认值。四框架必须用同一算式。
 */
export function normalizeThumbSize(value: number | undefined, fallback = 8): number {
  if (value === undefined) return fallback;
  return Number.isFinite(value) ? Math.max(0, value) : fallback;
}

/**
 * 头像文字的自适应缩放比。
 *
 * 可用宽度 = 尺寸 - 两侧留白；文字比它宽时等比缩小到刚好放下。
 * 边界条件（宽度未测到、留白大于尺寸）一律返回 1，避免除零与放大文字。
 * 四框架必须用同一算式，因此放在 core。
 */
export function avatarTextScale(textWidth: number, size: number, gap: number): number {
  const available = size - gap * 2;
  if (!Number.isFinite(textWidth) || textWidth <= 0 || available <= 0) return 1;
  return textWidth > available ? available / textWidth : 1;
}

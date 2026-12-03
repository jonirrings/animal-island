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

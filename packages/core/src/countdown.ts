/**
 * 倒计时的格式解析与数值拆分。
 *
 * 这些是纯函数：格式模板如何切成 token、剩余秒数如何分配到天/时/分/秒、
 * 提醒色按哪个阈值取。四框架都要同一套结果，因此只写一遍（PORTING-PLAN §6.2）。
 *
 * 不依赖日期库：只需要「两个时间戳相差多少毫秒」，`Date#getTime()` 已够，
 * 引入 dayjs 只为一次减法不值得（上游 React 版用了 dayjs）。
 */

/** 格式里被替换成数字的 token。 */
export type CountdownToken = 'DD' | 'HH' | 'mm' | 'ss';

/** 模板切成 token 与字面量交替的序列。 */
export type CountdownFormatPart =
  | { kind: 'token'; token: CountdownToken }
  | { kind: 'literal'; text: string };

/**
 * 匹配 token 的正则。
 *
 * `g` 标志有状态（lastIndex），所以每次使用都要新建实例；
 * 直接复用同一个常量会让第二次调用从上次的位置继续。
 */
const tokenPattern = () => /DD|HH|mm|ss/g;

/**
 * 把格式模板切成 token 与字面量。
 *
 * 字面量（`:`、`天`、` 小时 ` 等）原样保留并按顺序渲染，这样
 * `HH:mm`、`DD 天 HH:mm:ss` 这类模板不需要在组件里再写一套拼装逻辑。
 */
export function parseCountdownFormat(format: string): CountdownFormatPart[] {
  const parts: CountdownFormatPart[] = [];
  const pattern = tokenPattern();
  let last = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(format)) !== null) {
    if (match.index > last) parts.push({ kind: 'literal', text: format.slice(last, match.index) });
    parts.push({ kind: 'token', token: match[0] as CountdownToken });
    last = match.index + match[0].length;
  }
  if (last < format.length) parts.push({ kind: 'literal', text: format.slice(last) });

  return parts;
}

/**
 * 把已向上取整的剩余秒数拆成四位数字串。
 *
 * 模板含 `DD` 时小时不进位到天（`25:00:00` 表示 1 天 1 小时）；
 * 不含 `DD` 时小时可以超过 24，避免出现「格式里没有天却把小时截断」。
 */
export function splitCountdownSeconds(
  totalSeconds: number,
  format: string,
): Record<CountdownToken, string> {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hasDays = format.includes('DD');
  const days = Math.floor(safe / 86_400);
  const hours = hasDays ? Math.floor((safe % 86_400) / 3_600) : Math.floor(safe / 3_600);
  const minutes = Math.floor((safe % 3_600) / 60);
  const seconds = safe % 60;

  const pad = (value: number) => String(value).padStart(2, '0');
  return { DD: pad(days), HH: pad(hours), mm: pad(minutes), ss: pad(seconds) };
}

/**
 * 与服务端/客户端首帧一致的占位串：把每个 token 换成等宽的 `--`。
 *
 * 首帧不能渲染真实剩余时间 —— 两端 `Date.now()` 必然差几百毫秒，
 * 直接输出会触发水合不一致；占位串与数字等宽，也不会引起布局跳动。
 */
export function countdownPlaceholder(format: string): string {
  return format.replace(tokenPattern(), '--');
}

/** 倒计时提醒规则：剩余秒数小于等于 `seconds` 时把颜色换成 `color`。 */
export interface CountdownReminderRule {
  /** 生效阈值（秒），须为非负有限数 */
  seconds: number;
  /** 提醒色，支持任意 CSS 颜色或变量 */
  color: string;
}

/** `reminder` 为 `true` 时使用的默认规则。 */
export const DEFAULT_COUNTDOWN_REMINDERS: readonly CountdownReminderRule[] = [
  { seconds: 60, color: '#c77c34' },
  { seconds: 10, color: 'var(--animal-error-color, #e05a5a)' },
];

/**
 * 取命中的提醒色。
 *
 * 多条命中时取**阈值最小**的那条（最紧急的），而不是数组里第一条 ——
 * 这样调用方可以按任意顺序配置，不必自己排序。
 */
export function resolveCountdownReminderColor(
  seconds: number,
  rules: readonly CountdownReminderRule[],
): string | undefined {
  let matched: CountdownReminderRule | undefined;
  for (const rule of rules) {
    if (!Number.isFinite(rule.seconds) || rule.seconds < 0 || !rule.color.trim()) continue;
    if (seconds <= rule.seconds && (matched === undefined || rule.seconds < matched.seconds)) {
      matched = rule;
    }
  }
  return matched?.color;
}

/** 抖动提醒的完整参数。 */
export interface CountdownShakeOptions {
  /** 开始抖动的剩余秒数 */
  seconds?: number;
  /** 进入「急促」档的剩余秒数 */
  urgentSeconds?: number;
  /** 一次抖动的时长（毫秒） */
  duration?: number;
  /** 单侧位移（像素） */
  distance?: number;
  /** 单侧旋转（度） */
  rotation?: number;
  /** 急促档的时长（毫秒） */
  urgentDuration?: number;
  /** 急促档的单侧位移（像素） */
  urgentDistance?: number;
  /** 急促档的单侧旋转（度） */
  urgentRotation?: number;
  /** 缓动函数 */
  easing?: string;
}

/** 补齐默认值后的抖动参数。 */
export type ResolvedCountdownShake = Required<CountdownShakeOptions>;

export const DEFAULT_COUNTDOWN_SHAKE: ResolvedCountdownShake = {
  seconds: 10,
  urgentSeconds: 3,
  duration: 600,
  distance: 2,
  rotation: 0.6,
  urgentDuration: 420,
  urgentDistance: 3.5,
  urgentRotation: 1.1,
  easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
};

/**
 * 把 `boolean | number | options` 三种简写收敛成完整参数。
 *
 * - `false` / `0` 之类假值：关闭（`seconds` 取 0，永远不会命中）
 * - `true`：全部默认值
 * - 数字：只覆盖 `seconds`
 * - 对象：逐项覆盖
 */
export function resolveCountdownShake(
  shake: boolean | number | CountdownShakeOptions,
): ResolvedCountdownShake & { enabled: boolean } {
  if (shake === false) return { ...DEFAULT_COUNTDOWN_SHAKE, seconds: 0, enabled: false };
  if (shake === true) return { ...DEFAULT_COUNTDOWN_SHAKE, enabled: true };
  if (typeof shake === 'number') {
    const seconds = Number.isFinite(shake) && shake > 0 ? shake : 0;
    return { ...DEFAULT_COUNTDOWN_SHAKE, seconds, enabled: seconds > 0 };
  }
  const merged = { ...DEFAULT_COUNTDOWN_SHAKE, ...shake };
  const seconds = Number.isFinite(merged.seconds) && (merged.seconds ?? 0) > 0 ? merged.seconds : 0;
  return { ...merged, seconds, enabled: seconds > 0 };
}

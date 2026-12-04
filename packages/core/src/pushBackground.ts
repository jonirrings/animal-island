/**
 * 背景下沉（push background）。
 *
 * Drawer 打开时把页面主体缩小、加圆角、压暗，制造「抽屉浮在上层」的景深。
 * 这段逻辑与框架无关：遍历 body 的直接子元素、跳过 fixed 与显式忽略的元素、
 * 记录并恢复内联样式、用 rAF 错开 transform 与 transition 的写入。
 *
 * 之所以放进 core：四份手写会各差一点 —— 谁被跳过、恢复顺序、快速重开时
 * 未完成的 rAF 要不要取消。这些差异在视觉上表现为「第一次打开卡一下」或
 * 「关掉后背景还缩着」。
 */

export interface PushBackgroundOptions {
  /** 取 document.body；SSR 与测试环境可注入。 */
  getBody?: () => HTMLElement | null;
  /**
   * 额外跳过某个元素。默认已跳过 script / style / noscript 与 fixed 定位，
   * 调用方只补自己的标记（例如 portal 输出）。
   */
  isIgnored?: (element: HTMLElement) => boolean;
  /** 缩放比例，默认 0.94。 */
  scale?: number;
  /** 圆角，默认 14px。 */
  radius?: number;
  /** 过渡时长（秒），默认 0.36。 */
  duration?: number;
  /** 减少动效时直接跳过，默认读 matchMedia。 */
  reducedMotion?: boolean;
}

const SKIPPED_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT']);

interface PushedStyle {
  element: HTMLElement;
  transform: string;
  borderRadius: string;
  overflow: string;
  transition: string;
  willChange: string;
}

/**
 * 施加下沉效果，返回恢复函数。
 *
 * 调用方在关闭时执行返回的函数。重复调用前应先执行上一次的恢复函数 ——
 * 内部会取消未完成的 rAF，避免恢复中途被新的下沉覆盖。
 */
export function pushBackground(options: PushBackgroundOptions = {}): () => void {
  const getBody =
    options.getBody ??
    (() => (typeof document === 'undefined' ? null : document.body));
  const scale = options.scale ?? 0.94;
  const radius = options.radius ?? 14;
  const duration = options.duration ?? 0.36;

  const prefersReducedMotion =
    options.reducedMotion ??
    (typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false);

  if (prefersReducedMotion) return () => {};

  const body = getBody();
  if (!body) return () => {};

  const pushed: PushedStyle[] = [];

  const candidates = Array.from(body.children).filter((child): child is HTMLElement => {
    if (!(child instanceof HTMLElement)) return false;
    if (SKIPPED_TAGS.has(child.tagName)) return false;
    if (options.isIgnored?.(child)) return false;
    // fixed 元素（遮罩、面板、其他 portal）被 transform 后会改包含块，破坏视口定位。
    return getComputedStyle(child).position !== 'fixed';
  });

  for (const element of candidates) {
    pushed.push({
      element,
      transform: element.style.transform,
      borderRadius: element.style.borderRadius,
      overflow: element.style.overflow,
      transition: element.style.transition,
      willChange: element.style.willChange,
    });
    element.style.transition = `transform ${duration}s cubic-bezier(0.2, 0, 0.2, 1), border-radius ${duration}s ease`;
    // 动画开始前就完成分层，避开首帧的合成往返。
    element.style.willChange = 'transform';
  }

  // 先写 transition、下一帧再写 transform：同帧写入时浏览器不会启动过渡。
  const rafId = requestAnimationFrame(() => {
    for (const { element } of pushed) {
      element.style.transform = `scale(${scale})`;
      element.style.borderRadius = `${radius}px`;
      element.style.overflow = 'hidden';
    }
  });

  let restoreRaf: number | null = null;
  let restored = false;

  return () => {
    if (restored) return;
    restored = true;

    cancelAnimationFrame(rafId);
    if (restoreRaf !== null) {
      cancelAnimationFrame(restoreRaf);
      restoreRaf = null;
    }

    // 先恢复几何属性但保留 transition，让背景平滑还原。
    for (const { element, transform, borderRadius, overflow } of pushed) {
      element.style.transform = transform;
      element.style.borderRadius = borderRadius;
      element.style.overflow = overflow;
    }

    // 下一帧再恢复 transition / will-change，否则与上面的写入被合批，过渡不生效。
    restoreRaf = requestAnimationFrame(() => {
      for (const { element, transition, willChange } of pushed) {
        element.style.transition = transition;
        element.style.willChange = willChange;
      }
      restoreRaf = null;
    });
  };
}

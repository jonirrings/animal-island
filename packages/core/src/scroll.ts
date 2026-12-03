/**
 * 滚动容器上的公共操作。
 *
 * BackTop 这类组件要读滚动位置、再把它平滑归零。判断「滚动容器是 window 还是元素」、
 * 用哪种缓动、要不要响应减少动效偏好，这些都与框架无关，因此放在 core 只写一遍
 * （PORTING-PLAN §6.5 规则 2）。四框架只负责在什么时机调用。
 */

/** 可滚动的目标：`window` 或某个溢出容器。 */
export type ScrollTarget = HTMLElement | Window;

/** 判断是否是 window：`window` 没有 `scrollTop`，只能靠这个特征区分。 */
export function isWindowTarget(target: ScrollTarget): target is Window {
  return typeof window !== 'undefined' && target === window;
}

/** 读当前滚动位置。元素与 window 的取值方式不同，统一收在这里。 */
export function getScrollTop(target: ScrollTarget): number {
  if (isWindowTarget(target)) return window.scrollY;
  return target.scrollTop;
}

/** 把目标滚到指定位置。 */
export function setScrollTop(target: ScrollTarget, top: number): void {
  if (isWindowTarget(target)) {
    window.scrollTo(0, top);
    return;
  }
  target.scrollTop = top;
}

/**
 * 是否应该跳过滚动动画。
 *
 * 用户明确要求减少动效时直接跳转；`duration <= 0` 同样视为「不要动画」。
 * 两版存量都没有处理这一点，属于本次补齐。
 */
export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** easeInOutQuad：与两版存量的缓动曲线一致（前半加速、后半减速）。 */
function easeInOutQuad(progress: number): number {
  return progress < 0.5 ? 2 * progress * progress : 1 - ((-2 * progress + 2) ** 2) / 2;
}

export interface ScrollToTopOptions {
  /** 动画时长（ms）；<= 0 或用户要求减少动效时直接跳转 */
  duration: number;
  /** 动画结束回调（被打断时不触发） */
  onDone?: () => void;
}

/**
 * 平滑滚动到顶部。
 *
 * 返回取消函数：组件卸载或重复触发时要停掉上一段动画，否则两条 rAF 会互相覆盖，
 * 表现为滚动忽快忽慢。
 */
export function scrollToTop(target: ScrollTarget, options: ScrollToTopOptions): () => void {
  const { duration, onDone } = options;
  const start = getScrollTop(target);

  if (start === 0) {
    onDone?.();
    return () => {};
  }

  if (duration <= 0 || prefersReducedMotion()) {
    setScrollTop(target, 0);
    onDone?.();
    return () => {};
  }

  let frame = 0;
  let cancelled = false;
  const startedAt = performance.now();

  const step = (now: number) => {
    if (cancelled) return;

    const progress = Math.min((now - startedAt) / duration, 1);
    setScrollTop(target, start * (1 - easeInOutQuad(progress)));

    if (progress < 1) {
      frame = requestAnimationFrame(step);
      return;
    }
    onDone?.();
  };

  frame = requestAnimationFrame(step);

  return () => {
    cancelled = true;
    cancelAnimationFrame(frame);
  };
}

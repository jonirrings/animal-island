/**
 * 可聚焦元素查询与 Tab 焦点陷阱。
 *
 * 传入 root 而不是自己去摸 document：core 保持环境无依赖（PORTING-PLAN §6.2），
 * 浮层挂在哪个容器由调用方（EnvironmentProvider）决定。
 */

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'area[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
  'audio[controls]',
  'video[controls]',
  '[contenteditable]:not([contenteditable="false"])',
].join(',');

export function getFocusableElements(root: ParentNode): HTMLElement[] {
  // 不在 core 里判断可见性：display:none 的元素本来就不会进入 Tab 序列，
  // 浏览器会自己跳过；而 getClientRects() 在 jsdom / SSR 环境下恒为空，
  // 加上它会让核心逻辑在无布局环境里失效。
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (element) =>
      !element.hasAttribute('disabled') && element.getAttribute('aria-hidden') !== 'true',
  );
}

export interface FocusTrapOptions {
  /** 返回当前对话框根节点；每次按键时求值，避免元素被替换后拿到旧引用。 */
  getRoot: () => HTMLElement | null;
  /** 没有可聚焦元素时把焦点放到哪里，默认 root 自身。 */
  fallback?: () => HTMLElement | null;
}

/**
 * 处理一次 Tab / Shift+Tab，把焦点循环锁在 root 内。
 *
 * 返回值表示是否已接管：调用方应在返回 true 时自行 preventDefault，
 * 或者由这里直接调用（这里已经调用了，调用方不要再调一次）。
 */
export function trapTabKey(event: KeyboardEvent, options: FocusTrapOptions): boolean {
  if (event.key !== 'Tab') return false;

  const root = options.getRoot();
  if (!root) return false;

  const focusables = getFocusableElements(root);
  const active = (options.getRoot()?.ownerDocument.activeElement ?? null) as HTMLElement | null;

  if (focusables.length === 0) {
    event.preventDefault();
    (options.fallback?.() ?? root).focus();
    return true;
  }

  const first = focusables[0]!;
  const last = focusables[focusables.length - 1]!;

  if (event.shiftKey) {
    if (active === first || !root.contains(active)) {
      event.preventDefault();
      last.focus();
      return true;
    }
    return false;
  }

  if (active === last || !root.contains(active)) {
    event.preventDefault();
    first.focus();
    return true;
  }

  return false;
}

/** 把焦点送进对话框：优先第一个可聚焦元素，否则 root 自身。 */
export function focusInto(root: HTMLElement | null): void {
  if (!root) return;
  const [first] = getFocusableElements(root);
  (first ?? root).focus();
}

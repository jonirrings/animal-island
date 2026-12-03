import { render } from '@solidjs/web';
import { flush } from 'solid-js';

// 手工 dispatch 原生事件的测试需要自行冲刷更新队列，统一从 helpers 取
export { flush };
import type { JSX } from '@solidjs/web';
import { afterEach } from 'vite-plus/test';

interface Mounted {
  container: HTMLDivElement;
  dispose: () => void;
}

const mounted: Mounted[] = [];

/** 在 document.body 里挂一棵 Solid 树，并登记到 afterEach 清理。 */
export function mount(ui: () => JSX.Element): Mounted {
  const container = document.createElement('div');
  document.body.appendChild(container);

  const disposeRender = render(ui, container);
  flush();

  let disposed = false;
  const entry: Mounted = {
    container,
    dispose: () => {
      if (disposed) return;
      disposed = true;
      disposeRender();
      container.remove();
      flush();
    },
  };
  mounted.push(entry);
  return entry;
}

export function cleanupMounted(): void {
  while (mounted.length > 0) mounted.pop()!.dispose();
}

afterEach(cleanupMounted);

/** 派发一次冒泡 click，并同步冲刷 Solid 的更新队列。 */
export function click(element: Element): void {
  element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  flush();
}

/** 派发一次 keydown。 */
export function keydown(target: EventTarget, key: string, init: KeyboardEventInit = {}): void {
  target.dispatchEvent(
    new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }),
  );
  flush();
}

export function queryPart<T extends HTMLElement = HTMLElement>(
  root: ParentNode,
  part: string,
): T | null {
  return root.querySelector<T>(`[data-part="${part}"]`);
}

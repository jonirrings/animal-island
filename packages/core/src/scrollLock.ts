/**
 * 页面滚动锁。
 *
 * Modal / Drawer / Upload 预览可以同时打开（抽屉里预览图片、弹窗里再开抽屉），
 * 所以用计数决定何时恢复；恢复时写回进入前的原值而不是 ''，
 * 否则会抹掉消费方自己设置过的 body overflow。
 *
 * body 由调用方注入（`getBody`），core 不直接访问 document（PORTING-PLAN §6.2）。
 * 需要跨组件共享计数时，把同一个实例放到框架自己的模块级单例或 Context 里。
 */

export interface ScrollLock {
  lock(): void;
  unlock(): void;
  readonly locked: boolean;
}

export function createScrollLock(getBody: () => HTMLElement | null): ScrollLock {
  let holders = 0;
  let previousOverflow = '';

  return {
    lock(): void {
      if (holders === 0) {
        const body = getBody();
        if (!body) {
          // 没有 body（SSR / 未挂载）时也计数，避免 unlock 时提前恢复。
          holders += 1;
          return;
        }
        previousOverflow = body.style.overflow;
        body.style.overflow = 'hidden';
      }
      holders += 1;
    },

    unlock(): void {
      if (holders === 0) return;
      holders -= 1;
      if (holders === 0) {
        const body = getBody();
        if (body) body.style.overflow = previousOverflow;
      }
    },

    get locked(): boolean {
      return holders > 0;
    },
  };
}

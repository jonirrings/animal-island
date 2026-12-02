/**
 * ID 兜底。
 *
 * ID 只能来自两处（PORTING-PLAN §5.8）：使用方传入，或各框架原生机制
 * （React useId / Vue useId / Solid createUniqueId / Svelte $props.id）。
 * 这里只是两者都不可用时的最后退路 —— 以组件挂载顺序为种子，服务端与客户端
 * 在同一棵树上会得到一致的值，因此不会触发水合警告。
 *
 * 禁止用 Math.random() 或时间戳生成 ID（Vue 版有 11 处这种写法）。
 */

let counter = 0;

export function nextDeterministicId(prefix: string): string {
  counter += 1;
  return `animal-${prefix}-${counter}`;
}

/** 仅测试使用：重置计数器，避免用例之间互相影响。 */
export function resetDeterministicIds(): void {
  counter = 0;
}

import { useId } from 'vue';

/**
 * 组件实例 ID。
 *
 * Vue 3.5 的 useId() 在服务端与客户端会得到同一个值，能安全用于 aria-* 关联。
 * 返回的 `v-0` 等值本身已可直接用于选择器；这里仍过滤一次，防止不同版本
 * 的格式变化（例如带冒号）破坏 aria-controls / aria-labelledby。
 */
export function useInstanceId(prefix: string): string {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  return `${prefix}-${id}`;
}

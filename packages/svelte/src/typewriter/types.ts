import type { Snippet } from 'svelte';

export interface TypewriterProps {
  /** 逐字显示的内容，保留原有元素结构 / 换行 / 样式 */
  children?: Snippet | string;
  /** 每字间隔 (ms)，默认 90 */
  speed?: number;
  /** 外部触发重新播放，值变化即重启 */
  trigger?: unknown;
  /** 是否自动播放，默认 true；false 时直接显示全部 */
  autoPlay?: boolean;
  onDone?: () => void;
}

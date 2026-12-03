import type { DeepPartial, Messages } from '@animal-island/messages';
import type { HTMLAttributes } from 'svelte/elements';

export interface CodeBlockProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'oncopy'> {
  /** 要高亮的 JSX / TypeScript 或 shell 源码 */
  code: string;
  /** 是否显示复制按钮，默认 true */
  copyable?: boolean;
  /** 复制成功回调 */
  onCopy?: (code: string) => void;
  /** 文案覆盖（§6.6 三层合并的第一层） */
  messages?: DeepPartial<Messages['code-block']>;
  /** 使用方类名，排在内置类名之后 */
  className?: string;
  /** Svelte 惯用的 class 属性，与 className 同样排在内置类名之后 */
  class?: string;
}

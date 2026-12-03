import type { DeepPartial, Messages } from '@animal-island/messages';

export interface CodeBlockProps {
  /** 要高亮的 JSX / TypeScript 或 shell 源码 */
  code: string;
  /** 是否显示复制按钮，默认 true */
  copyable?: boolean;
  /** 文案覆盖（§6.6 三层合并的第一层） */
  messages?: DeepPartial<Messages['code-block']>;
}

export interface CodeBlockEmits {
  (e: 'copy', code: string): void;
}

import type { DeepPartial, Messages } from '@animal-island/messages';

export type ImageColor =
  | 'white'
  | 'default'
  | 'app-pink'
  | 'purple'
  | 'app-blue'
  | 'app-yellow'
  | 'app-orange'
  | 'app-teal'
  | 'app-green'
  | 'app-red'
  | 'lime-green'
  | 'yellow-green'
  | 'brown'
  | 'warm-peach-pink';

export type ImageVariant = 'default' | 'bordered' | 'stamp';

export interface ImageProps {
  /** 图片地址 */
  src: string;
  /** 替代文本；留空表示装饰性图片 */
  alt?: string;
  /** 相框宽度 */
  width?: number | string;
  /** 相框高度 */
  height?: number | string;
  /** 底色；仅 bordered 相框与错误占位生效 */
  color?: ImageColor;
  /** 相框类型 */
  variant?: ImageVariant;
  /** stamp 相框右上角的发行年份 */
  stampYear?: string;
  /** 原生懒加载 */
  lazy?: boolean;
  /** 点击弹出大图预览 */
  preview?: boolean;
  /** 图片加载完成 */
  onLoad?: (event: Event) => void;
  /** 图片加载失败 */
  onError?: (event: Event) => void;
  /** 文案覆盖（§6.6 三层合并的第一层） */
  messages?: DeepPartial<Messages['image']>;
  /** 使用方类名，排在内置类名之后 */
  className?: string;
  /** Svelte 惯用的 class 属性，与 className 同样排在内置类名之后 */
  class?: string;
}

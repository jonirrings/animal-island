import type { DeepPartial, Messages } from '@animal-island/messages';
import type { VNodeChild } from 'vue';

export type TagSize = 'small' | 'medium' | 'large';
export type TagVariant = 'solid' | 'outlined' | 'dashed' | 'soft';
export type TagColor =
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

export interface TagProps {
  /** 尺寸 */
  size?: TagSize;
  /** 风格变体 */
  variant?: TagVariant;
  /** 颜色，与 Card / Badge 同色板 */
  color?: TagColor;
  /** 是否可关闭 */
  closable?: boolean;
  /** 禁用状态 */
  disabled?: boolean;
  /** 文案覆盖（§6.6 三层合并的第一层） */
  messages?: DeepPartial<Messages['tag']>;
}

export interface TagEmits {
  (e: 'click', event: MouseEvent): void;
  (e: 'close', event: MouseEvent): void;
}

export type TagSlot = () => VNodeChild;

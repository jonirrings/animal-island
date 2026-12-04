import type { DeepPartial, Messages } from '@animal-island/messages';
import type { VNode } from 'vue';

export interface CarouselProps {
  /** 轮播内容，每一项是一张 */
  items: VNode[];
  /** 当前索引（受控，v-model:activeIndex）；缺省时组件自己维护 */
  activeIndex?: number;
  /** 非受控的初始索引 */
  defaultActiveIndex?: number;
  /** 是否自动播放 */
  autoplay?: boolean;
  /** 自动播放间隔（毫秒），下限 1000 */
  interval?: number;
  /** 是否首尾循环 */
  loop?: boolean;
  /** 是否显示左右箭头 */
  showArrows?: boolean;
  /** 是否显示圆点指示器 */
  showDots?: boolean;
  /** 鼠标悬停时暂停；键盘焦点进入时始终暂停 */
  pauseOnHover?: boolean;
  /** 文案覆盖（§6.6 三层合并的第一层） */
  messages?: DeepPartial<Messages['carousel']>;
}

export interface CarouselEmits {
  /** v-model:activeIndex */
  (e: 'update:activeIndex', index: number): void;
  /** 切换后触发 */
  (e: 'change', index: number): void;
}

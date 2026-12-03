export type CardType = 'default' | 'dashed';
export type CardColor =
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
export type CardPattern = 'none' | Exclude<CardColor, 'default'> | 'default';

export interface CardProps {
  /** 卡片类型 */
  type?: CardType;
  /** 背景颜色 */
  color?: CardColor;
  /** 背景点阵花纹 */
  pattern?: CardPattern;
  /** hover 效果，默认 false */
  hoverable?: boolean;
}

export type BackgroundType =
  | 'default'
  | 'grid'
  | 'dots-dark-green'
  | 'sprinkles'
  | 'sweet-corner'
  | 'coffee-break'
  | 'dots-pink'
  | 'dots-purple'
  | 'dots-blue'
  | 'dots-yellow'
  | 'dots-orange'
  | 'dots-teal'
  | 'dots-green'
  | 'dots-red'
  | 'dots-lime-green'
  | 'dots-yellow-green'
  | 'dots-brown'
  | 'dots-warm-peach-pink'
  | 'dots-gray';

export interface BackgroundProps {
  /** 背景图案类型，默认奶油色波点 */
  type?: BackgroundType;
}

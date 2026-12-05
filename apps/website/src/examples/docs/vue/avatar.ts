/**
 * Avatar 组件的文档示例。
 *
 * 由 Examples.ts 拆分而来，只负责 avatar 一个组件的形态展示。
 */

import { defineComponent, h, type VNode } from 'vue';
import { Avatar, AvatarGroup } from '@animal-island/vue';
import {
  StarIcon,
  ImageIcon,
  CoffeeCupIcon,
  RabbitIcon,
  OwlIcon,
  CameraIcon,
  SunIcon,
  RainbowIcon,
  CloudIcon,
  LeafIcon,
  MushroomIcon,
  StrawberryIcon,
  DonutIcon,
  IcecreamIcon,
  CoffeeIcon,
  BalloonIcon,
  RocketIcon,
  SailboatIcon,
  MusicIcon,
  HeartIcon,
} from '@animal-island/vue-icons';
import { lbl, r, grid } from './shared';

/** demo 同款图标头像墙：动物 / 天气 / 食物 / 物件混合。 */
const ICON_AVATARS = [
  ImageIcon,
  CoffeeCupIcon,
  RabbitIcon,
  OwlIcon,
  CameraIcon,
  SunIcon,
  RainbowIcon,
  CloudIcon,
  StarIcon,
  LeafIcon,
  MushroomIcon,
  StrawberryIcon,
  DonutIcon,
  IcecreamIcon,
  CoffeeIcon,
  BalloonIcon,
  RocketIcon,
  SailboatIcon,
  MusicIcon,
  HeartIcon,
];

export default defineComponent({
  name: 'AvatarExample',
  setup() {
    return () => [
        lbl('基础用法：文字 / 图标 / 图片三种形态'),
        r(
          h(Avatar, null, () => '岛'),
          h(Avatar, { icon: h(ImageIcon, { size: 22 }) }),
          h(Avatar, { src: '/docs/scenes/sweet-corner.svg', alt: '岛屿风景' }),
        ),
        lbl('形状：圆形 / 方形'),
        r(
          h(Avatar, { shape: 'circle' }, () => '圆'),
          h(Avatar, { shape: 'circle', icon: h(StarIcon, { size: 22 }) }),
          h(Avatar, { shape: 'square' }, () => '方'),
          h(Avatar, { shape: 'square', icon: h(StarIcon, { size: 22 }) }),
        ),
        lbl('头像组：叠加展示 + 超出折叠'),
        r(
          h(AvatarGroup, null, () => [h(Avatar, null, () => 'A'), h(Avatar, null, () => 'B'), h(Avatar, null, () => 'C'), h(Avatar, null, () => 'D')]),
          h(AvatarGroup, { maxCount: 3 }, () => [h(Avatar, null, () => 'E'), h(Avatar, null, () => 'F'), h(Avatar, null, () => 'G'), h(Avatar, null, () => 'H')]),
          h(AvatarGroup, { size: 'small', shape: 'square', gap: 12 }, () => [h(Avatar, null, () => '甲'), h(Avatar, null, () => '乙'), h(Avatar, null, () => '丙')]),
        ),
        lbl('尺寸：预设三档 + 任意数值'),
        r(
          h(Avatar, { size: 'small' }, () => 'S'),
          h(Avatar, { size: 'middle' }, () => 'M'),
          h(Avatar, { size: 'large' }, () => 'L'),
          h(Avatar, { size: 64 }, () => '64'),
          h(Avatar, { size: 96, src: '/docs/scenes/coffee-break.svg', alt: '岛屿远眺' }),
        ),
        lbl('图片头像'),
        r(
          h(Avatar, { src: '/docs/scenes/sweet-corner.svg', alt: '示例图片' }),
          h(Avatar, { src: '/docs/scenes/coffee-break.svg', alt: '示例图片', size: 'large' }),
        ),
        lbl('加载失败回退（依次尝试 icon → 文字）'),
        r(
          h(Avatar, { src: '/broken-avatar.png', icon: h(StarIcon, { size: 22 }) }),
          h(Avatar, { src: '/broken-avatar.png' }, () => '岛'),
        ),
        lbl('图标头像：20 个图标作为 children'),
        grid(
          { display: 'flex', flexWrap: 'wrap', gap: '12px', width: '100%' },
          ...ICON_AVATARS.map((Icon) => h(Avatar, { size: 'middle' }, () => h(Icon))),
        ),
      ];
  },
});

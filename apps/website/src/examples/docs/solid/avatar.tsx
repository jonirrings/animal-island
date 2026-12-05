/**
 * Avatar 组件的文档示例。
 *
 * 由 Examples.tsx 拆分而来，只负责 avatar 一个组件的形态展示。
 */

import { Avatar, AvatarGroup } from '@animal-island/solid';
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
} from '@animal-island/solid-icons';
import { For } from 'solid-js';
import { label, row } from './shared';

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

export default function AvatarExample() {
  return (
    <>
      {label('基础用法：文字 / 图标 / 图片三种形态')}
      {row(
        <>
          <Avatar>岛</Avatar>
          <Avatar icon={<ImageIcon size={22} />} />
          <Avatar src="/docs/scenes/sweet-corner.svg" alt="岛屿风景" />
        </>,
      )}
      {label('形状：圆形 / 方形')}
      {row(
        <>
          <Avatar shape="circle">圆</Avatar>
          <Avatar shape="circle" icon={<StarIcon size={22} />} />
          <Avatar shape="square">方</Avatar>
          <Avatar shape="square" icon={<StarIcon size={22} />} />
        </>,
      )}
      {label('头像组：叠加展示 + 超出折叠')}
      {row(
        <>
          <AvatarGroup>
            <Avatar>A</Avatar>
            <Avatar>B</Avatar>
            <Avatar>C</Avatar>
            <Avatar>D</Avatar>
          </AvatarGroup>
          <AvatarGroup maxCount={3}>
            <Avatar>E</Avatar>
            <Avatar>F</Avatar>
            <Avatar>G</Avatar>
            <Avatar>H</Avatar>
          </AvatarGroup>
          <AvatarGroup size="small" shape="square" gap={12}>
            <Avatar>甲</Avatar>
            <Avatar>乙</Avatar>
            <Avatar>丙</Avatar>
          </AvatarGroup>
        </>,
      )}
      {label('尺寸：预设三档 + 任意数值')}
      {row(
        <>
          <Avatar size="small">S</Avatar>
          <Avatar size="middle">M</Avatar>
          <Avatar size="large">L</Avatar>
          <Avatar size={64}>64</Avatar>
          <Avatar size={96} src="/docs/scenes/coffee-break.svg" alt="岛屿远眺" />
        </>,
      )}
      {label('图片头像')}
      {row(
        <>
          <Avatar src="/docs/scenes/sweet-corner.svg" alt="示例图片" />
          <Avatar src="/docs/scenes/coffee-break.svg" alt="示例图片" size="large" />
        </>,
      )}
      {label('加载失败回退（依次尝试 icon → 文字）')}
      {row(
        <>
          <Avatar src="/broken-avatar.png" icon={<StarIcon size={22} />} />
          <Avatar src="/broken-avatar.png">岛</Avatar>
        </>,
      )}
      {label('图标头像：20 个图标作为 children')}
      <div style={{ display: 'flex', 'flex-wrap': 'wrap', gap: '12px', width: '100%' }}>
        <For each={ICON_AVATARS}>
          {(Icon) => (
            <Avatar size="middle">
              <Icon />
            </Avatar>
          )}
        </For>
      </div>
    </>
  );
}

/**
 * AvatarGroup 组件的文档示例。
 *
 * 由 Examples.tsx 拆分而来，只负责 avatar-group 一个组件的形态展示。
 */

import {
  Avatar,
  AvatarGroup,
} from '@animal-island/react';
import { label } from './shared';

export default function AvatarGroupExample() {
  return (
    <>
      {label('maxCount=3 折叠为 +N')}
      <AvatarGroup maxCount={3}>
        <Avatar>A</Avatar>
        <Avatar>B</Avatar>
        <Avatar>C</Avatar>
        <Avatar>D</Avatar>
        <Avatar>E</Avatar>
      </AvatarGroup>
      {label('组级 size 下发给未指定尺寸的子项')}
      <AvatarGroup size="small">
        <Avatar>A</Avatar>
        <Avatar>B</Avatar>
        <Avatar>C</Avatar>
      </AvatarGroup>
      {label('组级 shape / gap 透传')}
      <AvatarGroup size="small" shape="square" gap={12}>
        <Avatar>甲</Avatar>
        <Avatar>乙</Avatar>
        <Avatar>丙</Avatar>
      </AvatarGroup>
    </>
  );
}

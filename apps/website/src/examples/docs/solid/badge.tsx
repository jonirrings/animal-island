/**
 * Badge 组件的文档示例。
 *
 * 由 Examples.tsx 拆分而来，只负责 badge 一个组件的形态展示。
 */

import {
  Avatar,
  Badge,
} from '@animal-island/solid';
import {
  BellIcon,
  GiftIcon,
} from '@animal-island/solid-icons';
import { For } from 'solid-js';
import { label, row, chip, BADGE_COLORS, PALETTE } from './shared';

export default function BadgeExample() {
  return (
    <>
      {label('基本：包裹图标 / 头像')}
      {row(
        <>
          <Badge count={5}>
            <Avatar shape="square" size="large">
              <BellIcon size={24} />
            </Avatar>
          </Badge>
          <Badge count={12}>
            <Avatar shape="square" size="large">狸</Avatar>
          </Badge>
          <Badge count={<GiftIcon size={12} />} color="purple">
            <Avatar shape="square" size="large">礼</Avatar>
          </Badge>
        </>,
      )}
      {label('count=0 默认隐藏，showZero 强制展示')}
      {row(
        <>
          <Badge count={0}><span style={chip}>默认隐藏</span></Badge>
          <Badge count={0} showZero><span style={chip}>showZero</span></Badge>
        </>,
      )}
      {label('独立使用：不包裹任何元素')}
      {row(
        <>
          <Badge count={11} />
          <Badge count={25} color="app-teal" />
          <Badge count="新" color="app-orange" />
          <Badge count={0} showZero color="brown" />
        </>,
      )}
      {label('封顶数字：超过 overflowCount（默认 99）显示为「99+」')}
      {row(
        <>
          <Badge count={99}><span style={chip}>99</span></Badge>
          <Badge count={100}><span style={chip}>100 → 99+</span></Badge>
          <Badge count={100} overflowCount={10}><span style={chip}>10 封顶</span></Badge>
          <Badge count={1000} overflowCount={999}><span style={chip}>999 封顶</span></Badge>
        </>,
      )}
      {label('小红点（无具体数字）')}
      {row(
        <>
          <Badge dot><span style={chip}>通知</span></Badge>
          <Badge dot color="app-green"><BellIcon size={26} /></Badge>
          <Badge dot color="app-teal"><span style={chip}>一段文字</span></Badge>
        </>,
      )}
      {label('size 尺寸（medium / small）')}
      {row(
        <>
          <Badge count={5} size="medium"><span style={chip}>M</span></Badge>
          <Badge count={5} size="small"><span style={chip}>S</span></Badge>
          <Badge count={5} size="small" color="app-blue" />
        </>,
      )}
      {label('color 多彩徽标（12 色全展开）')}
      <div style={{ display: 'grid', 'grid-template-columns': 'repeat(auto-fill, minmax(110px, 1fr))', gap: '12px', width: '100%' }}>
        <For each={BADGE_COLORS}>
          {(color) => (
            <div style={{ display: 'flex', 'align-items': 'center', gap: '8px', 'font-size': '12px' }}>
              <Badge count={12} color={color} />
              <span>{color}</span>
            </div>
          )}
        </For>
      </div>
    </>
  );
}

/**
 * Divider 组件的文档示例。
 *
 * 由 Examples.tsx 拆分而来，只负责 divider 一个组件的形态展示。
 */

import { Divider } from '@animal-island/solid';
import { StarIcon } from '@animal-island/solid-icons';
import { label } from './shared';

export default function DividerExample() {
  return (
    <>
      {label('六种装饰')}
      <div style={{ width: '100%' }}>
        <Divider />
        <Divider type="thin" />
        <Divider type="hairline" />
        <Divider type="wave-yellow" />
        <Divider type="squiggle" />
        <Divider type="ocean-wave" />
      </div>
      {label('icon 图标循环')}
      <div style={{ width: '100%' }}>
        <Divider icon={<StarIcon size={20} />} iconSize={20} iconGap={16} />
      </div>
    </>
  );
}

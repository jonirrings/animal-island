/**
 * Divider 组件的文档示例。
 *
 * 由 Examples.tsx 拆分而来，只负责 divider 一个组件的形态展示。
 */

import { Divider } from '@animal-island/react';
import { StarIcon } from '@animal-island/react-icons';
import { label, box } from './shared';

export default function DividerExample() {
  return (
    <>
      {label('六种装饰')}
      {box(
        { width: '100%' },
        <>
          <Divider />
          <Divider type="thin" />
          <Divider type="hairline" />
          <Divider type="wave-yellow" />
          <Divider type="squiggle" />
          <Divider type="ocean-wave" />
        </>,
      )}
      {label('icon 图标循环')}
      {box(
        { width: '100%' },
        <Divider icon={<StarIcon size={20} />} iconSize={20} iconGap={16} />,
      )}
    </>
  );
}

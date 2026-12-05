/**
 * Divider 组件的文档示例。
 *
 * 对应参考站 animal-island-ui/demo 的 Divider 页面：五个 type、icon 相连分割线，
 * 以及独立的 ocean-wave（双层薄荷海浪 + 可暂停 + 静态对照）。
 */

import { Button, Divider } from '@animal-island/react';
import {
  BeeIcon,
  FishIcon,
  FlowerIcon,
  RainbowIcon,
  StarIcon,
} from '@animal-island/react-icons';
import { useState } from 'react';
import { label, row } from './shared';

const icons = [BeeIcon, FishIcon, FlowerIcon, RainbowIcon, StarIcon];

export default function DividerExample() {
  const [animated, setAnimated] = useState(true);

  return (
    <>
      {label('dashed-brown（虚线棕色，默认）')}
      <Divider type="dashed-brown" />

      {label('thin（1px 细线）')}
      <Divider type="thin" />

      {label('hairline（1px 细密虚线）')}
      <Divider type="hairline" />

      {label('wave-yellow（黄色波浪线）')}
      <Divider type="wave-yellow" />

      {label('squiggle（主题青色波浪线）')}
      <Divider type="squiggle" />

      {label('icon（单图标相连分割线）')}
      {icons.map((Icon, index) => (
        <div key={index} style={{ marginBottom: 16 }}>
          <Divider icon={<Icon size={24} />} />
        </div>
      ))}

      {label('ocean-wave（双层薄荷海浪，可暂停）')}
      <Divider type="ocean-wave" animated={animated} />
      {row(
        <Button size="small" onClick={() => setAnimated(!animated)}>
          {animated ? '暂停海浪' : '播放海浪'}
        </Button>,
      )}

      {label('静态海浪对照（animated={false}）')}
      <Divider type="ocean-wave" animated={false} />
    </>
  );
}

/**
 * Tag 组件的文档示例。
 *
 * 对应参考站 animal-island-ui/demo 的 Tag 页面：风格变体、尺寸、四种 variant 的
 * 13 色配色、可关闭与可点击。色板用网格排布，避免 13 × 4 条标签竖着拉长页面。
 */

import { Tag } from '@animal-island/react';
import { FlameIcon } from '@animal-island/react-icons';
import { useState, Fragment } from 'react';
import type { TagColor } from '@animal-island/react';
import { label, row, box, TAG_COLORS, TAG_VARIANTS } from './shared';

/** 13 色一条的长列表：用自适应网格排，一屏能看到全部色名。 */
const colorGrid = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill, minmax(112px, 1fr))',
  gap: 8,
  width: '100%',
};

export default function TagExample() {
  return (
    <>
      {label('variant 风格变体（含带图标标签）')}
      {row(
        <>
          <Tag variant="solid">solid</Tag>
          <Tag variant="outlined" color="app-blue">outlined</Tag>
          <Tag variant="soft" color="app-green">soft</Tag>
          <Tag variant="dashed" color="app-orange">dashed</Tag>
          <Tag variant="soft" color="app-red">
            <FlameIcon size={18} style={{ verticalAlign: 'middle' }} /> hot
          </Tag>
        </>,
      )}
      {label('size 尺寸')}
      {row(
        <>
          <Tag size="small" color="app-blue">small</Tag>
          <Tag size="medium" color="app-blue">medium</Tag>
          <Tag size="large" color="app-blue">large</Tag>
        </>,
      )}
      {TAG_VARIANTS.map((variant) => (
        <Fragment key={variant}>
          {label(`color 颜色（${variant}${variant === 'soft' ? ' · 同色系' : ''}）`)}
          {box(
            colorGrid,
            TAG_COLORS.map((color) => (
              <Tag key={color} variant={variant} color={color}>
                {color}
              </Tag>
            )),
          )}
        </Fragment>
      ))}
      <TagClosableDemo />
      {label('onClick 可点击（hover + 键盘 Enter / Space 触发）')}
      {row(
        <>
          <Tag color="app-blue" onClick={() => {}}>可点击</Tag>
          <Tag variant="outlined" color="app-green" onClick={() => {}}>outlined 可点击</Tag>
          <Tag color="brown" onClick={() => {}} disabled>disabled</Tag>
        </>,
      )}
    </>
  );
}

function TagClosableDemo() {
  const [items, setItems] = useState<{ name: string; color: TagColor }[]>([
    { name: 'Apple', color: 'app-pink' },
    { name: 'Banana', color: 'app-yellow' },
    { name: 'Grape', color: 'purple' },
    { name: 'Blueberry', color: 'app-blue' },
    { name: 'Mint', color: 'app-teal' },
    { name: 'Lime', color: 'lime-green' },
    { name: 'Orange', color: 'app-orange' },
  ]);
  return (
    <>
      {label('closable 可关闭（点击 × 移除）')}
      {box(
        { display: 'flex', flexWrap: 'wrap', gap: 8, width: '100%' },
        <>
          {items.map((item) => (
            <Tag
              key={item.name}
              color={item.color}
              closable
              onClose={() => setItems(items.filter((entry) => entry.name !== item.name))}
            >
              {item.name}
            </Tag>
          ))}
          {items.length === 0 && (
            <span style={{ fontSize: 12, color: '#a0936e' }}>所有标签都已关闭</span>
          )}
        </>,
      )}
    </>
  );
}

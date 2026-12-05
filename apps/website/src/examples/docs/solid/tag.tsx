/**
 * Tag 组件的文档示例。
 *
 * 对应参考站 animal-island-ui/demo 的 Tag 页面：风格变体、尺寸、四种 variant 的
 * 13 色配色、可关闭与可点击。色板用网格排布，避免 13 × 4 条标签竖着拉长页面。
 */

import { Tag } from '@animal-island/solid';
import { FlameIcon } from '@animal-island/solid-icons';
import { For, createSignal } from 'solid-js';
import type { TagColor } from '@animal-island/solid';
import type { JSX } from '@solidjs/web';
import { label, row, TAG_COLORS, TAG_VARIANTS } from './shared';

/** 13 色一条的长列表：用自适应网格排，一屏能看到全部色名。 */
const colorGrid = {
  display: 'grid',
  'grid-template-columns': 'repeat(auto-fill, minmax(112px, 1fr))',
  gap: '8px',
  width: '100%',
} as const;

export default function TagExample(): JSX.Element {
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
            <FlameIcon size={18} style={{ 'vertical-align': 'middle' }} /> hot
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
      <For each={TAG_VARIANTS}>
        {(variant) => (
          <>
            {label(`color 颜色（${variant}${variant === 'soft' ? ' · 同色系' : ''}）`)}
            <div style={colorGrid}>
              <For each={TAG_COLORS}>
                {(color) => (
                  <Tag variant={variant} color={color}>
                    {color}
                  </Tag>
                )}
              </For>
            </div>
          </>
        )}
      </For>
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

function TagClosableDemo(): JSX.Element {
  const [items, setItems] = createSignal<{ name: string; color: TagColor }[]>([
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
      <div style={{ display: 'flex', 'flex-wrap': 'wrap', gap: '8px', width: '100%' }}>
        <For each={items()}>
          {(item) => (
            <Tag
              color={item.color}
              closable
              onClose={() => setItems(items().filter((entry) => entry.name !== item.name))}
            >
              {item.name}
            </Tag>
          )}
        </For>
        {items().length === 0 && (
          <span style={{ 'font-size': '12px', color: '#a0936e' }}>所有标签都已关闭</span>
        )}
      </div>
    </>
  );
}

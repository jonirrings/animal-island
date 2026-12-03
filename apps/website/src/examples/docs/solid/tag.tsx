/**
 * Tag 组件的文档示例。
 *
 * 由 Examples.tsx 拆分而来，只负责 tag 一个组件的形态展示。
 */

import { Tag } from '@animal-island/solid';
import { FlameIcon } from '@animal-island/solid-icons';
import { createSignal, For } from 'solid-js';
import type { TagColor } from '@animal-island/solid';
import type { JSX } from '@solidjs/web';
import { label, row, TAG_COLORS, TAG_VARIANTS, PALETTE } from './shared';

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
            {label(`color 颜色（${variant} · 13 色）`)}
            <div style={{ display: 'flex', 'flex-wrap': 'wrap', gap: '8px', width: '100%' }}>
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
      {label('onClick 可点击 / disabled')}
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

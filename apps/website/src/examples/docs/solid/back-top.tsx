/**
 * BackTop 组件的文档示例。
 *
 * 由 Examples.tsx 拆分而来，只负责 back-top 一个组件的形态展示。
 *
 * 文档站的正文滚动发生在 `.docs-main` 里，`window` 不会滚，所以这里用
 * 自制滚动容器演示 `target`，并用 style 把按钮固定回演示框内
 * （组件默认是 `position: fixed` 的右下角悬浮）。
 */
import { BackTop } from '@animal-island/solid';
import { For } from 'solid-js';
import type { JSX } from '@solidjs/web';

import { label } from './shared';

const rows = (count: number) =>
  Array.from({ length: count }, (_, index) => index + 1);

// 外层定位框负责「留住」按钮，内层才是真正的滚动容器。
// 按钮必须放在滚动容器外面，否则会跟着内容滚走。
const frame = {
  position: 'relative',
  overflow: 'hidden',
  background: '#fffdf7',
  border: '1.5px solid #e8e2d6',
  'border-radius': '12px',
} as const;

const scrollerStyle = {
  height: '100%',
  padding: '12px',
  overflow: 'auto',
} as const;

export default function BackTopExample(): JSX.Element {
  let animated: HTMLDivElement | undefined;
  let instant: HTMLDivElement | undefined;

  return (
    <>
      {label('长列表模拟长页面 — 滚动超过 visibilityHeight(80) 后浮出')}
      <div style={{ ...frame, height: '180px' }}>
        <div ref={animated} style={scrollerStyle}>
          <For each={rows(50)}>
            {(row) => (
              <div style={{ height: '36px', 'line-height': '36px', 'font-size': '13px' }}>
                第 {row} 行 · 继续往下滚
              </div>
            )}
          </For>
        </div>
        <BackTop
          target={() => animated ?? window}
          visibilityHeight={80}
          duration={300}
          style={{ position: 'absolute', right: '8px', bottom: '8px' }}
        />
      </div>
      {label('duration=0 直接跳转，不做动画')}
      <div style={{ ...frame, height: '140px' }}>
        <div ref={instant} style={scrollerStyle}>
          <For each={rows(14)}>
            {(row) => (
              <div style={{ height: '36px', 'line-height': '36px', 'font-size': '13px' }}>
                第 {row} 行
              </div>
            )}
          </For>
        </div>
        <BackTop
          target={() => instant ?? window}
          visibilityHeight={80}
          duration={0}
          style={{ position: 'absolute', right: '8px', bottom: '8px' }}
        />
      </div>
    </>
  );
}

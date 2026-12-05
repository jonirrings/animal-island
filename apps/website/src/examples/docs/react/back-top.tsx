/**
 * BackTop 组件的文档示例。
 *
 * 由 Examples.tsx 拆分而来，只负责 back-top 一个组件的形态展示。
 *
 * 文档站的正文滚动发生在 `.docs-main` 里，`window` 不会滚，所以这里用
 * 自制滚动容器演示 `target`。容器外面再包一层 `position: relative` 的框：
 * 组件默认是 `position: fixed`，要让它留在演示框内而不是跑到页面右下角。
 *
 * 注意按钮必须放在滚动容器**外面** —— 放里面会跟着内容一起滚走。
 */
import { BackTop } from '@animal-island/react';
import { useRef } from 'react';

import { label } from './shared';

const rows = (count: number) =>
  Array.from({ length: count }, (_, index) => (
    <div key={index} style={{ height: 36, lineHeight: '36px', fontSize: 13 }}>
      第 {index + 1} 行 · 继续往下滚
    </div>
  ));

const frame: React.CSSProperties = {
  position: 'relative',
  background: '#fffdf7',
  border: '1.5px solid #e8e2d6',
  borderRadius: 12,
  overflow: 'hidden',
};

const scrollerStyle: React.CSSProperties = {
  height: '100%',
  padding: 12,
  overflow: 'auto',
};

export default function BackTopExample() {
  const animated = useRef<HTMLDivElement | null>(null);
  const instant = useRef<HTMLDivElement | null>(null);

  return (
    <>
      {label('长列表模拟长页面 — 滚动超过 visibilityHeight(80) 后浮出')}
      <div style={{ ...frame, height: 180 }}>
        <div ref={animated} style={scrollerStyle}>
          {rows(50)}
        </div>
        <BackTop
          target={() => animated.current ?? window}
          visibilityHeight={80}
          duration={300}
          style={{ position: 'absolute', right: 8, bottom: 8 }}
        />
      </div>
      {label('duration=0 直接跳转，不做动画')}
      <div style={{ ...frame, height: 140 }}>
        <div ref={instant} style={scrollerStyle}>
          {rows(14)}
        </div>
        <BackTop
          target={() => instant.current ?? window}
          visibilityHeight={80}
          duration={0}
          style={{ position: 'absolute', right: 8, bottom: 8 }}
        />
      </div>
    </>
  );
}

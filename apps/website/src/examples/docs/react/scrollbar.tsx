/**
 * Scrollbar 组件的文档示例。
 *
 * 由 Examples.tsx 拆分而来，只负责 scrollbar 一个组件的形态展示。
 */

import { Scrollbar } from '@animal-island/react';
import { label, box } from './shared';

export default function ScrollbarExample() {
  return (
    <>
      {label('vertical（默认）')}
      <Scrollbar height="110px" width="240px" showTrack>
        <div style={{ padding: 12, fontSize: 13, lineHeight: 2 }}>
          {Array.from({ length: 10 }, (_, index) => (
            <div key={index}>第 {index + 1} 行内容</div>
          ))}
        </div>
      </Scrollbar>
      {label('horizontal')}
      <Scrollbar direction="horizontal" width="240px" height="70px" showTrack>
        <div style={{ width: 720, padding: 12, fontSize: 13, whiteSpace: 'nowrap' }}>
          横向滚动的内容，总宽度远超容器，所以会出现横向滑块。
        </div>
      </Scrollbar>
      {label('与原生滚动条对比')}
      {box(
        { display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 12, width: '100%', maxWidth: 520 },
        <>
          <div style={{ height: 90, overflow: 'auto', scrollbarWidth: 'thin', padding: 8, fontSize: 13, background: '#fffdf7', borderRadius: 10 }}>
            {Array.from({ length: 6 }, (_, index) => (
              <div key={index}>原生第 {index + 1} 行</div>
            ))}
          </div>
          <Scrollbar height="90px" showTrack>
            <div style={{ padding: 8, fontSize: 13 }}>
              {Array.from({ length: 6 }, (_, index) => (
                <div key={index}>组件第 {index + 1} 行</div>
              ))}
            </div>
          </Scrollbar>
        </>,
      )}
      {label('showTrack + thumbColor（跟随主题变量）')}
      <Scrollbar
        height="80px"
        width="240px"
        showTrack
        thumbColor="var(--animal-primary-color, #19c8b9)"
      >
        <div style={{ padding: 12, fontSize: 13 }}>
          {Array.from({ length: 8 }, (_, index) => (
            <div key={index}>第 {index + 1} 行</div>
          ))}
        </div>
      </Scrollbar>
      {label('thumbSize=0（隐藏滚动条，仍可滚动）')}
      <Scrollbar height="80px" width="240px" thumbSize={0}>
        <div style={{ padding: 12, fontSize: 13 }}>
          {Array.from({ length: 8 }, (_, index) => (
            <div key={index}>第 {index + 1} 行</div>
          ))}
        </div>
      </Scrollbar>
    </>
  );
}

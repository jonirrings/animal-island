/**
 * Cursor 组件的文档示例。
 *
 * 由 Examples.tsx 拆分而来，只负责 cursor 一个组件的形态展示。
 */

import { Cursor } from '@animal-island/react';
import { label } from './shared';

export default function CursorExample() {
  return (
    <>
      {label('默认 forceAll（容器内所有元素都用手绘箭头）')}
      <Cursor>
        <div style={{ padding: '16px 20px', background: '#fffdf7', borderRadius: 12 }}>
          鼠标移入后整块区域都是手绘箭头，包括 <a href="#docs-main">链接</a>。
        </div>
      </Cursor>
      {label('forceAll=false（交互元素保留 pointer）')}
      <Cursor forceAll={false}>
        <div style={{ padding: '16px 20px', background: '#fffdf7', borderRadius: 12 }}>
          鼠标移入会变成手绘箭头，里面的 <a href="#docs-main">链接</a> 仍是 pointer。
        </div>
      </Cursor>
      {label('type=raindrop')}
      <Cursor type="raindrop" forceAll={false}>
        <div style={{ padding: '16px 20px', background: '#fffdf7', borderRadius: 12 }}>
          蓝色雨滴光标
        </div>
      </Cursor>
    </>
  );
}

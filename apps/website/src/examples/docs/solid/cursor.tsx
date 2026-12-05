/**
 * Cursor 组件的文档示例。
 *
 * 段落顺序对齐参考站 animal-island-ui/demo/components/Cursor：
 * type="default" → type="raindrop" → forceAll=false（保留原生光标语义）。
 *
 * 文字直接放进 <Cursor>，不再套一层铺满的 div：scoped 模式下
 * `.animal-cursor--scoped *` 会把所有后代设成 `cursor: auto`，容器自身才是自定义光标。
 */
import { Cursor } from '@animal-island/solid';
import type { JSX } from '@solidjs/web';
import { label } from './shared';

/** 让 Cursor 自己成为可见的悬停面：内边距与底色挂在它身上，不挂在子元素上。
 *  底色与卡片同为 #fffdf7，必须换成更深的米色并加虚线框，否则看不出可悬停的范围。 */
const surface: JSX.CSSProperties = {
  padding: '16px 20px',
  background: '#faf8f3',
  border: '1px dashed #d8ccb4',
  'border-radius': '12px',
};

const interactiveRow: JSX.CSSProperties = {
  display: 'flex',
  gap: '16px',
  'flex-wrap': 'wrap',
  'align-items': 'center',
  'margin-top': '12px',
};

export default function CursorExample(): JSX.Element {
  return (
    <>
      {label('type="default"（默认）：手指箭头')}
      <Cursor style={surface}>鼠标移入此区域将显示自定义光标</Cursor>
      {label('type="raindrop"：蓝色雨滴')}
      <Cursor type="raindrop" style={surface}>
        鼠标移入此区域将显示雨滴光标
      </Cursor>
      {label('forceAll=false：保留原生光标语义')}
      <Cursor forceAll={false} style={surface}>
        鼠标移入此区域，交互元素恢复语义光标：
        <div style={interactiveRow}>
          <a href="#docs-main">链接（pointer）</a>
          <button type="button">按钮（pointer）</button>
          <button type="button" disabled>
            禁用（not-allowed）
          </button>
          <input type="text" placeholder="输入框（text）" style={{ padding: '4px 8px' }} />
          <span style={{ 'user-select': 'text' }}>可选中文本（text）</span>
        </div>
      </Cursor>
    </>
  );
}

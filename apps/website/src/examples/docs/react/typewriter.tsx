/**
 * Typewriter 组件的文档示例。
 *
 * 对应参考站 animal-island-ui/demo 的 Typewriter 页面：基础用法（trigger 重播）
 * 与「保留多行与富内容」两段。trigger 值变化即重播，是 demo 里唯一的交互点。
 */

import { Button, Typewriter } from '@animal-island/react';
import { useState } from 'react';
import { label } from './shared';

export default function TypewriterExample() {
  const [replay, setReplay] = useState(0);

  return (
    <>
      {label('基础用法（trigger 变化即重播）')}
      <div style={{ minHeight: 48, fontSize: 16, lineHeight: 1.8 }}>
        <Typewriter trigger={replay}>你好，欢迎来到动物岛！今天的天气真不错呢～</Typewriter>
      </div>

      {label('保留多行与富内容（速度 40ms）')}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-start',
          gap: 8,
          fontSize: 15,
          lineHeight: 1.9,
        }}
      >
        <Typewriter speed={40} trigger={replay}>
          <div>第一行：钓到石头了！</div>
          <div>第二行：竟然连这种都能钓起来...</div>
          <div style={{ color: '#fd9303', fontWeight: 700 }}>第三行：继续加油吧！</div>
        </Typewriter>
      </div>

      <div className="docs-preview__row" style={{ marginTop: 16 }}>
        <Button type="primary" onClick={() => setReplay((value) => value + 1)}>
          重新播放
        </Button>
      </div>
    </>
  );
}

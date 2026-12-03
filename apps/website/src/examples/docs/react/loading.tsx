/**
 * Loading 组件的文档示例。
 *
 * 文档站不能直接渲染全屏遮罩（`position: fixed` 会盖住整页），
 * 因此每条示例都用 `style` 把遮罩约束成一块可见区域 —— 这是 `style` prop 的正常用法，
 * 组件本身的行为（雪花、帆船、淡出、圆形扩散）不受影响。
 */

import { Button, Loading } from '@animal-island/react';
import { useEffect, useState } from 'react';
import { label } from './shared';

/** 把全屏遮罩收进一块面板里，便于在文档页内观察。 */
const panel = {
  position: 'relative',
  inset: 'auto',
  height: 200,
  borderRadius: 16,
  overflow: 'hidden',
} as const;

export default function LoadingExample() {
  const [open, setOpen] = useState(false);

  // 打开 1.4s 后自动关闭，演示 `active → false` 的渐变消失
  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => setOpen(false), 1_400);
    return () => window.clearTimeout(timer);
  }, [open]);

  return (
    <>
      {label('type=snow：全屏落雪（文档页内收进面板）')}
      <Loading style={panel} tip="正在收集雪花…" />

      {label('type=circle：帆船 + 圆形扩散')}
      <Loading type="circle" style={panel} tip="岛屿正在靠岸…" />

      {label('showBoat=false：只留遮罩')}
      <Loading type="circle" showBoat={false} style={{ ...panel, height: 140 }} />

      {label('active 切换：关闭时按 fadeDuration 淡出')}
      <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
        <Button size="small" type="primary" onClick={() => setOpen(true)}>
          打开 Loading
        </Button>
        <Button size="small" onClick={() => setOpen(false)}>
          关闭
        </Button>
      </div>
      <Loading
        active={open}
        fadeDuration={0.6}
        style={{ ...panel, height: 160 }}
        tip="1.4 秒后自动收起"
      />
    </>
  );
}

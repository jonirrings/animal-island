/**
 * Loading 组件的文档示例。
 *
 * 文档站不能直接渲染全屏遮罩（`position: fixed` 会盖住整页），
 * 因此每条示例都用 `style` 把遮罩约束成一块可见区域 —— 这是 `style` prop 的正常用法，
 * 组件本身的行为（雪花、帆船、淡出、圆形扩散）不受影响。
 */

import { Button, Loading } from '@animal-island/solid';
import { createSignal, onCleanup } from 'solid-js';
import type { JSX } from '@solidjs/web';
import { label } from './shared';

/** 把全屏遮罩收进一块面板里，便于在文档页内观察。 */
const panel = {
  position: 'relative',
  inset: 'auto',
  height: '200px',
  'border-radius': '16px',
  overflow: 'hidden',
} as const;

export default function LoadingExample(): JSX.Element {
  const [open, setOpen] = createSignal(false);
  let timer: ReturnType<typeof setTimeout> | undefined;

  const show = () => {
    setOpen(true);
    if (timer !== undefined) clearTimeout(timer);
    timer = setTimeout(() => setOpen(false), 1_400);
  };

  onCleanup(() => {
    if (timer !== undefined) clearTimeout(timer);
  });

  return (
    <>
      {label('type=snow：全屏落雪（文档页内收进面板）')}
      <Loading style={panel} tip="正在收集雪花…" />

      {label('type=circle：帆船 + 圆形扩散')}
      <Loading type="circle" style={panel} tip="岛屿正在靠岸…" />

      {label('showBoat=false：只留遮罩')}
      <Loading type="circle" showBoat={false} style={{ ...panel, height: '140px' }} />

      {label('active 切换：关闭时按 fadeDuration 淡出')}
      <div style={{ display: 'flex', gap: '8px', 'margin-bottom': '10px' }}>
        <Button size="small" type="primary" onClick={show}>
          打开 Loading
        </Button>
        <Button size="small" onClick={() => setOpen(false)}>
          关闭
        </Button>
      </div>
      <Loading
        active={open()}
        fadeDuration={0.6}
        style={{ ...panel, height: '160px' }}
        tip="1.4 秒后自动收起"
      />
    </>
  );
}

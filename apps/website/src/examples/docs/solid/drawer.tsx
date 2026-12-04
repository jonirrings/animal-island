/**
 * Drawer 组件的文档示例。
 *
 * 对应参考站 animal-island-ui/demo 的 Drawer 页面：右 / 左 / 底部三个方向，
 * 以及关闭背景下沉的开关。抽屉关闭时仍留在 DOM 里（inert），这是退场动画的前提。
 */

import { Button, Drawer } from '@animal-island/solid';
import { createSignal } from 'solid-js';
import type { JSX } from '@solidjs/web';
import { label, row } from './shared';

type Placement = 'left' | 'right' | 'bottom';

export default function DrawerExample(): JSX.Element {
  const [open, setOpen] = createSignal(false);
  const [placement, setPlacement] = createSignal<Placement>('right');
  const [push, setPush] = createSignal(true);

  const show = (next: Placement, nextPush = true) => {
    setPlacement(next);
    setPush(nextPush);
    setOpen(true);
  };
  const close = () => setOpen(false);

  return (
    <>
      {label('三个方向：右侧（默认）/ 左侧 / 底部')}
      {row(
        <>
          <Button type="primary" onClick={() => show('right')}>
            右侧抽屉
          </Button>
          <Button onClick={() => show('left')}>左侧抽屉</Button>
          <Button onClick={() => show('bottom')}>底部抽屉</Button>
        </>,
      )}

      {label('pushBackground={false} — 关闭背景下沉景深')}
      {row(<Button onClick={() => show('right', false)}>不推背景</Button>)}

      <Drawer
        open={open()}
        title="岛屿档案"
        placement={placement()}
        width={378}
        height={300}
        pushBackground={push()}
        footer={
          <div style={{ display: 'flex', gap: '8px' }}>
            <Button onClick={close}>再想想</Button>
            <Button type="primary" onClick={close}>
              知道了
            </Button>
          </div>
        }
        onClose={close}
      >
        <p>抽屉从 {placement()} 侧滑入，页面主体同时缩小，形成景深。</p>
        <p style={{ 'margin-top': '8px', opacity: 0.8 }}>
          Esc、点击遮罩或右上角关闭按钮都能收起；焦点留在面板内循环。
        </p>
      </Drawer>
    </>
  );
}

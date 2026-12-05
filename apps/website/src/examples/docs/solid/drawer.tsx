/**
 * Drawer 组件的文档示例。
 *
 * 段落顺序对齐参考站 animal-island-ui/demo/components/Drawer：
 * 四个方向（右 / 左 / 顶 / 底）→ 关闭景深（pushBackground=false）。
 * 参考站没单独开「自定义宽高」小节，这里补一条，把契约的 width / height 也演示出来。
 *
 * 抽屉关闭时仍留在 DOM 里（inert），这是退场动画的前提；Esc、点击遮罩、右上角
 * 关闭按钮与 footer 里的按钮都走 onClose。
 */
import { Button, Drawer } from '@animal-island/solid';
import { createSignal } from 'solid-js';
import type { JSX } from '@solidjs/web';
import { label, row } from './shared';

type Placement = 'left' | 'right' | 'top' | 'bottom';

interface OpenOptions {
  push?: boolean;
  width?: number;
  height?: number;
}

export default function DrawerExample(): JSX.Element {
  const [open, setOpen] = createSignal(false);
  const [placement, setPlacement] = createSignal<Placement>('right');
  const [push, setPush] = createSignal(true);
  const [width, setWidth] = createSignal(378);
  const [height, setHeight] = createSignal(300);

  const show = (next: Placement, options: OpenOptions = {}) => {
    setPlacement(next);
    setPush(options.push ?? true);
    setWidth(options.width ?? 378);
    setHeight(options.height ?? 300);
    setOpen(true);
  };
  const close = () => setOpen(false);

  return (
    <>
      {label('四个方向：右侧（默认）/ 左侧 / 顶部 / 底部')}
      {row(
        <>
          <Button type="primary" onClick={() => show('right')}>
            右侧抽屉
          </Button>
          <Button type="primary" onClick={() => show('left')}>
            左侧抽屉
          </Button>
          <Button type="primary" onClick={() => show('top')}>
            顶部抽屉
          </Button>
          <Button type="primary" onClick={() => show('bottom')}>
            底部抽屉
          </Button>
        </>,
      )}

      {label('关闭景深（pushBackground={false}）')}
      {row(<Button onClick={() => show('right', { push: false })}>关闭景深</Button>)}

      {label('自定义宽高（width / height）')}
      {row(
        <>
          <Button onClick={() => show('right', { width: 520 })}>宽抽屉 width=520</Button>
          <Button onClick={() => show('bottom', { height: 420 })}>高抽屉 height=420</Button>
        </>,
      )}

      <Drawer
        open={open()}
        title="岛屿档案"
        placement={placement()}
        width={width()}
        height={height()}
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

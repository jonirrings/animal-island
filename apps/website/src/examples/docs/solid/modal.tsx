/**
 * Modal 组件的文档示例。
 *
 * 由 Examples.tsx 拆分而来，只负责 modal 一个组件的形态展示。
 */

import {
  Button,
  Modal,
} from '@animal-island/solid';
import { createSignal } from 'solid-js';
import type { JSX } from '@solidjs/web';
import { label, row } from './shared';

export default function ModalExample(): JSX.Element {
  const [open, setOpen] = createSignal<null | 'base' | 'game' | 'footer' | 'notype' | 'mask'>(null);
  const close = () => setOpen(null);
  return (
    <>
      {label('基础弹窗（variant=default，默认 footer）')}
      {row(
        <>
          <Button type="primary" onClick={() => setOpen('base')}>基础弹窗</Button>
          <Button onClick={() => setOpen('game')}>异形弹窗</Button>
        </>,
      )}
      {label('自定义 footer / 关闭打字机 / 自定义遮罩')}
      {row(
        <>
          <Button onClick={() => setOpen('footer')}>自定义 footer</Button>
          <Button onClick={() => setOpen('notype')}>关闭打字机</Button>
          <Button onClick={() => setOpen('mask')}>浅色遮罩</Button>
        </>,
      )}
      <Modal open={open() === 'base'} variant="default" title="博物馆捐赠" onClose={close} onOk={close}>
        是否愿意将这条鱼捐赠给博物馆呢？海獭馆长会好好照顾它的。
      </Modal>
      <Modal open={open() === 'game'} variant="game" onClose={close} onOk={close}>
        钓到石头了！竟然连这种都能钓起来……
      </Modal>
      <Modal
        open={open() === 'footer'}
        variant="default"
        title="确认操作"
        onClose={close}
        footer={
          <>
            <Button onClick={close}>再想想</Button>
            <Button type="primary" danger onClick={close}>确认搬家</Button>
          </>
        }
      >
        确定要让这位居民搬走吗？这个操作不可撤销。
      </Modal>
      <Modal
        open={open() === 'notype'}
        variant="default"
        title="天气预报"
        typewriter={false}
        onClose={close}
        onOk={close}
      >
        明天天气晴朗，气温 20-28°C，适合外出活动！
      </Modal>
      <Modal
        open={open() === 'mask'}
        variant="default"
        title="浅色遮罩"
        maskStyle={{ background: 'rgba(0, 0, 0, 0.08)' }}
        onClose={close}
        onOk={close}
      >
        这是一个浅色遮罩的弹窗，遮罩几乎透明。
      </Modal>
    </>
  );
}

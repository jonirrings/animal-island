/**
 * Modal 组件的文档示例。
 *
 * 对应参考站 animal-island-ui/demo 的 Modal 页面：异形弹窗、基础弹窗（含标题与
 * 自定义 footer）、关闭打字机、自定义遮罩样式。
 */

import { Button, Modal } from '@animal-island/solid';
import { createSignal } from 'solid-js';
import type { JSX } from '@solidjs/web';
import { label, row } from './shared';

type ModalKey = 'base' | 'game' | 'title' | 'footer' | 'notype' | 'light' | 'dark';

const centered = {
  'text-align': 'center',
  width: '100%',
  display: 'flex',
  'flex-direction': 'column',
  'align-items': 'center',
  gap: '8px',
} as const;

export default function ModalExample(): JSX.Element {
  const [open, setOpen] = createSignal<ModalKey | null>(null);
  const close = () => setOpen(null);

  return (
    <>
      {label('异形弹窗（game）')}
      {row(
        <Button type="primary" onClick={() => setOpen('game')}>
          异形 Modal
        </Button>,
      )}

      {label('基础弹窗')}
      {row(
        <>
          <Button type="primary" onClick={() => setOpen('base')}>
            基础 Modal
          </Button>
          <Button onClick={() => setOpen('title')}>带标题 Modal</Button>
          <Button type="dashed" onClick={() => setOpen('footer')}>
            自定义 Footer
          </Button>
        </>,
      )}

      {label('关闭打字机效果')}
      {row(
        <Button type="primary" onClick={() => setOpen('notype')}>
          关闭打字机效果
        </Button>,
      )}

      {label('自定义遮罩样式')}
      {row(
        <>
          <Button type="primary" onClick={() => setOpen('light')}>
            浅色遮罩
          </Button>
          <Button type="primary" onClick={() => setOpen('dark')}>
            深色遮罩
          </Button>
        </>,
      )}

      <Modal open={open() === 'game'} variant="game" onClose={close} onOk={close}>
        <div style={centered}>
          <span>
            钓到<span style={{ color: '#FD9303' }}>石头</span>了！
          </span>
          <span>竟然连这种都能钓起来…</span>
        </div>
      </Modal>

      <Modal open={open() === 'base'} variant="default" onClose={close} onOk={close}>
        <div style={centered}>
          <span>
            钓到<span style={{ color: '#FD9303' }}>石头</span>了！
          </span>
          <span>竟然连这种都能钓起来…</span>
        </div>
      </Modal>

      <Modal open={open() === 'title'} variant="default" title="博物馆捐赠" onClose={close} onOk={close}>
        是否愿意将这条鱼捐赠给博物馆呢？海獭馆长会好好照顾它的！这可是博物馆的新展品哦~
      </Modal>

      <Modal
        open={open() === 'footer'}
        variant="default"
        title="确认操作"
        onClose={close}
        footer={
          <>
            <Button onClick={close}>再想想</Button>
            <Button type="primary" danger onClick={close}>
              确认搬家
            </Button>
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
        open={open() === 'light'}
        variant="default"
        title="浅色遮罩"
        maskStyle={{ background: 'rgba(0, 0, 0, 0.08)' }}
        onClose={close}
        onOk={close}
      >
        这是一个浅色遮罩的弹窗，遮罩几乎透明。
      </Modal>

      <Modal
        open={open() === 'dark'}
        variant="default"
        title="深色遮罩"
        maskStyle={{ background: 'rgba(0, 0, 0, 0.75)' }}
        onClose={close}
        onOk={close}
      >
        这是一个深色遮罩的弹窗，背景更暗、聚焦感更强。
      </Modal>
    </>
  );
}

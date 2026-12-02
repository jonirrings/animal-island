import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vite-plus/test';

import { Modal } from '../src/modal/index.js';
import { LocaleProvider } from '../src/internal/environment.js';

function renderModal(ui: React.ReactElement) {
  return render(ui);
}

describe('Modal', () => {
  it('open=false 时不渲染', () => {
    renderModal(<Modal open={false}>内容</Modal>);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('打开后通过 portal 挂到 body 上', () => {
    renderModal(<Modal open>内容</Modal>);
    const dialog = screen.getByRole('dialog');
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(document.body.contains(dialog)).toBe(true);
  });

  it('默认 variant 是 game，并输出修饰符', () => {
    renderModal(<Modal open>内容</Modal>);
    const dialog = screen.getByRole('dialog');
    expect(dialog.className).toContain('animal-modal--game');
    expect(dialog).toHaveAttribute('data-part', 'root');
  });

  it('Esc 触发 onClose', async () => {
    const onClose = vi.fn();
    renderModal(
      <Modal open onClose={onClose} typewriter={false}>
        内容
      </Modal>,
    );
    await userEvent.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('点击遮罩关闭，maskClosable=false 时不关闭', async () => {
    const onClose = vi.fn();
    const { container, unmount } = renderModal(
      <Modal open onClose={onClose} typewriter={false}>
        内容
      </Modal>,
    );
    const mask = container.ownerDocument.querySelector('.animal-modal__mask') as HTMLElement;
    await userEvent.click(mask);
    expect(onClose).toHaveBeenCalledTimes(1);
    unmount();

    const second = vi.fn();
    render(
      <Modal open maskClosable={false} onClose={second} typewriter={false}>
        内容
      </Modal>,
    );
    const mask2 = document.querySelector('.animal-modal__mask') as HTMLElement;
    await userEvent.click(mask2);
    expect(second).not.toHaveBeenCalled();
  });

  it('点击弹窗内容不会触发遮罩关闭', async () => {
    const onClose = vi.fn();
    render(
      <Modal open onClose={onClose} typewriter={false}>
        <p>正文</p>
      </Modal>,
    );
    await userEvent.click(screen.getByText('正文'));
    expect(onClose).not.toHaveBeenCalled();
  });

  it('footer 三态：不传渲染默认按钮，null 不渲染，node 自定义', () => {
    const first = render(
      <Modal open typewriter={false}>
        内容
      </Modal>,
    );
    expect(screen.getByRole('button', { name: '取消' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '确定' })).toBeInTheDocument();
    first.unmount();

    const second = render(
      <Modal open footer={null} typewriter={false}>
        内容
      </Modal>,
    );
    expect(document.querySelector('.animal-modal__footer')).toBeNull();
    second.unmount();

    render(
      <Modal open footer={<button type="button">自定义</button>} typewriter={false}>
        内容
      </Modal>,
    );
    expect(screen.getByRole('button', { name: '自定义' })).toBeInTheDocument();
  });

  it('messages prop 覆盖默认按钮文案', () => {
    render(
      <Modal open messages={{ cancel: 'Cancel', confirm: 'OK' }} typewriter={false}>
        内容
      </Modal>,
    );
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'OK' })).toBeInTheDocument();
  });

  it('LocaleProvider 提供文案，prop 优先于 Provider', () => {
    render(
      <LocaleProvider value={{ messages: { modal: { cancel: '省取消' } } }}>
        <Modal open messages={{ cancel: 'prop 取消' }} typewriter={false}>
          内容
        </Modal>
      </LocaleProvider>,
    );
    expect(screen.getByRole('button', { name: 'prop 取消' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '确定' })).toBeInTheDocument();
  });

  it('className 与 style 按 §6.7 合并：内部在前，使用方在后', () => {
    render(
      <Modal open className="my-modal" style={{ width: 300 }} typewriter={false}>
        内容
      </Modal>,
    );
    const dialog = screen.getByRole('dialog');
    expect(dialog.className.endsWith('my-modal')).toBe(true);
    expect(dialog.className).toContain('animal-modal');
    expect(dialog.style.width).toBe('300px');
  });

  it('打开时锁滚动，关闭后恢复', () => {
    const { unmount } = render(
      <Modal open typewriter={false}>
        内容
      </Modal>,
    );
    expect(document.body.style.overflow).toBe('hidden');
    unmount();
    expect(document.body.style.overflow).toBe('');
  });
});

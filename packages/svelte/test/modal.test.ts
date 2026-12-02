import { fireEvent, render, screen } from '@testing-library/svelte';
import { createRawSnippet, flushSync } from 'svelte';
import { describe, expect, it, vi } from 'vite-plus/test';

import { Modal } from '../src/modal/index.js';
import ModalLocale from './fixtures/ModalLocale.svelte';

const text = (value: string) =>
  createRawSnippet(() => ({
    render: () => `<span>${value}</span>`,
  }));

function renderModal(props: Record<string, unknown> = {}) {
  return render(Modal, {
    props: { open: true, typewriter: false, children: text('内容'), ...props },
  });
}

describe('Modal', () => {
  it('open=false 时不渲染', () => {
    render(Modal, { props: { open: false, children: text('内容') } });

    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('打开后挂到 body 上，并输出契约的根属性', () => {
    renderModal();

    const dialog = screen.getByRole('dialog');
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(dialog.getAttribute('data-part')).toBe('root');
    expect(dialog.getAttribute('data-state')).toBe('open');
    expect(document.body.contains(dialog)).toBe(true);
    expect(document.body.querySelector('.animal-cursor')).not.toBeNull();
  });

  it('children 也接受纯文本', () => {
    render(Modal, { props: { open: true, typewriter: false, children: '纯内容' } });

    expect(screen.getByText('纯内容')).not.toBeNull();
  });

  it('默认 variant 是 game，并输出修饰符', () => {
    renderModal();

    const dialog = screen.getByRole('dialog');
    expect(dialog.className).toContain('animal-modal--game');
    expect(dialog.querySelector('.animal-modal__body--game')).not.toBeNull();
  });

  it('Esc 触发 onClose', async () => {
    const onClose = vi.fn();
    renderModal({ onClose });

    await fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('点击遮罩关闭，maskClosable=false 时不关闭', async () => {
    const onClose = vi.fn();
    const first = renderModal({ onClose });
    const mask = document.querySelector('.animal-modal__mask') as HTMLElement;

    await fireEvent.click(mask);
    expect(onClose).toHaveBeenCalledTimes(1);
    first.unmount();

    const second = vi.fn();
    renderModal({ maskClosable: false, onClose: second });
    const mask2 = document.querySelector('.animal-modal__mask') as HTMLElement;

    await fireEvent.click(mask2);
    expect(second).not.toHaveBeenCalled();
  });

  it('点击弹窗内容不会触发遮罩关闭', async () => {
    const onClose = vi.fn();
    renderModal({ onClose });

    await fireEvent.click(screen.getByText('内容'));
    expect(onClose).not.toHaveBeenCalled();
  });

  it('footer 三态：不传渲染默认按钮，null 不渲染，snippet 自定义', () => {
    const first = renderModal();
    expect(screen.getByRole('button', { name: '取消' })).not.toBeNull();
    expect(screen.getByRole('button', { name: '确定' })).not.toBeNull();
    first.unmount();

    const second = renderModal({ footer: null });
    expect(document.querySelector('.animal-modal__footer')).toBeNull();
    second.unmount();

    renderModal({
      footer: createRawSnippet(() => ({
        render: () => '<button type="button">自定义</button>',
      })),
    });
    expect(screen.getByRole('button', { name: '自定义' })).not.toBeNull();
  });

  it('messages prop 覆盖默认按钮文案', () => {
    renderModal({ messages: { cancel: 'Cancel', confirm: 'OK' } });

    expect(screen.getByRole('button', { name: 'Cancel' })).not.toBeNull();
    expect(screen.getByRole('button', { name: 'OK' })).not.toBeNull();
  });

  it('LocaleProvider 提供文案，prop 优先于 Provider', () => {
    render(ModalLocale);

    expect(screen.getByRole('button', { name: 'prop 取消' })).not.toBeNull();
    expect(screen.getByRole('button', { name: '确定' })).not.toBeNull();
  });

  it('title 输出 header/title，并关联 aria-labelledby', () => {
    renderModal({ title: '标题' });

    const dialog = screen.getByRole('dialog');
    const title = screen.getByText('标题').closest('.animal-modal__title') as HTMLElement;
    expect(title).not.toBeNull();
    expect(dialog.getAttribute('aria-labelledby')).toBe(title.id);
  });

  it('className 与 style 按 §6.7 合并：内部在前，使用方在后', () => {
    renderModal({ className: 'my-modal', style: 'width: 300px' });

    const dialog = screen.getByRole('dialog');
    expect(dialog.className.endsWith('my-modal')).toBe(true);
    expect(dialog.className).toContain('animal-modal');
    expect((dialog as HTMLElement).style.width).toBe('300px');
  });

  it('打开时锁滚动，关闭后恢复', () => {
    const { unmount } = renderModal();
    expect(document.body.style.overflow).toBe('hidden');

    unmount();
    flushSync();
    expect(document.body.style.overflow).toBe('');
  });
});

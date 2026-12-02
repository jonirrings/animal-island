import { createSignal, flush } from 'solid-js';
import { describe, expect, it, vi } from 'vite-plus/test';

import { EnvironmentProvider, LocaleProvider } from '../src/internal/environment.js';
import { Modal } from '../src/modal/index.js';
import { click, keydown, mount, queryPart } from './helpers.js';

function getDialog(): HTMLElement | null {
  return document.querySelector<HTMLElement>('[role="dialog"]');
}

function footerButtons(): HTMLButtonElement[] {
  const footer = document.querySelector('[data-part="footer"]');
  return footer ? Array.from(footer.querySelectorAll('button')) : [];
}

describe('Modal', () => {
  it('open=false 时不渲染', () => {
    mount(() => <Modal open={false}>内容</Modal>);
    expect(getDialog()).toBeNull();
    expect(document.querySelector('[data-part="mask"]')).toBeNull();
  });

  it('打开后通过 portal 挂到 body 上', () => {
    mount(() => (
      <Modal open typewriter={false}>
        内容
      </Modal>
    ));
    const dialog = getDialog();
    expect(dialog).not.toBeNull();
    expect(dialog!.getAttribute('aria-modal')).toBe('true');
    expect(dialog!.getAttribute('data-state')).toBe('open');
    expect(document.body.contains(dialog!)).toBe(true);
  });

  it('默认 variant 是 game，并输出修饰符与 data-part', () => {
    mount(() => (
      <Modal open typewriter={false}>
        内容
      </Modal>
    ));
    const dialog = getDialog()!;
    expect(dialog.className).toContain('animal-modal');
    expect(dialog.className).toContain('animal-modal--game');
    expect(dialog.getAttribute('data-part')).toBe('root');
    expect(document.querySelector('.animal-modal__mask')).not.toBeNull();
    expect(document.querySelector('.animal-modal__body--game')).not.toBeNull();
  });

  it('variant=default 不输出 game 修饰符', () => {
    mount(() => (
      <Modal open variant="default" typewriter={false}>
        内容
      </Modal>
    ));
    const dialog = getDialog()!;
    expect(dialog.className).not.toContain('animal-modal--game');
    expect(document.querySelector('.animal-modal__body--game')).toBeNull();
  });

  it('title 输出 header/title，并把 aria-labelledby 指向 title', () => {
    mount(() => (
      <Modal open title="标题" typewriter={false}>
        内容
      </Modal>
    ));
    const dialog = getDialog()!;
    expect(queryPart(dialog, 'header')).not.toBeNull();
    const title = queryPart(dialog, 'title')!;
    expect(title.textContent).toBe('标题');
    expect(dialog.getAttribute('aria-labelledby')).toBe(title.id);
    expect(dialog.getAttribute('aria-describedby')).toBe(queryPart(dialog, 'content')!.id);
  });

  it('不传 title 时不渲染 header/title，也不输出 aria-labelledby', () => {
    mount(() => (
      <Modal open typewriter={false}>
        内容
      </Modal>
    ));
    const dialog = getDialog()!;
    expect(queryPart(dialog, 'header')).toBeNull();
    expect(dialog.getAttribute('aria-labelledby')).toBeNull();
  });

  it('Esc 触发 onClose', () => {
    const onClose = vi.fn();
    mount(() => (
      <Modal open onClose={onClose} typewriter={false}>
        内容
      </Modal>
    ));
    keydown(document, 'Escape');
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('点击遮罩关闭，maskClosable=false 时不关闭', () => {
    const onClose = vi.fn();
    const first = mount(() => (
      <Modal open onClose={onClose} typewriter={false}>
        内容
      </Modal>
    ));
    click(document.querySelector('[data-part="mask"]')!);
    expect(onClose).toHaveBeenCalledTimes(1);
    first.dispose();

    const second = vi.fn();
    mount(() => (
      <Modal open maskClosable={false} onClose={second} typewriter={false}>
        内容
      </Modal>
    ));
    click(document.querySelector('[data-part="mask"]')!);
    expect(second).not.toHaveBeenCalled();
  });

  it('点击弹窗内容不会触发遮罩关闭，并调用使用方 onClick', () => {
    const onClose = vi.fn();
    const onClick = vi.fn();
    mount(() => (
      <Modal open onClose={onClose} onClick={onClick} typewriter={false}>
        <p>正文</p>
      </Modal>
    ));
    click(document.querySelector('[data-part="content"]')!);
    expect(onClose).not.toHaveBeenCalled();
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('footer 三态：不传渲染默认按钮，null 不渲染，node 自定义', () => {
    const first = mount(() => (
      <Modal open typewriter={false}>
        内容
      </Modal>
    ));
    expect(footerButtons().map((button) => button.textContent)).toEqual(['取消', '确定']);
    first.dispose();

    mount(() => (
      <Modal open footer={null} typewriter={false}>
        内容
      </Modal>
    ));
    expect(document.querySelector('[data-part="footer"]')).toBeNull();
  });

  it('footer=null 时不渲染 footer，自定义 node 时原样渲染', () => {
    const first = mount(() => (
      <Modal open footer={null} typewriter={false}>
        内容
      </Modal>
    ));
    expect(document.querySelector('[data-part="footer"]')).toBeNull();
    first.dispose();

    mount(() => (
      <Modal open footer={<button type="button">自定义</button>} typewriter={false}>
        内容
      </Modal>
    ));
    expect(footerButtons().map((button) => button.textContent)).toEqual(['自定义']);
  });

  it('默认 footer 的取消调用 onClose，确定调用 onOk', () => {
    const onClose = vi.fn();
    const onOk = vi.fn();
    mount(() => (
      <Modal open onClose={onClose} onOk={onOk} typewriter={false}>
        内容
      </Modal>
    ));
    const [cancel, confirm] = footerButtons();
    click(cancel!);
    click(confirm!);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onOk).toHaveBeenCalledTimes(1);
  });

  it('messages prop 覆盖默认按钮文案', () => {
    mount(() => (
      <Modal open messages={{ cancel: 'Cancel', confirm: 'OK' }} typewriter={false}>
        内容
      </Modal>
    ));
    expect(footerButtons().map((button) => button.textContent)).toEqual(['Cancel', 'OK']);
  });

  it('LocaleProvider 提供文案，prop 优先于 Provider', () => {
    mount(() => (
      <LocaleProvider value={{ messages: { modal: { cancel: '省取消' } } }}>
        <Modal open messages={{ cancel: 'prop 取消' }} typewriter={false}>
          内容
        </Modal>
      </LocaleProvider>
    ));
    expect(footerButtons().map((button) => button.textContent)).toEqual(['prop 取消', '确定']);
  });

  it('class 与 style 按 §6.7 合并：内部在前，使用方在后', () => {
    mount(() => (
      <Modal open class="my-modal" style={{ width: '300px' }} typewriter={false}>
        内容
      </Modal>
    ));
    const dialog = getDialog()!;
    expect(dialog.className).toBe('animal-modal animal-modal--game my-modal');
    expect(dialog.style.width).toBe('300px');
  });

  it('width 数字转成 px，默认 520px', () => {
    const first = mount(() => (
      <Modal open typewriter={false}>
        内容
      </Modal>
    ));
    expect(getDialog()!.style.width).toBe('520px');
    first.dispose();

    mount(() => (
      <Modal open width={300} typewriter={false}>
        内容
      </Modal>
    ));
    expect(getDialog()!.style.width).toBe('300px');
  });

  it('打开时锁滚动，关闭后恢复', () => {
    const mounted = mount(() => (
      <Modal open typewriter={false}>
        内容
      </Modal>
    ));
    expect(document.body.style.overflow).toBe('hidden');
    mounted.dispose();
    expect(document.body.style.overflow).toBe('');
  });

  it('EnvironmentProvider 的 container 作为 portal 挂载点', () => {
    const target = document.createElement('div');
    document.body.appendChild(target);

    mount(() => (
      <EnvironmentProvider value={{ container: target }}>
        <Modal open typewriter={false}>
          内容
        </Modal>
      </EnvironmentProvider>
    ));

    const dialog = target.querySelector('[role="dialog"]');
    expect(dialog).not.toBeNull();
    expect(document.body.contains(target)).toBe(true);

    target.remove();
  });

  it('typewriter=false 时正文立即渲染', () => {
    mount(() => (
      <Modal open typewriter={false}>
        <p>正文</p>
      </Modal>
    ));
    expect(queryPart(document, 'content')!.textContent).toBe('正文');
  });

  it('关闭后移除 Esc 监听并解锁滚动', () => {
    const [open, setOpen] = createSignal(true);
    const onClose = vi.fn();
    mount(() => (
      <Modal open={open()} onClose={onClose} typewriter={false}>
        内容
      </Modal>
    ));

    expect(document.body.style.overflow).toBe('hidden');

    setOpen(false);
    flush();

    expect(getDialog()).toBeNull();
    expect(document.body.style.overflow).toBe('');

    keydown(document, 'Escape');
    expect(onClose).not.toHaveBeenCalled();
  });

  it('打开后焦点进入对话框，关闭后归还', async () => {
    const trigger = document.createElement('button');
    trigger.textContent = 'open';
    document.body.appendChild(trigger);
    trigger.focus();

    const mounted = mount(() => (
      <Modal open typewriter={false}>
        内容
      </Modal>
    ));

    await new Promise((resolve) => setTimeout(resolve, 10));
    const [cancel] = footerButtons();
    expect(document.activeElement).toBe(cancel);

    mounted.dispose();
    expect(document.activeElement).toBe(trigger);
    trigger.remove();
  });

  it('Tab 在对话框内部循环', async () => {
    mount(() => (
      <Modal open typewriter={false}>
        内容
      </Modal>
    ));

    await new Promise((resolve) => setTimeout(resolve, 10));
    const [cancel, confirm] = footerButtons();
    confirm!.focus();

    keydown(document, 'Tab');
    expect(document.activeElement).toBe(cancel);

    keydown(document, 'Tab', { shiftKey: true });
    expect(document.activeElement).toBe(confirm);
  });

  it('受控 open 可以关闭并重新打开', async () => {
    const [open, setOpen] = createSignal(false);
    mount(() => (
      <Modal open={open()} typewriter={false}>
        内容
      </Modal>
    ));
    expect(getDialog()).toBeNull();

    setOpen(true);
    flush();
    expect(getDialog()).not.toBeNull();

    setOpen(false);
    flush();
    expect(getDialog()).toBeNull();
  });
});

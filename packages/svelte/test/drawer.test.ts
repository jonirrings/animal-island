import { fireEvent, render } from '@testing-library/svelte';
import { createRawSnippet, tick } from 'svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';

import { Drawer } from '../src/drawer/index.js';

// Cursor 也带 data-part="root"，嵌套时不能只按 part 查；root 一律带上块类名。
const part = (name: string): HTMLElement | null =>
  document.querySelector<HTMLElement>(
    name === 'root' ? '.animal-drawer[data-part="root"]' : `[data-part="${name}"]`,
  );

const bodySnippet = () =>
  createRawSnippet(() => ({ render: () => '<p>抽屉内容</p>' }));

const mountDrawer = (props: Record<string, unknown> = {}) =>
  render(Drawer, {
    props: { open: true, title: '抽屉标题', children: bodySnippet(), ...props },
  });

describe('Drawer', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    document.body.style.overflow = '';
  });

  it('关闭时面板仍在 DOM 中，但 aria-hidden、inert 且不可聚焦', async () => {
    mountDrawer({ open: false });
    await tick();

    const panel = part('root')!;
    expect(panel).not.toBeNull();
    expect(panel.getAttribute('data-state')).toBe('closed');
    expect(panel.getAttribute('aria-hidden')).toBe('true');
    expect(panel.hasAttribute('inert')).toBe(true);
    expect(panel.className).toBe('animal-drawer animal-drawer--right');
    expect(part('mask')!.getAttribute('data-state')).toBe('closed');
    expect(part('mask')!.hasAttribute('inert')).toBe(true);
  });

  it('打开时 data-state=open，去掉 inert 与 aria-hidden', async () => {
    mountDrawer();
    await tick();

    const panel = part('root')!;
    expect(panel.getAttribute('data-state')).toBe('open');
    expect(panel.getAttribute('aria-hidden')).toBe('false');
    expect(panel.hasAttribute('inert')).toBe(false);
    expect(part('mask')!.getAttribute('data-state')).toBe('open');
    expect(part('body')!.textContent).toBe('抽屉内容');
  });

  it('placement 决定修饰符，width / height 按方向生效', async () => {
    mountDrawer({ placement: 'left', width: 400 });
    await tick();
    expect(part('root')!.className).toBe('animal-drawer animal-drawer--left');
    expect(part('root')!.style.width).toBe('400px');
  });

  it('点击遮罩关闭，点击面板不关闭', async () => {
    let closes = 0;
    mountDrawer({ onClose: () => (closes += 1) });
    await tick();

    await fireEvent.click(part('mask')!);
    expect(closes).toBe(1);

    await fireEvent.click(part('root')!);
    expect(closes).toBe(1);
  });

  it('maskClosable=false 时点遮罩不关闭', async () => {
    let closes = 0;
    mountDrawer({ onClose: () => (closes += 1), maskClosable: false });
    await tick();

    await fireEvent.click(part('mask')!);
    expect(closes).toBe(0);
  });

  it('Esc 关闭，Tab 在面板内循环', async () => {
    let closes = 0;
    mountDrawer({ onClose: () => (closes += 1) });
    await tick();

    const closeButton = part('close')!;
    closeButton.focus();
    expect(document.activeElement).toBe(closeButton);

    await fireEvent.keyDown(document, { key: 'Tab' });
    expect(document.activeElement).toBe(closeButton);

    await fireEvent.keyDown(document, { key: 'Escape' });
    expect(closes).toBe(1);
  });

  it('title 决定 aria-labelledby；无 title 时不渲染 header', async () => {
    mountDrawer();
    await tick();
    const panel = part('root')!;
    const title = part('title')!;
    expect(title.textContent).toBe('抽屉标题');
    expect(panel.getAttribute('aria-labelledby')).toBe(title.id);

    document.querySelector('.animal-drawer')?.remove();
    render(Drawer, { props: { open: true, children: bodySnippet() } });
    await tick();
    const panels = document.querySelectorAll<HTMLElement>('.animal-drawer[data-part="root"]');
    const untitled = panels[panels.length - 1];
    expect(untitled.hasAttribute('aria-labelledby')).toBe(false);
    expect(untitled.querySelector('[data-part="header"]')).toBeNull();
  });

  it('关闭按钮的可访问名来自 messages', async () => {
    mountDrawer({ messages: { closeAria: '收起抽屉' } });
    await tick();
    expect(part('close')!.getAttribute('aria-label')).toBe('收起抽屉');
  });

  it('footer 传节点才渲染', async () => {
    mountDrawer({ footer: '确定' });
    await tick();
    const footers = document.querySelectorAll<HTMLElement>('[data-part="footer"]');
    expect(footers[footers.length - 1].textContent).toBe('确定');

    render(Drawer, {
      props: { open: true, title: '无 footer', footer: null, children: bodySnippet() },
    });
    await tick();
    const panels = document.querySelectorAll<HTMLElement>('.animal-drawer[data-part="root"]');
    expect(panels[panels.length - 1].querySelector('[data-part="footer"]')).toBeNull();
  });

  it('打开时锁 body 滚动', async () => {
    mountDrawer();
    await tick();
    expect(document.body.style.overflow).toBe('hidden');
  });

  it('打开后焦点进入面板', async () => {
    mountDrawer();
    await tick();
    vi.advanceTimersByTime(10);
    expect(part('root')!.contains(document.activeElement)).toBe(true);
  });

  it('className 追加在面板类名之后，尺寸与 style 合并', async () => {
    mountDrawer({ className: 'mine', style: 'background: red' });
    await tick();
    const panel = part('root')!;

    expect(panel.className).toBe('animal-drawer animal-drawer--right mine');
    expect(panel.style.background).toBe('red');
    expect(panel.style.width).toBe('378px');
  });
});

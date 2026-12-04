import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';

import { Drawer } from '../src/drawer/index.js';
import { flush, mount } from './helpers.js';

// Cursor 也带 data-part="root"，嵌套时不能只按 part 查；root 一律带上块类名。
const part = (name: string): HTMLElement | null =>
  document.querySelector<HTMLElement>(
    name === 'root' ? '.animal-drawer[data-part="root"]' : `[data-part="${name}"]`,
  );

const mountDrawer = (props: Record<string, unknown> = {}) =>
  mount(() => (
    <Drawer open title="抽屉标题" {...props}>
      <p>抽屉内容</p>
    </Drawer>
  ));

describe('Drawer', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    document.body.style.overflow = '';
  });

  it('关闭时面板仍在 DOM 中，但 aria-hidden、inert 且不可聚焦', () => {
    mountDrawer({ open: false });
    flush();

    const panel = part('root')!;
    expect(panel).not.toBeNull();
    expect(panel.getAttribute('data-state')).toBe('closed');
    expect(panel.getAttribute('aria-hidden')).toBe('true');
    expect(panel.hasAttribute('inert')).toBe(true);
    expect(panel.className).toBe('animal-drawer animal-drawer--right');
    expect(part('mask')!.getAttribute('data-state')).toBe('closed');
    expect(part('mask')!.hasAttribute('inert')).toBe(true);
  });

  it('打开时 data-state=open，去掉 inert 与 aria-hidden', () => {
    mountDrawer();
    flush();

    const panel = part('root')!;
    expect(panel.getAttribute('data-state')).toBe('open');
    expect(panel.getAttribute('aria-hidden')).toBe('false');
    expect(panel.hasAttribute('inert')).toBe(false);
    expect(part('mask')!.getAttribute('data-state')).toBe('open');
    expect(part('body')!.textContent).toBe('抽屉内容');
  });

  it('placement 决定修饰符，width / height 按方向生效', () => {
    mountDrawer({ placement: 'left', width: 400 });
    flush();
    expect(part('root')!.className).toBe('animal-drawer animal-drawer--left');
    expect(part('root')!.style.width).toBe('400px');
  });

  it('点击遮罩关闭，点击面板不关闭', () => {
    let closes = 0;
    mountDrawer({ onClose: () => (closes += 1) });
    flush();

    part('mask')!.click();
    flush();
    expect(closes).toBe(1);

    part('root')!.click();
    flush();
    expect(closes).toBe(1);
  });

  it('maskClosable=false 时点遮罩不关闭', () => {
    let closes = 0;
    mountDrawer({ onClose: () => (closes += 1), maskClosable: false });
    flush();

    part('mask')!.click();
    flush();
    expect(closes).toBe(0);
  });

  it('Esc 关闭，Tab 在面板内循环', () => {
    let closes = 0;
    mountDrawer({ onClose: () => (closes += 1) });
    flush();

    const closeButton = part('close')!;
    closeButton.focus();
    expect(document.activeElement).toBe(closeButton);

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
    expect(document.activeElement).toBe(closeButton);

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    flush();
    expect(closes).toBe(1);
  });

  it('title 决定 aria-labelledby；无 title 时不渲染 header', () => {
    mountDrawer();
    flush();
    const panel = part('root')!;
    const title = part('title')!;
    expect(title.textContent).toBe('抽屉标题');
    expect(panel.getAttribute('aria-labelledby')).toBe(title.id);

    mount(() => (
      <Drawer open>
        <p>无标题</p>
      </Drawer>
    ));
    flush();
    const panels = document.querySelectorAll<HTMLElement>('.animal-drawer[data-part="root"]');
    const untitled = panels[panels.length - 1];
    expect(untitled.hasAttribute('aria-labelledby')).toBe(false);
    expect(untitled.querySelector('[data-part="header"]')).toBeNull();
  });

  it('关闭按钮的可访问名来自 messages', () => {
    mountDrawer({ messages: { closeAria: '收起抽屉' } });
    flush();
    expect(part('close')!.getAttribute('aria-label')).toBe('收起抽屉');
  });

  it('footer 传节点才渲染', () => {
    mountDrawer({ footer: <button type="button">确定</button> });
    flush();
    const footers = document.querySelectorAll<HTMLElement>('[data-part="footer"]');
    expect(footers[footers.length - 1].textContent).toBe('确定');

    mount(() => (
      <Drawer open title="无 footer" footer={null}>
        <p>内容</p>
      </Drawer>
    ));
    flush();
    const panels = document.querySelectorAll<HTMLElement>('.animal-drawer[data-part="root"]');
    expect(panels[panels.length - 1].querySelector('[data-part="footer"]')).toBeNull();
  });

  it('打开时锁 body 滚动，关闭后释放', () => {
    const { dispose } = mountDrawer();
    flush();
    expect(document.body.style.overflow).toBe('hidden');

    dispose();
    flush();
    expect(document.body.style.overflow).toBe('');
  });

  it('打开后焦点进入面板，关闭后归还给之前的元素', () => {
    const opener = document.createElement('button');
    document.body.appendChild(opener);
    opener.focus();

    const { dispose } = mountDrawer();
    flush();
    vi.advanceTimersByTime(10);
    expect(part('root')!.contains(document.activeElement)).toBe(true);

    dispose();
    flush();
    expect(document.activeElement).toBe(opener);

    opener.remove();
  });

  it('class 追加在面板类名之后，style 与尺寸合并', () => {
    mountDrawer({ class: 'mine', style: { background: 'red' } });
    flush();
    const panel = part('root')!;

    expect(panel.className).toBe('animal-drawer animal-drawer--right mine');
    expect(panel.style.background).toBe('red');
    expect(panel.style.width).toBe('378px');
  });
});

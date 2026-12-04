import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';

import { Drawer } from '../src/drawer/index.js';

// Cursor 也带 data-part="root"，嵌套时不能只按 part 查；root 一律带上块类名。
const part = (name: string) =>
  document.querySelector<HTMLElement>(
    name === 'root'
      ? '.animal-drawer[data-part="root"]'
      : `[data-part="${name}"]`,
  );

const renderDrawer = (props: Record<string, unknown> = {}) =>
  render(
    <Drawer open title="抽屉标题" {...props}>
      <p>抽屉内容</p>
    </Drawer>,
  );

describe('Drawer', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    document.body.style.overflow = '';
  });

  it('关闭时面板仍在 DOM 中，但 aria-hidden、inert 且不可聚焦', () => {
    renderDrawer({ open: false });

    const panel = part('root')!;
    const mask = part('mask')!;
    expect(panel).not.toBeNull();
    expect(panel.getAttribute('data-state')).toBe('closed');
    expect(panel.getAttribute('aria-hidden')).toBe('true');
    expect(panel.hasAttribute('inert')).toBe(true);
    expect(panel.className).toBe('animal-drawer animal-drawer--right');
    expect(mask.getAttribute('data-state')).toBe('closed');
    expect(mask.hasAttribute('inert')).toBe(true);
  });

  it('打开时 data-state=open，去掉 inert 与 aria-hidden', () => {
    renderDrawer();

    const panel = part('root')!;
    expect(panel.getAttribute('data-state')).toBe('open');
    expect(panel.getAttribute('aria-hidden')).toBe('false');
    expect(panel.hasAttribute('inert')).toBe(false);
    expect(part('mask')!.getAttribute('data-state')).toBe('open');
    expect(part('body')!.textContent).toBe('抽屉内容');
  });

  it('placement 决定修饰符，width / height 按方向生效', () => {
    renderDrawer({ placement: 'left', width: 400 });
    expect(part('root')!.className).toBe('animal-drawer animal-drawer--left');
    expect(part('root')!.style.width).toBe('400px');

    renderDrawer({ placement: 'top', height: '50vh' });
    const panels = document.querySelectorAll<HTMLElement>('.animal-drawer[data-part="root"]');
    const top = panels[panels.length - 1];
    expect(top.className).toBe('animal-drawer animal-drawer--top');
    expect(top.style.height).toBe('50vh');
    expect(top.style.width).toBe('');
  });

  it('点击遮罩关闭，点击面板不关闭', () => {
    const onClose = vi.fn();
    renderDrawer({ onClose });

    fireEvent.click(part('mask')!);
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.click(part('root')!);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('maskClosable=false 时点遮罩不关闭', () => {
    const onClose = vi.fn();
    renderDrawer({ onClose, maskClosable: false });

    fireEvent.click(part('mask')!);
    expect(onClose).not.toHaveBeenCalled();
  });

  it('Esc 关闭，Tab 在面板内循环', () => {
    const onClose = vi.fn();
    renderDrawer({ onClose });

    const closeButton = part('close')!;
    closeButton.focus();
    expect(document.activeElement).toBe(closeButton);

    fireEvent.keyDown(document, { key: 'Tab' });
    // 只有一个可聚焦元素时，Tab 会留在它身上。
    expect(document.activeElement).toBe(closeButton);

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('title 决定 aria-labelledby；无 title 时不渲染 header', () => {
    renderDrawer();
    const panel = part('root')!;
    const title = part('title')!;

    expect(title.textContent).toBe('抽屉标题');
    expect(panel.getAttribute('aria-labelledby')).toBe(title.id);

    render(
      <Drawer open>
        <p>无标题</p>
      </Drawer>,
    );
    const panels = document.querySelectorAll<HTMLElement>('.animal-drawer[data-part="root"]');
    const untitled = panels[panels.length - 1];
    expect(untitled.hasAttribute('aria-labelledby')).toBe(false);
    expect(
      untitled.querySelector('[data-part="header"]'),
    ).toBeNull();
  });

  it('关闭按钮的可访问名来自 messages', () => {
    renderDrawer({ messages: { closeAria: '收起抽屉' } });

    expect(part('close')!.getAttribute('aria-label')).toBe('收起抽屉');
  });

  it('footer 传节点才渲染', () => {
    renderDrawer({ footer: <button type="button">确定</button> });
    expect(part('footer')!.textContent).toBe('确定');

    render(
      <Drawer open title="无 footer" footer={null}>
        <p>内容</p>
      </Drawer>,
    );
    const panels = document.querySelectorAll<HTMLElement>('.animal-drawer[data-part="root"]');
    const last = panels[panels.length - 1];
    expect(last.querySelector('[data-part="footer"]')).toBeNull();
  });

  it('打开时锁 body 滚动，关闭后释放', () => {
    const { rerender } = renderDrawer();
    expect(document.body.style.overflow).toBe('hidden');

    rerender(
      <Drawer open={false} title="抽屉标题">
        <p>抽屉内容</p>
      </Drawer>,
    );
    expect(document.body.style.overflow).toBe('');
  });

  it('打开后焦点进入面板，关闭后归还给之前的元素', () => {
    const opener = document.createElement('button');
    document.body.appendChild(opener);
    opener.focus();

    const { rerender } = renderDrawer();
    act(() => {
      vi.advanceTimersByTime(10);
    });
    expect(part('root')!.contains(document.activeElement)).toBe(true);

    rerender(
      <Drawer open={false} title="抽屉标题">
        <p>抽屉内容</p>
      </Drawer>,
    );
    expect(document.activeElement).toBe(opener);

    opener.remove();
  });

  it('className 追加在面板类名之后，style 与尺寸合并', () => {
    renderDrawer({ className: 'mine', style: { background: 'red' } });
    const panel = part('root')!;

    expect(panel.className).toBe('animal-drawer animal-drawer--right mine');
    expect(panel.style.background).toBe('red');
    expect(panel.style.width).toBe('378px');
  });

  it('pushBackground=false 时不改动页面其余元素', () => {
    const page = document.createElement('div');
    document.body.appendChild(page);

    renderDrawer({ pushBackground: false });
    act(() => {
      vi.advanceTimersByTime(20);
    });

    expect(page.style.transform).toBe('');
    page.remove();
  });
});

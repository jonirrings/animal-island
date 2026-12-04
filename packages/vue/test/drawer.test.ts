import { enableAutoUnmount, mount } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { nextTick } from 'vue';

import { Drawer } from '../src/drawer/index.js';

enableAutoUnmount(afterEach);

// Cursor 也带 data-part="root"，嵌套时不能只按 part 查；root 一律带上块类名。
const part = (name: string): HTMLElement | null =>
  document.querySelector<HTMLElement>(
    name === 'root' ? '.animal-drawer[data-part="root"]' : `[data-part="${name}"]`,
  );

const mountDrawer = (props: Record<string, unknown> = {}) =>
  mount(Drawer, {
    attachTo: document.body,
    props: { open: true, title: '抽屉标题', ...props },
    slots: { default: '<p>抽屉内容</p>' },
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
    await nextTick();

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
    await nextTick();

    const panel = part('root')!;
    expect(panel.getAttribute('data-state')).toBe('open');
    expect(panel.getAttribute('aria-hidden')).toBe('false');
    expect(panel.hasAttribute('inert')).toBe(false);
    expect(part('mask')!.getAttribute('data-state')).toBe('open');
    expect(part('body')!.textContent).toBe('抽屉内容');
  });

  it('placement 决定修饰符，width / height 按方向生效', async () => {
    mountDrawer({ placement: 'left', width: 400 });
    await nextTick();
    expect(part('root')!.className).toBe('animal-drawer animal-drawer--left');
    expect(part('root')!.style.width).toBe('400px');

    document.querySelector('.animal-drawer')?.remove();
    mountDrawer({ placement: 'top', height: '50vh' });
    await nextTick();
    const panels = document.querySelectorAll<HTMLElement>('.animal-drawer[data-part="root"]');
    const top = panels[panels.length - 1];
    expect(top.className).toBe('animal-drawer animal-drawer--top');
    expect(top.style.height).toBe('50vh');
    expect(top.style.width).toBe('');
  });

  it('点击遮罩关闭，点击面板不关闭', async () => {
    const wrapper = mountDrawer();
    await nextTick();

    part('mask')!.click();
    await nextTick();
    expect(wrapper.emitted('close')).toHaveLength(1);

    part('root')!.click();
    await nextTick();
    expect(wrapper.emitted('close')).toHaveLength(1);
  });

  it('maskClosable=false 时点遮罩不关闭', async () => {
    const wrapper = mountDrawer({ maskClosable: false });
    await nextTick();

    part('mask')!.click();
    await nextTick();
    expect(wrapper.emitted('close')).toBeUndefined();
  });

  it('Esc 关闭，Tab 在面板内循环', async () => {
    const wrapper = mountDrawer();
    await nextTick();

    const closeButton = part('close')!;
    closeButton.focus();
    expect(document.activeElement).toBe(closeButton);

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
    expect(document.activeElement).toBe(closeButton);

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await nextTick();
    expect(wrapper.emitted('close')).toHaveLength(1);
    expect(wrapper.emitted('update:open')).toEqual([[false]]);
  });

  it('title 决定 aria-labelledby；无 title 时不渲染 header', async () => {
    mountDrawer();
    await nextTick();
    const panel = part('root')!;
    const title = part('title')!;
    expect(title.textContent).toBe('抽屉标题');
    expect(panel.getAttribute('aria-labelledby')).toBe(title.id);

    document.querySelector('.animal-drawer')?.remove();
    mount(Drawer, { attachTo: document.body, props: { open: true }, slots: { default: '<p>x</p>' } });
    await nextTick();
    const panels = document.querySelectorAll<HTMLElement>('.animal-drawer[data-part="root"]');
    const untitled = panels[panels.length - 1];
    expect(untitled.hasAttribute('aria-labelledby')).toBe(false);
    expect(untitled.querySelector('[data-part="header"]')).toBeNull();
  });

  it('关闭按钮的可访问名来自 messages', async () => {
    mountDrawer({ messages: { closeAria: '收起抽屉' } });
    await nextTick();
    expect(part('close')!.getAttribute('aria-label')).toBe('收起抽屉');
  });

  it('footer 传节点才渲染', async () => {
    mount(Drawer, {
      attachTo: document.body,
      props: { open: true, title: '有 footer', footer: '确定' },
      slots: { default: '<p>x</p>' },
    });
    await nextTick();
    expect(part('footer')!.textContent).toBe('确定');

    document.querySelector('.animal-drawer')?.remove();
    mount(Drawer, {
      attachTo: document.body,
      props: { open: true, title: '无 footer', footer: null },
      slots: { default: '<p>x</p>' },
    });
    await nextTick();
    const panels = document.querySelectorAll<HTMLElement>('.animal-drawer[data-part="root"]');
    expect(panels[panels.length - 1].querySelector('[data-part="footer"]')).toBeNull();
  });

  it('打开时锁 body 滚动，关闭后释放', async () => {
    const wrapper = mountDrawer();
    await nextTick();
    expect(document.body.style.overflow).toBe('hidden');

    await wrapper.setProps({ open: false });
    await nextTick();
    expect(document.body.style.overflow).toBe('');
  });

  it('打开后焦点进入面板，关闭后归还给之前的元素', async () => {
    const opener = document.createElement('button');
    document.body.appendChild(opener);
    opener.focus();

    const wrapper = mountDrawer();
    await nextTick();
    vi.advanceTimersByTime(10);
    expect(part('root')!.contains(document.activeElement)).toBe(true);

    await wrapper.setProps({ open: false });
    await nextTick();
    expect(document.activeElement).toBe(opener);

    opener.remove();
  });

  it('className 追加在面板类名之后，style 与尺寸合并', async () => {
    mountDrawer({ className: 'mine', style: { background: 'red' } });
    await nextTick();
    const panel = part('root')!;

    expect(panel.className).toBe('animal-drawer animal-drawer--right mine');
    expect(panel.style.background).toBe('red');
    expect(panel.style.width).toBe('378px');
  });
});

import { enableAutoUnmount, mount } from '@vue/test-utils';
import { h, nextTick } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';

import { EnvironmentProvider, LocaleProvider } from '../src/internal/environment.js';
import { Modal } from '../src/modal/index.js';

enableAutoUnmount(afterEach);
afterEach(() => {
  vi.useRealTimers();
});

function dialog(): HTMLElement | null {
  return document.querySelector('[role="dialog"]');
}

function footerLabels(): string[] {
  return Array.from(document.querySelectorAll('.animal-modal__footer button')).map(
    (button) => button.textContent?.trim() ?? '',
  );
}

function keydown(key: string, shiftKey = false) {
  document.dispatchEvent(new KeyboardEvent('keydown', { key, shiftKey, bubbles: true }));
}

describe('Modal', () => {
  it('open=false 时不渲染', () => {
    mount(Modal, { props: { open: false }, slots: { default: '内容' } });

    expect(dialog()).toBeNull();
  });

  it('打开后通过 Teleport 挂到 body 上', () => {
    mount(Modal, { props: { open: true, typewriter: false }, slots: { default: '内容' } });

    const root = dialog();
    expect(root).not.toBeNull();
    expect(root?.getAttribute('aria-modal')).toBe('true');
    expect(root?.getAttribute('data-part')).toBe('root');
    expect(root?.getAttribute('data-state')).toBe('open');
    expect(document.body.contains(root)).toBe(true);
    expect(document.body.querySelector('.animal-cursor')).not.toBeNull();
  });

  it('默认 variant 是 game，并输出修饰符', () => {
    mount(Modal, { props: { open: true, typewriter: false }, slots: { default: '内容' } });

    expect(dialog()?.className).toContain('animal-modal--game');
  });

  it('variant=default 时不输出 game 修饰符', () => {
    mount(Modal, {
      props: { open: true, variant: 'default', typewriter: false },
      slots: { default: '内容' },
    });

    expect(dialog()?.className).not.toContain('animal-modal--game');
  });

  it('Esc 触发 onClose', () => {
    const onClose = vi.fn();
    const wrapper = mount(Modal, {
      props: { open: true, onClose, typewriter: false },
      slots: { default: '内容' },
    });

    keydown('Escape');

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(wrapper.emitted('close')).toHaveLength(1);
    expect(wrapper.emitted('update:open')).toEqual([[false]]);
  });

  it('点击遮罩关闭，maskClosable=false 时不关闭', () => {
    const onClose = vi.fn();
    mount(Modal, {
      props: { open: true, onClose, typewriter: false },
      slots: { default: '内容' },
    });

    const mask = document.querySelector('.animal-modal__mask') as HTMLElement;
    mask.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(onClose).toHaveBeenCalledTimes(1);

    const third = vi.fn();
    mount(Modal, {
      props: { open: true, maskClosable: false, onClose: third, typewriter: false },
      slots: { default: '内容' },
    });
    const masks = document.querySelectorAll('.animal-modal__mask');
    const mask2 = masks[masks.length - 1] as HTMLElement;
    mask2.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(third).not.toHaveBeenCalled();
  });

  it('点击弹窗内容不会触发遮罩关闭，并调用 onClick', () => {
    const onClose = vi.fn();
    const onClick = vi.fn();
    mount(Modal, {
      props: { open: true, onClose, onClick, typewriter: false },
      slots: { default: () => h('p', { class: 'body-text' }, '正文') },
    });

    const text = document.querySelector('.body-text') as HTMLElement;
    text.dispatchEvent(new MouseEvent('click', { bubbles: true }));

    expect(onClose).not.toHaveBeenCalled();
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('footer 三态：不传渲染默认按钮，null 不渲染', () => {
    mount(Modal, { props: { open: true, typewriter: false }, slots: { default: '内容' } });

    expect(footerLabels()).toEqual(['取消', '确定']);
  });

  it('footer=null 时不渲染 footer', () => {
    mount(Modal, {
      props: { open: true, footer: null, typewriter: false },
      slots: { default: '内容' },
    });

    expect(document.querySelector('.animal-modal__footer')).toBeNull();
  });

  it('footer 为节点时渲染自定义内容', () => {
    mount(Modal, {
      props: {
        open: true,
        footer: h('button', { type: 'button', class: 'custom-footer' }, '自定义'),
        typewriter: false,
      },
      slots: { default: '内容' },
    });

    expect(document.querySelector('.custom-footer')?.textContent).toBe('自定义');
    expect(footerLabels()).toEqual(['自定义']);
  });

  it('footer 插槽优先渲染自定义内容', () => {
    mount(Modal, {
      props: { open: true, typewriter: false },
      slots: {
        default: '内容',
        footer: () => h('button', { type: 'button', class: 'slot-footer' }, '插槽'),
      },
    });

    expect(document.querySelector('.slot-footer')?.textContent).toBe('插槽');
  });

  it('默认 footer 的确定按钮触发 ok', () => {
    const onOk = vi.fn();
    const wrapper = mount(Modal, {
      props: { open: true, onOk, typewriter: false },
      slots: { default: '内容' },
    });

    const confirm = document.querySelectorAll<HTMLElement>(
      '.animal-modal__footer button',
    )[1];
    confirm?.dispatchEvent(new MouseEvent('click', { bubbles: true }));

    expect(wrapper.emitted('ok')).toHaveLength(1);
  });

  it('messages prop 覆盖默认按钮文案', () => {
    mount(Modal, {
      props: {
        open: true,
        typewriter: false,
        messages: { cancel: 'Cancel', confirm: 'OK' },
      },
      slots: { default: '内容' },
    });

    expect(footerLabels()).toEqual(['Cancel', 'OK']);
  });

  it('LocaleProvider 提供文案，prop 优先于 Provider', () => {
    mount(LocaleProvider, {
      props: { value: { messages: { modal: { cancel: '省取消' } } } },
      slots: {
        default: () =>
          h(
            Modal,
            { open: true, typewriter: false, messages: { cancel: 'prop 取消' } },
            () => '内容',
          ),
      },
    });

    expect(footerLabels()).toEqual(['prop 取消', '确定']);
  });

  it('className 与 style 按 §6.7 合并：内部在前，使用方在后', () => {
    mount(Modal, {
      props: { open: true, typewriter: false },
      attrs: { class: 'my-modal', style: { width: '300px' } },
      slots: { default: '内容' },
    });

    const root = dialog() as HTMLElement;
    expect(root.className).toContain('animal-modal');
    expect(root.className.endsWith('my-modal')).toBe(true);
    expect(root.style.width).toBe('300px');
  });

  it('width 数字转 px，使用方 style 可覆盖', () => {
    mount(Modal, {
      props: { open: true, width: 640, typewriter: false },
      slots: { default: '内容' },
    });

    expect((dialog() as HTMLElement).style.width).toBe('640px');
  });

  it('打开时锁滚动，关闭后恢复', () => {
    const wrapper = mount(Modal, {
      props: { open: true, typewriter: false },
      slots: { default: '内容' },
    });
    expect(document.body.style.overflow).toBe('hidden');

    wrapper.unmount();
    expect(document.body.style.overflow).toBe('');
  });

  it('默认 footer 的取消按钮触发 close 并写回 update:open', () => {
    const wrapper = mount(Modal, {
      props: { open: true, typewriter: false },
      slots: { default: '内容' },
    });

    const cancel = document.querySelectorAll<HTMLElement>('.animal-modal__footer button')[0];
    cancel.dispatchEvent(new MouseEvent('click', { bubbles: true }));

    expect(wrapper.emitted('close')).toHaveLength(1);
    expect(wrapper.emitted('update:open')).toEqual([[false]]);
  });

  it('typewriter 默认开启：正文逐字出现', async () => {
    vi.useFakeTimers();
    mount(Modal, {
      props: { open: true, typeSpeed: 10 },
      slots: { default: () => 'abc' },
    });

    const content = () => document.querySelector('.animal-modal__content');
    expect(content()?.textContent).toBe('');

    await vi.advanceTimersByTimeAsync(20);
    await nextTick();
    expect(content()?.textContent).toBe('ab');

    await vi.advanceTimersByTimeAsync(20);
    await nextTick();
    expect(content()?.textContent).toBe('abc');

    vi.useRealTimers();
  });

  it('打开时把焦点送进对话框，Tab 在内部循环', async () => {
    mount(Modal, { props: { open: true, typewriter: false }, slots: { default: '内容' } });

    await new Promise((resolve) => window.setTimeout(resolve, 10));

    const buttons = document.querySelectorAll<HTMLElement>('.animal-modal__footer button');
    expect(buttons).toHaveLength(2);
    expect(document.activeElement).toBe(buttons[0]);

    buttons[1].focus();
    keydown('Tab');
    expect(document.activeElement).toBe(buttons[0]);

    keydown('Tab', true);
    expect(document.activeElement).toBe(buttons[1]);
  });

  it('关闭后把焦点还给打开前的元素', async () => {
    const trigger = document.createElement('button');
    trigger.textContent = '打开';
    document.body.appendChild(trigger);
    trigger.focus();

    const wrapper = mount(Modal, {
      props: { open: true, typewriter: false },
      slots: { default: '内容' },
    });
    await new Promise((resolve) => window.setTimeout(resolve, 10));
    expect(document.activeElement).not.toBe(trigger);

    await wrapper.setProps({ open: false });
    expect(document.activeElement).toBe(trigger);

    trigger.remove();
  });

  it('EnvironmentProvider 指定 container 时挂到该容器', () => {
    const host = document.createElement('div');
    document.body.appendChild(host);

    mount(EnvironmentProvider, {
      props: { value: { container: host } },
      slots: {
        default: () => h(Modal, { open: true, typewriter: false }, () => '内容'),
      },
    });

    expect(host.querySelector('.animal-modal')).not.toBeNull();

    host.remove();
  });
});

import { enableAutoUnmount, mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import { nextTick } from 'vue';

import { Image } from '../src/image/index.js';

enableAutoUnmount(afterEach);

const SRC = 'https://example.test/beach.png';

const part = (name: string) => document.querySelector<HTMLElement>(`[data-part="${name}"]`);

/** 预览通过 Teleport 挂到 body，因此每次都把组件挂进 document。 */
const mountImage = (options: Parameters<typeof mount>[1]) =>
  mount(Image, { attachTo: document.body, ...options });

describe('Image', () => {
  it('preview 默认开启：root 是 button，img 带 src / alt', () => {
    mountImage({ props: { src: SRC, alt: '海滩' } });
    const root = part('root')!;

    expect(root.tagName).toBe('BUTTON');
    expect(root.getAttribute('type')).toBe('button');
    expect(root.hasAttribute('data-previewable')).toBe(true);
    expect(root.className).toBe('animal-image animal-image--default');

    const img = part('img') as HTMLImageElement;
    expect(img.tagName).toBe('IMG');
    expect(img.getAttribute('src')).toBe(SRC);
    expect(img.getAttribute('alt')).toBe('海滩');
  });

  it('加载完成与失败分别更新状态', async () => {
    const onLoad = vi.fn();
    const onError = vi.fn();
    const wrapper = mountImage({ props: { src: SRC, alt: '海滩', onLoad, onError } });

    await wrapper.find('[data-part="img"]').trigger('load');
    expect(onLoad).toHaveBeenCalledTimes(1);
    expect(part('root')!.hasAttribute('data-loaded')).toBe(true);

    await wrapper.find('[data-part="img"]').trigger('error');
    expect(onError).toHaveBeenCalledTimes(1);
    expect(part('root')!.tagName).toBe('SPAN');
    expect(part('root')!.getAttribute('aria-label')).toBe('海滩');
    expect(part('root')!.hasAttribute('data-error')).toBe(true);
    expect(part('errorText')!.textContent).toBe('图片加载失败');
  });

  it('点击打开预览：遮罩挂到 body，焦点落到关闭按钮', async () => {
    const wrapper = mountImage({
      props: { src: SRC, alt: '海滩' },
      attachTo: document.body,
    });

    await wrapper.find('[data-part="root"]').trigger('click');
    await nextTick();

    const mask = part('mask')!;
    expect(mask).not.toBeNull();
    expect(mask.parentElement).toBe(document.body);
    expect(part('dialog')!.getAttribute('aria-label')).toBe('查看图片：海滩');
    expect(part('previewImg')!.getAttribute('src')).toBe(SRC);
    expect(document.activeElement).toBe(part('close'));
    expect(document.body.style.overflow).toBe('hidden');
  });

  it('Escape 关闭预览、解锁滚动并恢复焦点', async () => {
    const wrapper = mountImage({
      props: { src: SRC, alt: '海滩' },
      attachTo: document.body,
    });
    const trigger = part('root')!;
    trigger.focus();
    await wrapper.find('[data-part="root"]').trigger('click');
    await nextTick();

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await nextTick();

    expect(part('mask')).toBeNull();
    expect(document.body.style.overflow).toBe('');
    expect(document.activeElement).toBe(trigger);
  });

  it('点遮罩关闭，点对话框不关闭', async () => {
    const wrapper = mountImage({
      props: { src: SRC, alt: '海滩' },
      attachTo: document.body,
    });
    await wrapper.find('[data-part="root"]').trigger('click');
    await nextTick();

    part('dialog')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await nextTick();
    expect(part('mask')).not.toBeNull();

    part('mask')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await nextTick();
    expect(part('mask')).toBeNull();
  });

  it('preview=false 时 root 是 span，不渲染按钮', () => {
    mountImage({ props: { src: SRC, alt: '海滩', preview: false } });
    const root = part('root')!;

    expect(root.tagName).toBe('SPAN');
    expect(root.hasAttribute('data-previewable')).toBe(false);
    expect(document.querySelector('button')).toBeNull();
  });

  it('stamp 相框在右上角渲染年份', () => {
    mountImage({ props: { src: SRC, variant: 'stamp', stampYear: '2026' } });

    expect(part('root')!.className).toBe('animal-image animal-image--stamp');
    expect(part('stampYear')!.textContent).toBe('2026');
  });

  it('color 只在 bordered 相框上成为修饰符类名', () => {
    const wrapper = mountImage({ props: { src: SRC, color: 'app-teal' } });
    expect(part('root')!.className).toBe('animal-image animal-image--default');

    void wrapper.setProps({ variant: 'bordered' });
    return nextTick().then(() => {
      expect(part('root')!.className).toBe(
        'animal-image animal-image--bordered animal-image--app-teal',
      );
    });
  });

  it('lazy 映射到原生 loading', () => {
    mountImage({ props: { src: SRC, lazy: true } });
    expect(part('img')!.getAttribute('loading')).toBe('lazy');
  });

  it('messages 可覆盖文案与预览标题', async () => {
    const wrapper = mountImage({
      props: {
        src: SRC,
        alt: '海滩',
        messages: { previewAriaAlt: 'View {alt}', closeAria: 'Close', errorText: 'Broken' },
      },
      attachTo: document.body,
    });

    await wrapper.find('[data-part="root"]').trigger('click');
    await nextTick();
    expect(part('dialog')!.getAttribute('aria-label')).toBe('View 海滩');
    expect(part('close')!.getAttribute('aria-label')).toBe('Close');

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await nextTick();
    await wrapper.find('[data-part="img"]').trigger('error');
    expect(part('errorText')!.textContent).toBe('Broken');
  });

  it('class 追加在 root 类名之后', () => {
    mountImage({ props: { src: SRC }, attrs: { class: 'mine' } });
    expect(part('root')!.className).toBe('animal-image animal-image--default mine');
  });
});

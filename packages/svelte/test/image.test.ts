import { fireEvent, render } from '@testing-library/svelte';
import { tick } from 'svelte';
import { describe, expect, it, vi } from 'vite-plus/test';

import { Image } from '../src/image/index.js';

const SRC = 'https://example.test/beach.png';

const part = (name: string) => document.querySelector<HTMLElement>(`[data-part="${name}"]`);

describe('Image', () => {
  it('preview 默认开启：root 是 button，img 带 src / alt', async () => {
    render(Image, { props: { src: SRC, alt: '海滩' } });
    await tick();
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
    render(Image, { props: { src: SRC, alt: '海滩', onLoad, onError } });
    await tick();

    await fireEvent.load(part('img')!);
    expect(onLoad).toHaveBeenCalledTimes(1);
    expect(part('root')!.hasAttribute('data-loaded')).toBe(true);

    await fireEvent.error(part('img')!);
    expect(onError).toHaveBeenCalledTimes(1);
    expect(part('root')!.tagName).toBe('SPAN');
    expect(part('root')!.getAttribute('aria-label')).toBe('海滩');
    expect(part('root')!.hasAttribute('data-error')).toBe(true);
    expect(part('errorText')!.textContent).toBe('图片加载失败');
  });

  it('点击打开预览：遮罩挂到 body，焦点落到关闭按钮', async () => {
    render(Image, { props: { src: SRC, alt: '海滩' } });
    await tick();

    await fireEvent.click(part('root')!);
    await tick();

    const mask = part('mask')!;
    expect(mask).not.toBeNull();
    expect(mask.parentElement).toBe(document.body);
    expect(part('dialog')!.getAttribute('aria-label')).toBe('查看图片：海滩');
    expect(part('previewImg')!.getAttribute('src')).toBe(SRC);
    expect(document.activeElement).toBe(part('close'));
    expect(document.body.style.overflow).toBe('hidden');
  });

  it('Escape 关闭预览、解锁滚动并恢复焦点', async () => {
    render(Image, { props: { src: SRC, alt: '海滩' } });
    await tick();
    const trigger = part('root') as HTMLButtonElement;
    trigger.focus();
    await fireEvent.click(trigger);
    await tick();

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await tick();

    expect(part('mask')).toBeNull();
    expect(document.body.style.overflow).toBe('');
    expect(document.activeElement).toBe(trigger);
  });

  it('点遮罩关闭，点对话框不关闭', async () => {
    render(Image, { props: { src: SRC, alt: '海滩' } });
    await tick();
    await fireEvent.click(part('root')!);
    await tick();

    await fireEvent.click(part('dialog')!);
    expect(part('mask')).not.toBeNull();

    await fireEvent.click(part('mask')!);
    expect(part('mask')).toBeNull();
  });

  it('preview=false 时 root 是 span，不渲染按钮', async () => {
    render(Image, { props: { src: SRC, alt: '海滩', preview: false } });
    await tick();
    const root = part('root')!;

    expect(root.tagName).toBe('SPAN');
    expect(root.hasAttribute('data-previewable')).toBe(false);
    expect(document.querySelector('button')).toBeNull();
  });

  it('stamp 相框在右上角渲染年份', async () => {
    render(Image, { props: { src: SRC, variant: 'stamp', stampYear: '2026' } });
    await tick();

    expect(part('root')!.className).toBe('animal-image animal-image--stamp');
    expect(part('stampYear')!.textContent).toBe('2026');
  });

  it('color 只在 bordered 相框上成为修饰符类名', async () => {
    render(Image, { props: { src: SRC, color: 'app-teal' } });
    await tick();
    expect(part('root')!.className).toBe('animal-image animal-image--default');

    const bordered = render(Image, { props: { src: SRC, color: 'app-teal', variant: 'bordered' } });
    await tick();
    expect(bordered.container.querySelector('[data-part="root"]')!.className).toBe(
      'animal-image animal-image--bordered animal-image--app-teal',
    );
  });

  it('lazy 映射到原生 loading', async () => {
    render(Image, { props: { src: SRC, lazy: true } });
    await tick();
    expect(part('img')!.getAttribute('loading')).toBe('lazy');
  });

  it('messages 可覆盖文案与预览标题', async () => {
    render(Image, {
      props: {
        src: SRC,
        alt: '海滩',
        messages: { previewAriaAlt: 'View {alt}', closeAria: 'Close', errorText: 'Broken' },
      },
    });
    await tick();

    await fireEvent.click(part('root')!);
    await tick();
    expect(part('dialog')!.getAttribute('aria-label')).toBe('View 海滩');
    expect(part('close')!.getAttribute('aria-label')).toBe('Close');

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await tick();
    await fireEvent.error(part('img')!);
    expect(part('errorText')!.textContent).toBe('Broken');
  });

  it('className 与 class 追加在 root 类名之后', async () => {
    render(Image, { props: { src: SRC, className: 'mine', class: 'klass' } });
    await tick();
    expect(part('root')!.className).toBe('animal-image animal-image--default mine klass');
  });
});

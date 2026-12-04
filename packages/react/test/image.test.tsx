import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vite-plus/test';

import { Image } from '../src/image/index.js';

const SRC = 'https://example.test/beach.png';

const part = (name: string) => document.querySelector<HTMLElement>(`[data-part="${name}"]`);

describe('Image', () => {
  it('preview 默认开启：root 是 button，img 带 src / alt', () => {
    const { container } = render(<Image src={SRC} alt="海滩" />);
    const root = part('root')!;

    expect(root.tagName).toBe('BUTTON');
    expect(root.getAttribute('type')).toBe('button');
    expect(root.hasAttribute('data-previewable')).toBe(true);
    expect(root.className).toBe('animal-image animal-image--default');

    const img = part('img') as HTMLImageElement;
    expect(img.tagName).toBe('IMG');
    expect(img.getAttribute('src')).toBe(SRC);
    expect(img.getAttribute('alt')).toBe('海滩');
    expect(container.querySelector('[data-part="img"]')).toBe(img);
  });

  it('加载完成后带 data-loaded', () => {
    render(<Image src={SRC} alt="海滩" />);
    expect(part('root')!.hasAttribute('data-loaded')).toBe(false);

    fireEvent.load(part('img')!);
    expect(part('root')!.hasAttribute('data-loaded')).toBe(true);
  });

  it('加载失败显示错误占位', () => {
    const onError = vi.fn();
    render(<Image src={SRC} alt="海滩" onError={onError} />);

    fireEvent.error(part('img')!);
    const root = part('root')!;

    expect(onError).toHaveBeenCalledTimes(1);
    expect(root.tagName).toBe('SPAN');
    expect(root.getAttribute('role')).toBe('img');
    expect(root.getAttribute('aria-label')).toBe('海滩');
    expect(root.hasAttribute('data-error')).toBe(true);
    expect(part('errorIcon')!.getAttribute('aria-hidden')).toBe('true');
    expect(part('errorText')!.textContent).toBe('图片加载失败');
  });

  it('错误占位在 alt 为空时用默认文案作无障碍名', () => {
    render(<Image src={SRC} />);
    fireEvent.error(part('img')!);
    expect(part('root')!.getAttribute('aria-label')).toBe('图片加载失败');
  });

  it('点击打开预览：遮罩、对话框、关闭按钮与放大图', () => {
    render(<Image src={SRC} alt="海滩" />);

    fireEvent.click(part('root')!);

    const mask = part('mask')!;
    expect(mask).not.toBeNull();
    expect(mask.hasAttribute('data-open')).toBe(true);
    expect(mask.parentElement).toBe(document.body);
    expect(part('dialog')!.getAttribute('aria-modal')).toBe('true');
    expect(part('dialog')!.getAttribute('aria-label')).toBe('查看图片：海滩');
    expect(part('previewImg')!.getAttribute('src')).toBe(SRC);
    expect(part('close')!.getAttribute('aria-label')).toBe('关闭预览');
    expect(document.activeElement).toBe(part('close'));
    expect(document.body.style.overflow).toBe('hidden');
  });

  it('Escape 关闭预览、解锁滚动并把焦点还给触发元素', () => {
    render(<Image src={SRC} alt="海滩" />);
    const trigger = part('root')!;
    trigger.focus();
    fireEvent.click(trigger);

    fireEvent.keyDown(document, { key: 'Escape' });

    expect(part('mask')).toBeNull();
    expect(document.body.style.overflow).toBe('');
    expect(document.activeElement).toBe(trigger);
  });

  it('点遮罩关闭，点对话框不关闭', () => {
    render(<Image src={SRC} alt="海滩" />);
    fireEvent.click(part('root')!);

    fireEvent.click(part('dialog')!);
    expect(part('mask')).not.toBeNull();

    fireEvent.click(part('mask')!);
    expect(part('mask')).toBeNull();
  });

  it('preview=false 时 root 是 span，不渲染按钮', () => {
    render(<Image src={SRC} alt="海滩" preview={false} />);
    const root = part('root')!;

    expect(root.tagName).toBe('SPAN');
    expect(root.hasAttribute('data-previewable')).toBe(false);
    expect(document.querySelector('button')).toBeNull();
  });

  it('stamp 相框在右上角渲染年份', () => {
    render(<Image src={SRC} alt="海滩" variant="stamp" stampYear="2026" />);
    const root = part('root')!;

    expect(root.className).toBe('animal-image animal-image--stamp');
    expect(part('stampYear')!.textContent).toBe('2026');
  });

  it('color 只在 bordered 相框上成为修饰符类名', () => {
    const { rerender } = render(<Image src={SRC} color="app-teal" />);
    expect(part('root')!.className).toBe('animal-image animal-image--default');

    rerender(<Image src={SRC} color="app-teal" variant="bordered" />);
    expect(part('root')!.className).toBe('animal-image animal-image--bordered animal-image--app-teal');
  });

  it('lazy 映射到原生 loading', () => {
    render(<Image src={SRC} lazy />);
    expect(part('img')!.getAttribute('loading')).toBe('lazy');
  });

  it('messages 可覆盖文案与预览标题', () => {
    render(
      <Image
        src={SRC}
        alt="海滩"
        messages={{ previewAriaAlt: 'View {alt}', closeAria: 'Close', errorText: 'Broken' }}
      />,
    );
    fireEvent.click(part('root')!);
    expect(part('dialog')!.getAttribute('aria-label')).toBe('View 海滩');
    expect(part('close')!.getAttribute('aria-label')).toBe('Close');

    fireEvent.keyDown(document, { key: 'Escape' });
    fireEvent.error(part('img')!);
    expect(part('errorText')!.textContent).toBe('Broken');
  });

  it('className 追加在 root 类名之后', () => {
    render(<Image src={SRC} className="mine" />);
    expect(part('root')!.className).toBe('animal-image animal-image--default mine');
  });
});

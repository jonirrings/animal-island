import { fireEvent, render } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { describe, expect, it, vi } from 'vite-plus/test';

import { Avatar, AvatarGroup } from '../src/avatar/index.js';

const text = (value: string) =>
  createRawSnippet(() => ({ render: () => `<span>${value}</span>` }));

describe('Avatar', () => {
  it('根元素类名与 data-part', () => {
    const { container } = render(Avatar, { props: { children: text('AB') } });
    const root = container.querySelector('[data-part="root"]')!;

    expect(root.className).toBe('animal-avatar');
    expect(root.getAttribute('data-part')).toBe('root');
  });

  it('shape=square 输出修饰符', () => {
    const { container } = render(Avatar, { props: { shape: 'square', children: text('AB') } });

    expect(container.querySelector('[data-part="root"]')!.className).toBe(
      'animal-avatar animal-avatar--shape-square',
    );
  });

  it('预设尺寸与字号写在内联样式里', () => {
    const { container } = render(Avatar, { props: { size: 'large', children: text('AB') } });
    const root = container.querySelector('[data-part="root"]') as HTMLElement;

    expect(root.style.width).toBe('48px');
    expect(root.style.fontSize).toBe('20px');
  });

  it('文字头像不带 role=img', () => {
    const { container } = render(Avatar, { props: { children: text('AB') } });

    expect(container.querySelector('[data-part="root"]')!.hasAttribute('role')).toBe(false);
  });

  it('纯图标头像带 role=img 与 aria-label', () => {
    const { container } = render(Avatar);
    const root = container.querySelector('[data-part="root"]')!;

    expect(root.getAttribute('role')).toBe('img');
    expect(root.getAttribute('aria-label')).toBe('avatar');
    expect(root.hasAttribute('data-placeholder')).toBe(true);
  });

  it('有图时渲染 img 与 alt', () => {
    const { container } = render(Avatar, { props: { src: '/a.png', alt: '头像' } });
    const img = container.querySelector('[data-part="img"]')!;

    expect(img.getAttribute('src')).toBe('/a.png');
    expect(img.getAttribute('alt')).toBe('头像');
  });

  it('图片加载失败回退到占位内容', async () => {
    const { container } = render(Avatar, {
      props: { src: '/broken.png', children: text('FB') },
    });

    await fireEvent.error(container.querySelector('[data-part="img"]')!);
    expect(container.querySelector('[data-part="img"]')).toBeNull();
    expect(container.querySelector('[data-part="string"]')!.textContent).toBe('FB');
  });

  it('onError 返回 false 时保持图片', async () => {
    const onError = vi.fn(() => false);
    const { container } = render(Avatar, { props: { src: '/broken.png', onError } });

    await fireEvent.error(container.querySelector('[data-part="img"]')!);
    expect(onError).toHaveBeenCalledTimes(1);
    expect(container.querySelector('[data-part="img"]')).not.toBeNull();
  });
});

describe('AvatarGroup', () => {
  it('超出 maxCount 折叠为 +N', () => {
    const { container } = render(AvatarGroup, {
      props: {
        maxCount: 2,
        items: [text('A'), text('B'), text('C')],
      },
    });

    expect(container.querySelectorAll('.animal-avatar-group__more')).toHaveLength(1);
    expect(container.querySelector('[data-part="more"]')!.textContent).toBe('+1');
    // items 是 snippet 数组，切片后只渲染两个
    expect(container.textContent).toContain('A');
    expect(container.textContent).not.toContain('C');
  });

  it('组级 size 通过 context 下发', () => {
    const { container } = render(AvatarGroup, {
      props: { size: 'small', items: [text('A')] },
    });

    expect(container.querySelector('[data-part="root"]')!.getAttribute('style')).toContain(
      '--avatar-group-gap: 8px',
    );
  });
});

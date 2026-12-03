import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vite-plus/test';

import { Avatar, AvatarGroup } from '../src/avatar/index.js';

describe('Avatar', () => {
  it('根元素类名与 data-part', () => {
    const { container } = render(<Avatar>AB</Avatar>);
    const root = container.querySelector('[data-part="root"]')!;

    expect(root.className).toBe('animal-avatar');
    expect(root.getAttribute('data-part')).toBe('root');
  });

  it('shape=square 输出修饰符', () => {
    const { container } = render(<Avatar shape="square">AB</Avatar>);

    expect(container.querySelector('[data-part="root"]')!.className).toBe(
      'animal-avatar animal-avatar--shape-square',
    );
  });

  it('预设尺寸写在内联样式里', () => {
    const { container } = render(<Avatar size="large">AB</Avatar>);
    const root = container.querySelector('[data-part="root"]') as HTMLElement;

    expect(root.style.width).toBe('48px');
    expect(root.style.height).toBe('48px');
    expect(root.style.fontSize).toBe('20px');
  });

  it('数字尺寸按 0.4 倍换算字号', () => {
    const { container } = render(<Avatar size={100}>AB</Avatar>);
    const root = container.querySelector('[data-part="root"]') as HTMLElement;

    expect(root.style.width).toBe('100px');
    expect(root.style.fontSize).toBe('40px');
  });

  it('文字头像不带 role=img', () => {
    const { container } = render(<Avatar>AB</Avatar>);

    expect(container.querySelector('[data-part="root"]')!.hasAttribute('role')).toBe(false);
  });

  it('纯图标头像带 role=img 与 aria-label', () => {
    const { container } = render(<Avatar />);
    const root = container.querySelector('[data-part="root"]')!;

    expect(root.getAttribute('role')).toBe('img');
    expect(root.getAttribute('aria-label')).toBe('avatar');
    expect(root.hasAttribute('data-placeholder')).toBe(true);
  });

  it('有图时渲染 img 与 alt', () => {
    const { container } = render(<Avatar src="/a.png" alt="头像" />);
    const img = container.querySelector('[data-part="img"]')!;

    expect(img.getAttribute('src')).toBe('/a.png');
    expect(img.getAttribute('alt')).toBe('头像');
    expect(container.querySelector('[data-part="root"]')!.hasAttribute('data-placeholder')).toBe(
      false,
    );
  });

  it('图片加载失败回退到占位内容', () => {
    const { container } = render(
      <Avatar src="/broken.png">
        <span>FB</span>
      </Avatar>,
    );

    fireEvent.error(container.querySelector('[data-part="img"]')!);
    expect(container.querySelector('[data-part="img"]')).toBeNull();
    expect(container.querySelector('[data-part="string"]')!.textContent).toBe('FB');
  });

  it('onError 返回 false 时保持图片', () => {
    const onError = vi.fn(() => false);
    const { container } = render(<Avatar src="/broken.png" onError={onError} />);

    fireEvent.error(container.querySelector('[data-part="img"]')!);
    expect(onError).toHaveBeenCalledTimes(1);
    expect(container.querySelector('[data-part="img"]')).not.toBeNull();
  });

  it('icon 优先于 children', () => {
    const { container } = render(
      <Avatar icon={<span>ICON</span>}>TEXT</Avatar>,
    );

    expect(container.querySelector('[data-part="string"]')!.textContent).toBe('ICON');
  });
});

describe('AvatarGroup', () => {
  it('根元素类名与 data-part', () => {
    const { container } = render(
      <AvatarGroup>
        <Avatar>A</Avatar>
      </AvatarGroup>,
    );
    const root = container.querySelector('[data-part="root"]')!;

    expect(root.className).toBe('animal-avatar-group');
  });

  it('超出 maxCount 折叠为 +N', () => {
    const { container } = render(
      <AvatarGroup maxCount={2}>
        <Avatar>A</Avatar>
        <Avatar>B</Avatar>
        <Avatar>C</Avatar>
      </AvatarGroup>,
    );

    expect(container.querySelectorAll('[data-part="root"] > .animal-avatar')).toHaveLength(2);
    expect(container.querySelector('[data-part="more"]')!.textContent).toBe('+1');
  });

  it('未超时不渲染 more', () => {
    const { container } = render(
      <AvatarGroup maxCount={5}>
        <Avatar>A</Avatar>
      </AvatarGroup>,
    );

    expect(container.querySelector('[data-part="more"]')).toBeNull();
  });

  it('组级 size 注入到未显式指定的子头像', () => {
    const { container } = render(
      <AvatarGroup size="small">
        <Avatar>A</Avatar>
      </AvatarGroup>,
    );
    const child = container.querySelector('.animal-avatar') as HTMLElement;

    expect(child.style.width).toBe('32px');
  });
});

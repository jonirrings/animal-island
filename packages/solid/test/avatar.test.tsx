import { describe, expect, it, vi } from 'vite-plus/test';

import { Avatar, AvatarGroup } from '../src/avatar/index.js';
import { flush, mount } from './helpers.js';

describe('Avatar', () => {
  it('根元素类名与 data-part', () => {
    const { container } = mount(() => <Avatar>AB</Avatar>);
    const root = container.querySelector('[data-part="root"]')!;

    expect(root.className).toBe('animal-avatar');
    expect(root.getAttribute('data-part')).toBe('root');
  });

  it('shape=square 输出修饰符', () => {
    const { container } = mount(() => <Avatar shape="square">AB</Avatar>);

    expect(container.querySelector('[data-part="root"]')!.className).toBe(
      'animal-avatar animal-avatar--shape-square',
    );
  });

  it('预设尺寸与字号写在内联样式里', () => {
    const { container } = mount(() => <Avatar size="large">AB</Avatar>);
    const root = container.querySelector('[data-part="root"]') as HTMLElement;

    expect(root.style.width).toBe('48px');
    expect(root.style.fontSize).toBe('20px');
  });

  it('文字头像不带 role=img', () => {
    const { container } = mount(() => <Avatar>AB</Avatar>);

    expect(container.querySelector('[data-part="root"]')!.hasAttribute('role')).toBe(false);
  });

  it('纯图标头像带 role=img 与 aria-label', () => {
    const { container } = mount(() => <Avatar />);
    const root = container.querySelector('[data-part="root"]')!;

    expect(root.getAttribute('role')).toBe('img');
    expect(root.getAttribute('aria-label')).toBe('avatar');
    expect(root.hasAttribute('data-placeholder')).toBe(true);
  });

  it('有图时渲染 img 与 alt', () => {
    const { container } = mount(() => <Avatar src="/a.png" alt="头像" />);
    const img = container.querySelector('[data-part="img"]')!;

    expect(img.getAttribute('src')).toBe('/a.png');
    expect(img.getAttribute('alt')).toBe('头像');
  });

  it('图片加载失败回退到占位内容', () => {
    const { container } = mount(() => (
      <Avatar src="/broken.png">
        <span>FB</span>
      </Avatar>
    ));

    container.querySelector('[data-part="img"]')!.dispatchEvent(new Event('error'));
    flush();

    expect(container.querySelector('[data-part="img"]')).toBeNull();
    expect(container.querySelector('[data-part="string"]')!.textContent).toBe('FB');
  });

  it('onError 返回 false 时保持图片', () => {
    const onError = vi.fn(() => false);
    const { container } = mount(() => <Avatar src="/broken.png" onError={onError} />);

    container.querySelector('[data-part="img"]')!.dispatchEvent(new Event('error'));
    flush();

    expect(onError).toHaveBeenCalledTimes(1);
    expect(container.querySelector('[data-part="img"]')).not.toBeNull();
  });
});

describe('AvatarGroup', () => {
  it('组级 size 通过 context 下发', () => {
    const { container } = mount(() => (
      <AvatarGroup size="small">
        <Avatar>A</Avatar>
      </AvatarGroup>
    ));
    const child = container.querySelector('.animal-avatar') as HTMLElement;

    expect(child.style.width).toBe('32px');
  });

  it('未超时不渲染 more', () => {
    const { container } = mount(() => (
      <AvatarGroup maxCount={5}>
        <Avatar>A</Avatar>
      </AvatarGroup>
    ));

    expect(container.querySelector('[data-part="more"]')).toBeNull();
  });
});

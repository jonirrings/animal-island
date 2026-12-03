import { render } from '@testing-library/react';
import { describe, expect, it } from 'vite-plus/test';

import { Skeleton, SkeletonAvatar, SkeletonButton, SkeletonInput } from '../src/skeleton/index.js';

describe('Skeleton', () => {
  it('根元素类名与 data-part', () => {
    const { container } = render(<Skeleton />);
    const root = container.querySelector('[data-part="root"]')!;

    expect(root.className).toBe('animal-skeleton animal-skeleton--text');
  });

  it('active 用 data-active 表达', () => {
    const { container } = render(<Skeleton active={false} />);
    const root = container.querySelector('[data-part="root"]')!;

    expect(root.hasAttribute('data-active')).toBe(false);
    expect(root.className).not.toContain('--active');
  });

  it('paragraph 按 rows 渲染行', () => {
    const { container } = render(<Skeleton variant="paragraph" rows={4} />);

    expect(container.querySelectorAll('[data-part="line"]').length).toBe(4);
  });

  it('loading=false 且传了 children 时直接渲染 children', () => {
    const { container } = render(
      <Skeleton loading={false}>
        <p>内容</p>
      </Skeleton>,
    );

    expect(container.querySelector('[data-part="root"]')).toBeNull();
    expect(container.querySelector('p')!.textContent).toBe('内容');
  });

  it('三个预设共用 animal-skeleton block', () => {
    const button = render(<SkeletonButton size="small" />);
    expect(button.container.querySelector('[data-part="root"]')!.className).toBe(
      'animal-skeleton animal-skeleton--btn',
    );

    const input = render(<SkeletonInput />);
    expect(input.container.querySelector('[data-part="root"]')!.className).toBe(
      'animal-skeleton animal-skeleton--input',
    );

    const avatar = render(<SkeletonAvatar shape="square" />);
    expect(avatar.container.querySelector('[data-part="root"]')!.className).toBe(
      'animal-skeleton animal-skeleton--avatar',
    );
  });

  it('骨架屏自身 aria-hidden', () => {
    const { container } = render(<Skeleton />);

    expect(container.querySelector('[data-part="root"]')!.getAttribute('aria-hidden')).toBe('true');
  });
});

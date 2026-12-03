import { describe, expect, it } from 'vite-plus/test';

import { Skeleton, SkeletonAvatar, SkeletonButton, SkeletonInput } from '../src/skeleton/index.js';
import { mount } from './helpers.js';

describe('Skeleton', () => {
  it('根元素类名与 data-part', () => {
    const { container } = mount(() => <Skeleton />);
    const root = container.querySelector('[data-part="root"]')!;

    expect(root.className).toBe('animal-skeleton animal-skeleton--text');
    expect(root.getAttribute('data-part')).toBe('root');
  });

  it('active 用 data-active 表达', () => {
    const { container } = mount(() => <Skeleton active={false} />);
    const root = container.querySelector('[data-part="root"]')!;

    expect(root.hasAttribute('data-active')).toBe(false);
  });

  it('paragraph 按 rows 渲染行', () => {
    const { container } = mount(() => <Skeleton variant="paragraph" rows={4} />);

    expect(container.querySelectorAll('[data-part="line"]').length).toBe(4);
  });

  it('三个预设共用 animal-skeleton block', () => {
    const button = mount(() => <SkeletonButton />);
    expect(button.container.querySelector('[data-part="root"]')!.className).toBe(
      'animal-skeleton animal-skeleton--btn',
    );

    const avatar = mount(() => <SkeletonAvatar />);
    expect(avatar.container.querySelector('[data-part="root"]')!.className).toBe(
      'animal-skeleton animal-skeleton--avatar',
    );
  });
});

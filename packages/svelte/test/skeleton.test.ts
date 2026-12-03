import { render } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { describe, expect, it } from 'vite-plus/test';

import { Skeleton, SkeletonAvatar, SkeletonButton, SkeletonInput } from '../src/skeleton/index.js';

describe('Skeleton', () => {
  it('根元素类名与 data-part', () => {
    const { container } = render(Skeleton);
    const root = container.querySelector('[data-part="root"]')!;

    expect(root.className).toBe('animal-skeleton animal-skeleton--text');
    expect(root.getAttribute('data-part')).toBe('root');
  });

  it('active 用 data-active 表达', () => {
    const { container } = render(Skeleton, { props: { active: false } });
    const root = container.querySelector('[data-part="root"]')!;

    expect(root.hasAttribute('data-active')).toBe(false);
  });

  it('paragraph 按 rows 渲染行', () => {
    const { container } = render(Skeleton, { props: { variant: 'paragraph', rows: 4 } });

    expect(container.querySelectorAll('[data-part="line"]').length).toBe(4);
  });

  it('loading=false 且传了 children 时直接渲染 children', () => {
    const children = createRawSnippet(() => ({ render: () => '<p>内容</p>' }));
    const { container } = render(Skeleton, { props: { loading: false, children } });

    expect(container.querySelector('[data-part="root"]')).toBeNull();
    expect(container.querySelector('p')!.textContent).toBe('内容');
  });

  it('三个预设共用 animal-skeleton block', () => {
    expect(render(SkeletonButton).container.querySelector('[data-part="root"]')!.className).toBe(
      'animal-skeleton animal-skeleton--btn',
    );
    expect(render(SkeletonInput).container.querySelector('[data-part="root"]')!.className).toBe(
      'animal-skeleton animal-skeleton--input',
    );
    expect(render(SkeletonAvatar).container.querySelector('[data-part="root"]')!.className).toBe(
      'animal-skeleton animal-skeleton--avatar',
    );
  });
});

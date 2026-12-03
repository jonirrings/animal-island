import { render } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { describe, expect, it } from 'vite-plus/test';

import { Title } from '../src/title/index.js';

const text = (value: string) =>
  createRawSnippet(() => ({
    render: () => value,
  }));

describe('Title', () => {
  it('根元素类名顺序：块 → size → variant', () => {
    const { container } = render(Title, { props: { children: text('标题') } });
    const root = container.querySelector('[data-part="root"]')!;

    expect(root.className).toBe('animal-title animal-title--middle animal-title--ribbon');
  });

  it('ribbon 的装饰层齐全且 aria-hidden', () => {
    const { container } = render(Title, { props: { children: text('标题') } });
    const ribbon = container.querySelector('[data-part="ribbon"]')!;

    expect(ribbon.querySelectorAll('[aria-hidden="true"]').length).toBe(5);
    expect(container.querySelector('[data-part="ribbonText"]')!.textContent).toBe('标题');
  });

  it('color 非 default 时颜色类名落在装饰层', () => {
    const { container } = render(Title, { props: { color: 'app-pink', children: text('标题') } });

    expect(container.querySelector('[data-part="ribbon"]')!.className).toBe(
      'animal-title__ribbon animal-title--color-app-pink',
    );
  });
});

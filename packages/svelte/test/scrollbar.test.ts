import { render } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { describe, expect, it } from 'vite-plus/test';

import { Scrollbar } from '../src/scrollbar/index.js';

const text = (value: string) => createRawSnippet(() => ({ render: () => value }));

describe('Scrollbar', () => {
  it('默认 direction=vertical', () => {
    const { container } = render(Scrollbar, { props: { children: text('内容') } });
    const root = container.querySelector('[data-part="root"]')!;

    expect(root.className).toBe('animal-scrollbar animal-scrollbar--vertical');
    expect(root.getAttribute('tabindex')).toBe('0');
  });

  it('thumbSize=0 用 data-hidden', () => {
    const { container } = render(Scrollbar, { props: { thumbSize: 0, children: text('内容') } });

    expect(container.querySelector('[data-part="root"]')!.hasAttribute('data-hidden')).toBe(true);
  });
});

import { render } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { describe, expect, it } from 'vite-plus/test';

import { Card } from '../src/card/index.js';

const text = (value: string) => createRawSnippet(() => ({ render: () => value }));

describe('Card', () => {
  it('类名顺序：块 → type → color → pattern', () => {
    const { container } = render(Card, {
      props: { type: 'dashed', color: 'app-blue', pattern: 'purple', children: text('内容') },
    });

    expect(container.querySelector('[data-part="root"]')!.className).toBe(
      'animal-card animal-card--dashed animal-card--color-app-blue animal-card--pattern-purple',
    );
  });

  it('hoverable 用 data-hoverable', () => {
    const { container } = render(Card, { props: { hoverable: true, children: text('内容') } });
    const root = container.querySelector('[data-part="root"]')!;

    expect(root.hasAttribute('data-hoverable')).toBe(true);
  });
});

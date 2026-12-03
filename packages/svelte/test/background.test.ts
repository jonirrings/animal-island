import { render } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { describe, expect, it } from 'vite-plus/test';

import { Background } from '../src/background/index.js';

const text = (value: string) => createRawSnippet(() => ({ render: () => value }));

describe('Background', () => {
  it('默认类型是 default', () => {
    const { container } = render(Background, { props: { children: text('内容') } });

    expect(container.querySelector('[data-part="root"]')!.className).toBe(
      'animal-background animal-background--default',
    );
  });

  it('场景图类型只输出 data-scene', () => {
    const { container } = render(Background, {
      props: { type: 'coffee-break', children: text('内容') },
    });

    expect(container.querySelector('[data-part="root"]')!.getAttribute('data-scene')).toBe(
      'coffee-break',
    );
  });
});

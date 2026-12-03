import { render } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { describe, expect, it } from 'vite-plus/test';

import { Divider } from '../src/divider/index.js';

const icon = createRawSnippet(() => ({ render: () => '<span>◆</span>' }));

describe('Divider', () => {
  it('默认类型是 dashed-brown', () => {
    const { container } = render(Divider);
    const root = container.querySelector('[data-part="root"]')!;

    expect(root.className).toBe('animal-divider animal-divider--dashed-brown');
    expect(root.getAttribute('data-part')).toBe('root');
  });

  it('ocean-wave 渲染 aria-hidden 的波层', () => {
    const { container } = render(Divider, { props: { type: 'ocean-wave' } });
    const wave = container.querySelector('[data-part="wave"]')!;

    expect(wave.className).toBe('animal-divider__wave');
    expect(wave.getAttribute('aria-hidden')).toBe('true');
  });

  it('icon 模式带 data-icon 并至少渲染一组', () => {
    const { container } = render(Divider, { props: { icon } });
    const root = container.querySelector('[data-part="root"]')!;

    expect(root.hasAttribute('data-icon')).toBe(true);
    expect(container.querySelectorAll('[data-part="iconCycle"]').length).toBeGreaterThanOrEqual(1);
  });
});

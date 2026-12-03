import { render } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { describe, expect, it } from 'vite-plus/test';

import { Tag } from '../src/tag/index.js';

const text = (value: string) => createRawSnippet(() => ({ render: () => value }));

describe('Tag', () => {
  it('类名顺序：块 → size → variant', () => {
    const { container } = render(Tag, { props: { children: text('标签') } });

    expect(container.querySelector('[data-part="root"]')!.className).toBe(
      'animal-tag animal-tag--medium animal-tag--soft',
    );
  });

  it('关闭按钮的无障碍名默认「关闭」', () => {
    const { container } = render(Tag, { props: { closable: true, children: text('标签') } });

    expect(container.querySelector('[data-part="close"]')!.getAttribute('aria-label')).toBe('关闭');
  });

  it('messages 可覆盖关闭按钮文案', () => {
    const { container } = render(Tag, {
      props: { closable: true, messages: { closeAria: 'Close' }, children: text('标签') },
    });

    expect(container.querySelector('[data-part="close"]')!.getAttribute('aria-label')).toBe('Close');
  });

  it('可点击时 role=button', () => {
    const { container } = render(Tag, {
      props: { onClick: () => {}, children: text('标签') },
    });
    const root = container.querySelector('[data-part="root"]')!;

    expect(root.getAttribute('role')).toBe('button');
    expect(root.getAttribute('tabindex')).toBe('0');
  });
});

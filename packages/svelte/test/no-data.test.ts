import { render } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { describe, expect, it } from 'vite-plus/test';

import { NoData } from '../src/no-data/index.js';

const button = (label: string) =>
  createRawSnippet(() => ({ render: () => `<button type="button">${label}</button>` }));

describe('NoData', () => {
  it('根元素类名顺序：块 → size → variant', () => {
    const { container } = render(NoData);
    const root = container.querySelector('[data-part="root"]')!;

    expect(root.className).toBe('animal-no-data animal-no-data--medium animal-no-data--default');
  });

  it('默认标题按 variant 取文案', () => {
    const { container } = render(NoData, { props: { variant: 'search' } });

    expect(container.querySelector('[data-part="title"]')!.textContent).toBe('没有找到相关结果');
  });

  it('bordered 用 data-bordered 表达', () => {
    const { container } = render(NoData, { props: { bordered: true } });
    const root = container.querySelector('[data-part="root"]')!;

    expect(root.hasAttribute('data-bordered')).toBe(true);
  });

  it('extra 优先于 children', () => {
    const { container } = render(NoData, {
      props: { extra: button('重试'), children: button('简写') },
    });

    expect(container.querySelector('[data-part="actions"]')!.textContent).toBe('重试');
  });
});

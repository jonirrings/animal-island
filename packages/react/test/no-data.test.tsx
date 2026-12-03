import { render } from '@testing-library/react';
import { describe, expect, it } from 'vite-plus/test';

import { NoData } from '../src/no-data/index.js';

describe('NoData', () => {
  it('根元素类名顺序：块 → size → variant', () => {
    const { container } = render(<NoData />);
    const root = container.querySelector('[data-part="root"]')!;

    expect(root.className).toBe('animal-no-data animal-no-data--medium animal-no-data--default');
  });

  it('默认标题按 variant 取文案', () => {
    const { container } = render(<NoData />);
    expect(container.querySelector('[data-part="title"]')!.textContent).toBe('暂无数据');

    const search = render(<NoData variant="search" />);
    expect(search.container.querySelector('[data-part="title"]')!.textContent).toBe(
      '没有找到相关结果',
    );
  });

  it('title=null 隐藏标题', () => {
    const { container } = render(<NoData title={null} />);

    expect(container.querySelector('[data-part="title"]')).toBeNull();
  });

  it('bordered 用 data-bordered 表达', () => {
    const { container } = render(<NoData bordered />);
    const root = container.querySelector('[data-part="root"]')!;

    expect(root.hasAttribute('data-bordered')).toBe(true);
    expect(root.className).not.toContain('animal-no-data--bordered');
  });

  it('内置插画 aria-hidden 且无 data-custom-icon', () => {
    const { container } = render(<NoData />);
    const artwork = container.querySelector('[data-part="artwork"]')!;

    expect(artwork.getAttribute('aria-hidden')).toBe('true');
    expect(artwork.hasAttribute('data-custom-icon')).toBe(false);
  });

  it('自定义 icon 走 symbol 且标记 data-custom-icon', () => {
    const { container } = render(<NoData icon={<span>★</span>} />);
    const artwork = container.querySelector('[data-part="artwork"]')!;

    expect(artwork.hasAttribute('data-custom-icon')).toBe(true);
    expect(container.querySelector('[data-part="symbol"]')!.textContent).toBe('★');
  });

  it('extra 优先于 children', () => {
    const { container } = render(
      <NoData extra={<button type="button">重试</button>}>
        <button type="button">简写</button>
      </NoData>,
    );

    const actions = container.querySelector('[data-part="actions"]')!;
    expect(actions.textContent).toBe('重试');
  });
});

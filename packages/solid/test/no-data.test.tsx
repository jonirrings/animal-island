import { describe, expect, it } from 'vite-plus/test';

import { NoData } from '../src/no-data/index.js';
import { mount } from './helpers.js';

describe('NoData', () => {
  it('根元素类名顺序：块 → size → variant', () => {
    const { container } = mount(() => <NoData />);
    const root = container.querySelector('[data-part="root"]')!;

    expect(root.className).toBe('animal-no-data animal-no-data--medium animal-no-data--default');
  });

  it('默认标题按 variant 取文案', () => {
    const { container } = mount(() => <NoData variant="search" />);

    expect(container.querySelector('[data-part="title"]')!.textContent).toBe('没有找到相关结果');
  });

  it('bordered 用 data-bordered 表达', () => {
    const { container } = mount(() => <NoData bordered />);
    const root = container.querySelector('[data-part="root"]')!;

    expect(root.hasAttribute('data-bordered')).toBe(true);
    expect(root.className).not.toContain('animal-no-data--bordered');
  });

  it('extra 优先于 children', () => {
    const { container } = mount(() => (
      <NoData extra={<button type="button">重试</button>}>
        <button type="button">简写</button>
      </NoData>
    ));

    expect(container.querySelector('[data-part="actions"]')!.textContent).toBe('重试');
  });
});

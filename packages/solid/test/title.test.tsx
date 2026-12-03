import { describe, expect, it } from 'vite-plus/test';

import { Title } from '../src/title/index.js';
import { mount } from './helpers.js';

describe('Title', () => {
  it('根元素类名顺序：块 → size → variant', () => {
    const { container } = mount(() => <Title>标题</Title>);
    const root = container.querySelector('[data-part="root"]')!;

    expect(root.className).toBe('animal-title animal-title--middle animal-title--ribbon');
  });

  it('ribbon 的装饰层齐全且 aria-hidden', () => {
    const { container } = mount(() => <Title>标题</Title>);
    const ribbon = container.querySelector('[data-part="ribbon"]')!;

    expect(ribbon.querySelectorAll('[aria-hidden="true"]').length).toBe(5);
    expect(container.querySelector('[data-part="ribbonText"]')!.textContent).toBe('标题');
  });

  it('layer 只有 layer > layerFront', () => {
    const { container } = mount(() => <Title variant="layer">标题</Title>);

    expect(container.querySelector('[data-part="layerFront"]')!.textContent).toBe('标题');
    expect(container.querySelector('[data-part="ribbon"]')).toBeNull();
  });
});

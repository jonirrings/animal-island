import { describe, expect, it } from 'vite-plus/test';

import { Scrollbar } from '../src/scrollbar/index.js';
import { mount } from './helpers.js';

describe('Scrollbar', () => {
  it('默认 direction=vertical', () => {
    const { container } = mount(() => <Scrollbar>内容</Scrollbar>);
    const root = container.querySelector('[data-part="root"]')!;

    expect(root.className).toBe('animal-scrollbar animal-scrollbar--vertical');
    expect(root.getAttribute('tabindex')).toBe('0');
  });

  it('thumbSize=0 用 data-hidden', () => {
    const { container } = mount(() => <Scrollbar thumbSize={0}>内容</Scrollbar>);
    const root = container.querySelector('[data-part="root"]')!;

    expect(root.hasAttribute('data-hidden')).toBe(true);
  });

  it('尺寸写到内联样式', () => {
    const { container } = mount(() => (
      <Scrollbar height={120} width="50%">
        内容
      </Scrollbar>
    ));
    const root = container.querySelector('[data-part="root"]') as HTMLElement;

    expect(root.style.height).toBe('120px');
    expect(root.style.width).toBe('50%');
  });
});

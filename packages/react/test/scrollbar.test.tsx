import { render } from '@testing-library/react';
import { describe, expect, it } from 'vite-plus/test';

import { Scrollbar } from '../src/scrollbar/index.js';

describe('Scrollbar', () => {
  it('默认 direction=vertical', () => {
    const { container } = render(<Scrollbar>内容</Scrollbar>);
    const root = container.querySelector('[data-part="root"]')!;

    expect(root.className).toBe('animal-scrollbar animal-scrollbar--vertical');
    expect(root.getAttribute('tabindex')).toBe('0');
  });

  it('thumbSize=0 用 data-hidden', () => {
    const { container } = render(<Scrollbar thumbSize={0}>内容</Scrollbar>);
    const root = container.querySelector('[data-part="root"]')!;

    expect(root.hasAttribute('data-hidden')).toBe(true);
    expect(root.className).not.toContain('--hidden');
  });

  it('负值按 0 处理', () => {
    const { container } = render(<Scrollbar thumbSize={-4}>内容</Scrollbar>);
    const root = container.querySelector('[data-part="root"]') as HTMLElement;

    expect(root.hasAttribute('data-hidden')).toBe(true);
    expect(root.style.getPropertyValue('--animal-scrollbar-size')).toBe('0px');
  });

  it('showTrack 用 data-show-track', () => {
    const { container } = render(<Scrollbar showTrack>内容</Scrollbar>);

    expect(container.querySelector('[data-part="root"]')!.hasAttribute('data-show-track')).toBe(true);
  });

  it('尺寸写到内联样式', () => {
    const { container } = render(
      <Scrollbar height={120} width="50%">
        内容
      </Scrollbar>,
    );
    const root = container.querySelector('[data-part="root"]') as HTMLElement;

    expect(root.style.height).toBe('120px');
    expect(root.style.width).toBe('50%');
  });
});

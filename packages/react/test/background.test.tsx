import { render } from '@testing-library/react';
import { describe, expect, it } from 'vite-plus/test';

import { Background } from '../src/background/index.js';

describe('Background', () => {
  it('默认类型是 default', () => {
    const { container } = render(<Background>内容</Background>);
    const root = container.querySelector('[data-part="root"]')!;

    expect(root.className).toBe('animal-background animal-background--default');
  });

  it('场景图类型只输出 data-scene', () => {
    const { container } = render(<Background type="coffee-break">内容</Background>);
    const root = container.querySelector('[data-part="root"]')!;

    expect(root.getAttribute('data-scene')).toBe('coffee-break');
    expect(root.getAttribute('style')).toBeNull();
  });

  it('非场景图类型不输出 data-scene', () => {
    const { container } = render(<Background type="grid">内容</Background>);

    expect(container.querySelector('[data-part="root"]')!.hasAttribute('data-scene')).toBe(false);
  });
});

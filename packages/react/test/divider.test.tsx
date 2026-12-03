import { render } from '@testing-library/react';
import { describe, expect, it } from 'vite-plus/test';

import { Divider } from '../src/divider/index.js';

describe('Divider', () => {
  it('默认类型是 dashed-brown', () => {
    const { container } = render(<Divider />);
    const root = container.querySelector('[data-part="root"]')!;

    expect(root.className).toBe('animal-divider animal-divider--dashed-brown');
    expect(root.getAttribute('data-part')).toBe('root');
  });

  it('类型修饰符随 type 变化', () => {
    const { container } = render(<Divider type="hairline" />);

    expect(container.querySelector('[data-part="root"]')!.className).toBe(
      'animal-divider animal-divider--hairline',
    );
  });

  it('ocean-wave 渲染 aria-hidden 的波层', () => {
    const { container } = render(<Divider type="ocean-wave" />);
    const wave = container.querySelector('[data-part="wave"]')!;

    expect(wave.className).toBe('animal-divider__wave');
    expect(wave.getAttribute('aria-hidden')).toBe('true');
  });

  it('icon 模式带 data-icon 并至少渲染一组', () => {
    const { container } = render(<Divider icon={<span>◆</span>} />);
    const root = container.querySelector('[data-part="root"]')!;

    expect(root.hasAttribute('data-icon')).toBe(true);
    expect(root.className).toContain('animal-divider--icon');
    expect(container.querySelectorAll('[data-part="iconCycle"]').length).toBeGreaterThanOrEqual(1);
  });
});

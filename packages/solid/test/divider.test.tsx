import { describe, expect, it } from 'vite-plus/test';

import { Divider } from '../src/divider/index.js';
import { mount } from './helpers.js';

describe('Divider', () => {
  it('默认类型是 dashed-brown', () => {
    const { container } = mount(() => <Divider />);
    const root = container.querySelector('[data-part="root"]')!;

    expect(root.className).toBe('animal-divider animal-divider--dashed-brown');
  });

  it('ocean-wave 渲染 aria-hidden 的波层', () => {
    const { container } = mount(() => <Divider type="ocean-wave" />);
    const wave = container.querySelector('[data-part="wave"]')!;

    expect(wave.className).toBe('animal-divider__wave');
    expect(wave.getAttribute('aria-hidden')).toBe('true');
  });

  it('icon 模式带 data-icon 并至少渲染一组', () => {
    const { container } = mount(() => <Divider icon={<span>◆</span>} />);
    const root = container.querySelector('[data-part="root"]')!;

    expect(root.hasAttribute('data-icon')).toBe(true);
    expect(container.querySelectorAll('[data-part="iconCycle"]').length).toBeGreaterThanOrEqual(1);
  });
});

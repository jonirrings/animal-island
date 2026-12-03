import { describe, expect, it } from 'vite-plus/test';

import { Footer } from '../src/footer/index.js';
import { mount } from './helpers.js';

describe('Footer', () => {
  it('输出 animal-footer 类名与 data-part', () => {
    const { container } = mount(() => <Footer />);
    const root = container.firstElementChild!;

    expect(root.className).toBe('animal-footer');
    expect(root.getAttribute('data-part')).toBe('root');
  });

  it('内容格式为 `© {year} {text}`', () => {
    const { container } = mount(() => <Footer year={2024} text="保留所有权利" />);

    expect(container.textContent).toBe('© 2024 保留所有权利');
  });
});

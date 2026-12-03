import { render } from '@testing-library/react';
import { describe, expect, it } from 'vite-plus/test';

import { Footer } from '../src/footer/index.js';

describe('Footer', () => {
  it('输出 animal-footer 类名与 data-part', () => {
    const { container } = render(<Footer />);
    const root = container.firstElementChild!;

    expect(root.className).toBe('animal-footer');
    expect(root.getAttribute('data-part')).toBe('root');
  });

  it('内容格式为 `© {year} {text}`', () => {
    const { container } = render(<Footer year={2024} text="保留所有权利" />);

    expect(container.textContent).toBe('© 2024 保留所有权利');
  });

  it('使用方 className 排在内置类名之后', () => {
    const { container } = render(<Footer className="my-footer" />);

    expect(container.firstElementChild!.className).toBe('animal-footer my-footer');
  });
});

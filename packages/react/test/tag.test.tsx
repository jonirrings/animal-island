import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vite-plus/test';

import { Tag } from '../src/tag/index.js';

describe('Tag', () => {
  it('类名顺序：块 → size → variant', () => {
    const { container } = render(<Tag>标签</Tag>);
    const root = container.querySelector('[data-part="root"]')!;

    expect(root.className).toBe('animal-tag animal-tag--medium animal-tag--soft');
  });

  it('非 default 颜色追加 --color-<name>', () => {
    const { container } = render(<Tag color="app-pink">标签</Tag>);

    expect(container.querySelector('[data-part="root"]')!.className).toBe(
      'animal-tag animal-tag--medium animal-tag--soft animal-tag--color-app-pink',
    );
  });

  it('关闭按钮的无障碍名默认「关闭」', () => {
    const { container } = render(<Tag closable>标签</Tag>);
    const close = container.querySelector('[data-part="close"]')!;

    expect(close.getAttribute('aria-label')).toBe('关闭');
    expect(close.className).toBe('animal-tag__close');
  });

  it('messages 可覆盖关闭按钮文案', () => {
    const { container } = render(
      <Tag closable messages={{ closeAria: 'Close' }}>
        标签
      </Tag>,
    );

    expect(container.querySelector('[data-part="close"]')!.getAttribute('aria-label')).toBe('Close');
  });

  it('可点击时 role=button 且 Enter 触发', async () => {
    const onClick = vi.fn();
    const { container } = render(<Tag onClick={onClick}>标签</Tag>);
    const root = container.querySelector('[data-part="root"]')!;

    expect(root.getAttribute('role')).toBe('button');
    expect(root.getAttribute('tabindex')).toBe('0');

    (root as HTMLElement).focus();
    await userEvent.keyboard('{Enter}');
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('disabled 用 data-disabled 且不触发 onClick', async () => {
    const onClick = vi.fn();
    const { container } = render(
      <Tag onClick={onClick} disabled>
        标签
      </Tag>,
    );
    const root = container.querySelector('[data-part="root"]')!;

    expect(root.hasAttribute('data-disabled')).toBe(true);
    expect(root.getAttribute('role')).toBeNull();
    await userEvent.click(root as HTMLElement);
    expect(onClick).not.toHaveBeenCalled();
  });
});

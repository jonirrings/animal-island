import { describe, expect, it } from 'vite-plus/test';

import { Tag } from '../src/tag/index.js';
import { mount } from './helpers.js';

describe('Tag', () => {
  it('类名顺序：块 → size → variant', () => {
    const { container } = mount(() => <Tag>标签</Tag>);

    expect(container.querySelector('[data-part="root"]')!.className).toBe(
      'animal-tag animal-tag--medium animal-tag--soft',
    );
  });

  it('关闭按钮的无障碍名默认「关闭」', () => {
    const { container } = mount(() => <Tag closable>标签</Tag>);

    expect(container.querySelector('[data-part="close"]')!.getAttribute('aria-label')).toBe('关闭');
  });

  it('messages 可覆盖关闭按钮文案', () => {
    const { container } = mount(() => (
      <Tag closable messages={{ closeAria: 'Close' }}>
        标签
      </Tag>
    ));

    expect(container.querySelector('[data-part="close"]')!.getAttribute('aria-label')).toBe('Close');
  });

  it('可点击时 role=button', () => {
    const { container } = mount(() => <Tag onClick={() => {}}>标签</Tag>);
    const root = container.querySelector('[data-part="root"]')!;

    expect(root.getAttribute('role')).toBe('button');
    expect(root.getAttribute('tabindex')).toBe('0');
  });
});

import { render } from '@testing-library/react';
import { describe, expect, it } from 'vite-plus/test';

import { Card } from '../src/card/index.js';

describe('Card', () => {
  it('类名顺序：块 → type → color → pattern', () => {
    const { container } = render(
      <Card type="dashed" color="app-blue" pattern="purple">
        内容
      </Card>,
    );

    expect(container.querySelector('[data-part="root"]')!.className).toBe(
      'animal-card animal-card--dashed animal-card--color-app-blue animal-card--pattern-purple',
    );
  });

  it('默认值不产生多余修饰符', () => {
    const { container } = render(<Card>内容</Card>);

    expect(container.querySelector('[data-part="root"]')!.className).toBe(
      'animal-card animal-card--default',
    );
  });

  it('hoverable 用 data-hoverable', () => {
    const { container } = render(<Card hoverable>内容</Card>);
    const root = container.querySelector('[data-part="root"]')!;

    expect(root.hasAttribute('data-hoverable')).toBe(true);
    expect(root.className).not.toContain('animal-card--hoverable');
  });

  it('使用方 className 排在内置类名之后', () => {
    const { container } = render(<Card className="my-card">内容</Card>);

    expect(container.querySelector('[data-part="root"]')!.className).toBe(
      'animal-card animal-card--default my-card',
    );
  });
});

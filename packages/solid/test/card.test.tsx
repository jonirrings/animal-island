import { describe, expect, it } from 'vite-plus/test';

import { Card } from '../src/card/index.js';
import { mount } from './helpers.js';

describe('Card', () => {
  it('类名顺序：块 → type → color → pattern', () => {
    const { container } = mount(() => (
      <Card type="dashed" color="app-blue" pattern="purple">
        内容
      </Card>
    ));

    expect(container.querySelector('[data-part="root"]')!.className).toBe(
      'animal-card animal-card--dashed animal-card--color-app-blue animal-card--pattern-purple',
    );
  });

  it('hoverable 用 data-hoverable', () => {
    const { container } = mount(() => <Card hoverable>内容</Card>);
    const root = container.querySelector('[data-part="root"]')!;

    expect(root.hasAttribute('data-hoverable')).toBe(true);
    expect(root.className).not.toContain('animal-card--hoverable');
  });
});

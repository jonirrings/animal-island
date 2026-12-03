import { describe, expect, it } from 'vite-plus/test';

import { Background } from '../src/background/index.js';
import { mount } from './helpers.js';

describe('Background', () => {
  it('默认类型是 default', () => {
    const { container } = mount(() => <Background>内容</Background>);

    expect(container.querySelector('[data-part="root"]')!.className).toBe(
      'animal-background animal-background--default',
    );
  });

  it('场景图类型只输出 data-scene', () => {
    const { container } = mount(() => <Background type="coffee-break">内容</Background>);

    expect(container.querySelector('[data-part="root"]')!.getAttribute('data-scene')).toBe(
      'coffee-break',
    );
  });
});

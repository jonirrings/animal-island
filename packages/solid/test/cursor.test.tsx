import { describe, expect, it } from 'vite-plus/test';

import { Cursor } from '../src/cursor/index.js';
import { mount, queryPart } from './helpers.js';

describe('Cursor', () => {
  it('默认输出 force 类与 data-part="root"', () => {
    const { container } = mount(() => <Cursor>内容</Cursor>);
    const root = queryPart(container, 'root')!;
    expect(root.className).toBe('animal-cursor animal-cursor--force');
    expect(root.textContent).toBe('内容');
  });

  it('raindrop 修饰符与 forceAll=false 的顺序', () => {
    const { container } = mount(() => (
      <Cursor type="raindrop" forceAll={false} class="my-cursor">
        x
      </Cursor>
    ));
    expect(queryPart(container, 'root')!.className).toBe(
      'animal-cursor animal-cursor--scoped animal-cursor--raindrop my-cursor',
    );
  });

  it('其余原生属性透传', () => {
    const { container } = mount(() => (
      <Cursor id="c1" style={{ color: 'red' }}>
        x
      </Cursor>
    ));
    const root = queryPart(container, 'root')!;
    expect(root.id).toBe('c1');
    expect(root.style.color).toBe('red');
  });
});

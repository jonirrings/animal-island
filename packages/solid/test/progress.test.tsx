import { describe, expect, it } from 'vite-plus/test';

import { Progress } from '../src/progress/index.js';
import { mount } from './helpers.js';

describe('Progress', () => {
  it('role=progressbar 与 aria 值', () => {
    const { container } = mount(() => <Progress percent={42} />);
    const root = container.querySelector('[data-part="root"]')!;

    expect(root.getAttribute('role')).toBe('progressbar');
    expect(root.getAttribute('aria-valuenow')).toBe('42');
  });

  it('variant 只输出 data-scene', () => {
    const { container } = mount(() => <Progress percent={40} variant="starry-camp" />);
    const fill = container.querySelector('[data-part="fill"]')!;

    expect(fill.getAttribute('data-scene')).toBe('starry-camp');
    expect(fill.getAttribute('style') ?? '').not.toContain('url(');
  });

  it('infoPosition=top 时文字在 track 之前', () => {
    const { container } = mount(() => <Progress percent={40} infoPosition="top" />);
    const row = container.querySelector('[data-part="row"]')!;

    expect(Array.from(row.children).map((child) => child.getAttribute('data-part'))).toEqual([
      'info',
      'track',
    ]);
  });

  it('tone 默认 mint，并输出到 data-tone', () => {
    const mint = mount(() => <Progress percent={40} />);
    expect(mint.container.querySelector('[data-part="fill"]')!.getAttribute('data-tone')).toBe('mint');

    const yellow = mount(() => <Progress percent={40} tone="yellow" />);
    expect(yellow.container.querySelector('[data-part="fill"]')!.getAttribute('data-tone')).toBe('yellow');
  });

  it('优先级 variant > color > tone', () => {
    // color 覆盖 tone：内联 backgroundColor 胜过样式表里的 data-tone 规则
    const colored = mount(() => <Progress percent={40} tone="pink" color="#889df0" />);
    const coloredFill = colored.container.querySelector('[data-part="fill"]') as HTMLElement;
    expect(coloredFill.getAttribute('data-tone')).toBe('pink');
    expect(coloredFill.style.backgroundColor).toBe('rgb(136, 157, 240)');

    // variant 覆盖 color：场景图生效时不再内联 color
    const scened = mount(() => (
      <Progress percent={40} tone="pink" color="#889df0" variant="starry-camp" />
    ));
    const scenedFill = scened.container.querySelector('[data-part="fill"]') as HTMLElement;
    expect(scenedFill.getAttribute('data-scene')).toBe('starry-camp');
    expect(scenedFill.style.backgroundColor).toBe('');
  });
});


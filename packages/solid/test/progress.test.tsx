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
});

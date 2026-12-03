import { render } from '@testing-library/svelte';
import { describe, expect, it } from 'vite-plus/test';

import { Progress } from '../src/progress/index.js';

describe('Progress', () => {
  it('role=progressbar 与 aria 值', () => {
    const { container } = render(Progress, { props: { percent: 42 } });
    const root = container.querySelector('[data-part="root"]')!;

    expect(root.getAttribute('role')).toBe('progressbar');
    expect(root.getAttribute('aria-valuenow')).toBe('42');
    expect(root.getAttribute('aria-valuetext')).toBe('42%');
  });

  it('variant 只输出 data-scene', () => {
    const { container } = render(Progress, { props: { percent: 40, variant: 'starry-camp' } });
    const fill = container.querySelector('[data-part="fill"]')!;

    expect(fill.getAttribute('data-scene')).toBe('starry-camp');
    expect(fill.getAttribute('style') ?? '').not.toContain('url(');
  });

  it('duration=0 用 data-no-transition', () => {
    const { container } = render(Progress, { props: { percent: 40, duration: 0 } });

    expect(container.querySelector('[data-part="fill"]')!.hasAttribute('data-no-transition')).toBe(true);
  });

  it('tone 默认 mint，并输出到 data-tone', () => {
    const mint = render(Progress, { props: { percent: 40 } });
    expect(mint.container.querySelector('[data-part="fill"]')!.getAttribute('data-tone')).toBe('mint');

    const yellow = render(Progress, { props: { percent: 40, tone: 'yellow' } });
    expect(yellow.container.querySelector('[data-part="fill"]')!.getAttribute('data-tone')).toBe('yellow');
  });

  it('优先级 variant > color > tone', () => {
    // color 覆盖 tone：内联 backgroundColor 胜过样式表里的 data-tone 规则
    const colored = render(Progress, { props: { percent: 40, tone: 'pink', color: '#889df0' } });
    const coloredFill = colored.container.querySelector('[data-part="fill"]') as HTMLElement;
    expect(coloredFill.getAttribute('data-tone')).toBe('pink');
    expect(coloredFill.style.backgroundColor).toBe('rgb(136, 157, 240)');

    // variant 覆盖 color：场景图生效时不再内联 color
    const scened = render(Progress, {
      props: { percent: 40, tone: 'pink', color: '#889df0', variant: 'starry-camp' },
    });
    const scenedFill = scened.container.querySelector('[data-part="fill"]') as HTMLElement;
    expect(scenedFill.getAttribute('data-scene')).toBe('starry-camp');
    expect(scenedFill.style.backgroundColor).toBe('');
  });
});


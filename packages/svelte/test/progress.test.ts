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
});

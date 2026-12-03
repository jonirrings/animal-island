import { render } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { describe, expect, it } from 'vite-plus/test';

import { Badge } from '../src/badge/index.js';

const text = (value: string) =>
  createRawSnippet(() => ({
    render: () => `<span>${value}</span>`,
  }));

const indicator = (container: HTMLElement) =>
  container.querySelector('[data-part="indicator"]') as HTMLElement | null;

describe('Badge', () => {
  it('indicator 类名顺序固定：块 → size → circle → color', () => {
    const { container } = render(Badge, { props: { count: 5 } });

    expect(indicator(container)!.className).toBe(
      'animal-badge__indicator animal-badge--medium animal-badge--circle animal-badge--color-app-red',
    );
  });

  it('数字封顶为 99+，且不再判为正圆', () => {
    const { container } = render(Badge, { props: { count: 100 } });

    expect(indicator(container)!.textContent).toBe('99+');
    expect(indicator(container)!.className).not.toContain('animal-badge--circle');
  });

  it('dot 用 data-dot 表达，不产生 --dot 类名', () => {
    const { container } = render(Badge, { props: { count: 5, dot: true } });

    expect(indicator(container)!.getAttribute('data-dot')).toBe('');
    expect(indicator(container)!.className).not.toContain('animal-badge--dot');
  });

  it('无 children 时 root 带 data-standalone', () => {
    const { container } = render(Badge, { props: { count: 5 } });

    expect(container.querySelector('[data-part="root"]')!.getAttribute('data-standalone')).toBe('');
  });

  it('有 children 时不带 data-standalone', () => {
    const { container } = render(Badge, { props: { count: 5, children: text('消息') } });
    const root = container.querySelector('[data-part="root"]')!;

    expect(root.hasAttribute('data-standalone')).toBe(false);
    expect(root.textContent).toContain('消息');
  });

  it('count 为 0 默认隐藏，showZero 时显示', () => {
    const hidden = render(Badge, { props: { count: 0 } });
    expect(indicator(hidden.container)).toBeNull();

    const shown = render(Badge, { props: { count: 0, showZero: true } });
    expect(indicator(shown.container)!.textContent).toBe('0');
  });

  it('title 用未封顶的真实数值', () => {
    const { container } = render(Badge, { props: { count: 100 } });

    expect(indicator(container)!.getAttribute('title')).toBe('100');
  });

  it('使用方 className 排在内置类名之后', () => {
    const { container } = render(Badge, { props: { count: 5, className: 'my-badge' } });

    expect(container.querySelector('[data-part="root"]')!.className).toBe('animal-badge my-badge');
  });
});

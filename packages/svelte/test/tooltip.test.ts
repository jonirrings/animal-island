import { fireEvent, render } from '@testing-library/svelte';
import { createRawSnippet, tick } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';

import { Tooltip } from '../src/tooltip/index.js';

const part = (container: HTMLElement, name: string) =>
  container.querySelector<HTMLElement>(`[data-part="${name}"]`);

/** Svelte 5 的 children 是 Snippet，测试里用 raw snippet 造一段静态标记。 */
const buttonSnippet = () =>
  createRawSnippet(() => ({ render: () => '<button type="button">悬停</button>' }));

describe('Tooltip', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('root 是 div，触发元素包在 trigger part 里', async () => {
    const { container } = render(Tooltip, {
      props: { title: '提示', children: buttonSnippet() },
    });
    await tick();

    const root = part(container, 'root')!;
    const trigger = part(container, 'trigger')!;

    expect(root.tagName).toBe('DIV');
    expect(root.className).toBe('animal-tooltip');
    expect(trigger.className).toBe('animal-tooltip__trigger');
    expect(trigger.querySelector('button')!.textContent).toBe('悬停');
  });

  it('初始为 closed：data-state、aria-hidden 与 aria-describedby 一致', async () => {
    const { container } = render(Tooltip, {
      props: { title: '提示', children: buttonSnippet() },
    });
    await tick();

    const bubble = part(container, 'bubble')!;
    expect(bubble.getAttribute('data-state')).toBe('closed');
    expect(bubble.getAttribute('aria-hidden')).toBe('true');
    expect(bubble.getAttribute('role')).toBe('tooltip');
    expect(part(container, 'trigger')!.hasAttribute('aria-describedby')).toBe(false);
    expect(part(container, 'content')!.textContent).toBe('提示');
  });

  it('hover 显示，离开后延迟 100ms 隐藏', async () => {
    vi.useFakeTimers();
    const { container } = render(Tooltip, {
      props: { title: '提示', children: buttonSnippet() },
    });
    await tick();

    const trigger = part(container, 'trigger')!;
    const bubble = part(container, 'bubble')!;

    await fireEvent.mouseEnter(trigger);
    expect(bubble.getAttribute('data-state')).toBe('open');
    expect(bubble.getAttribute('aria-hidden')).toBe('false');
    expect(trigger.getAttribute('aria-describedby')).toBe(bubble.id);

    await fireEvent.mouseLeave(trigger);
    expect(bubble.getAttribute('data-state')).toBe('open');

    vi.advanceTimersByTime(100);
    await tick();
    expect(bubble.getAttribute('data-state')).toBe('closed');
    expect(trigger.hasAttribute('aria-describedby')).toBe(false);
  });

  it('trigger="focus" 在聚焦时显示、失焦时隐藏', async () => {
    vi.useFakeTimers();
    const { container } = render(Tooltip, {
      props: { title: '提示', trigger: 'focus', children: buttonSnippet() },
    });
    await tick();

    const trigger = part(container, 'trigger')!;
    const bubble = part(container, 'bubble')!;

    await fireEvent.focusIn(trigger);
    expect(bubble.getAttribute('data-state')).toBe('open');

    await fireEvent.focusOut(trigger);
    vi.advanceTimersByTime(100);
    await tick();
    expect(bubble.getAttribute('data-state')).toBe('closed');
  });

  it('trigger="click" 每次点击切换', async () => {
    vi.useFakeTimers();
    const { container } = render(Tooltip, {
      props: { title: '提示', trigger: 'click', children: buttonSnippet() },
    });
    await tick();

    const trigger = part(container, 'trigger')!;
    const bubble = part(container, 'bubble')!;

    await fireEvent.click(trigger);
    expect(bubble.getAttribute('data-state')).toBe('open');

    await fireEvent.click(trigger);
    expect(bubble.getAttribute('data-state')).toBe('closed');
  });

  it('placement 决定气泡的修饰符类名', async () => {
    const { container } = render(Tooltip, {
      props: { title: '提示', placement: 'bottom-start', children: buttonSnippet() },
    });
    await tick();

    expect(part(container, 'bubble')!.className).toBe(
      'animal-tooltip__bubble animal-tooltip__bubble--bottom-start animal-tooltip__bubble--bordered',
    );
  });

  it('bordered=false 换成 borderless 修饰符', async () => {
    const { container } = render(Tooltip, {
      props: { title: '提示', bordered: false, children: buttonSnippet() },
    });
    await tick();

    expect(part(container, 'bubble')!.className).toContain('animal-tooltip__bubble--borderless');
    expect(part(container, 'bubble')!.className).not.toContain(
      'animal-tooltip__bubble--bordered',
    );
  });

  it('island 变体渲染有机轮廓 SVG，clip-path 指向自己的 clipPath', async () => {
    const { container } = render(Tooltip, {
      props: { title: '提示', variant: 'island', children: buttonSnippet() },
    });
    await tick();

    const bubble = part(container, 'bubble')!;
    const body = part(container, 'islandBody')!;
    const svg = part(container, 'islandSvg')!;
    const content = part(container, 'islandContent')!;

    expect(bubble.className).toContain('animal-tooltip__bubble--island');
    expect(body.className).toBe('animal-tooltip__island-body');
    expect(svg.querySelector('clipPath')).not.toBeNull();
    expect(svg.querySelector('path')).not.toBeNull();

    const clipId = svg.querySelector('clipPath')!.id;
    expect(clipId).toMatch(/^animal-tooltip-clip-/);
    expect(content.getAttribute('style')).toContain(clipId);
    expect(part(container, 'content')!.textContent).toBe('提示');
  });

  it('island + borderless 不画描边路径', async () => {
    const { container } = render(Tooltip, {
      props: { title: '提示', variant: 'island', bordered: false, children: buttonSnippet() },
    });
    await tick();

    expect(part(container, 'islandSvg')!.querySelector('path[stroke]')).toBeNull();
  });

  it('className 追加在 root 之后，其余属性透传到 root', async () => {
    const { container } = render(Tooltip, {
      props: { title: '提示', className: 'mine', 'aria-label': '岛屿提示', id: 'tip-root', children: buttonSnippet() },
    });
    await tick();

    const root = part(container, 'root')!;
    expect(root.className).toBe('animal-tooltip mine');
    expect(root.getAttribute('aria-label')).toBe('岛屿提示');
    expect(root.getAttribute('id')).toBe('tip-root');
  });
});

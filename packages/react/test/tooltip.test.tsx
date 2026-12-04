import { act, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';

import { Tooltip } from '../src/tooltip/index.js';

const part = (container: HTMLElement, name: string) =>
  container.querySelector<HTMLElement>(`[data-part="${name}"]`);

/** 推进 100ms 的隐藏延迟。 */
const flushHide = () => {
  act(() => {
    vi.advanceTimersByTime(100);
  });
};

describe('Tooltip', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('root 是 div，触发元素包在 trigger part 里', () => {
    const { container } = render(
      <Tooltip title="提示">
        <button type="button">悬停</button>
      </Tooltip>,
    );
    const root = part(container, 'root')!;
    const trigger = part(container, 'trigger')!;

    expect(root.tagName).toBe('DIV');
    expect(root.className).toBe('animal-tooltip');
    expect(trigger.className).toBe('animal-tooltip__trigger');
    expect(trigger.querySelector('button')!.textContent).toBe('悬停');
  });

  it('初始为 closed：data-state、aria-hidden 与 aria-describedby 一致', () => {
    const { container } = render(
      <Tooltip title="提示">
        <button type="button">悬停</button>
      </Tooltip>,
    );
    const bubble = part(container, 'bubble')!;

    expect(bubble.getAttribute('data-state')).toBe('closed');
    expect(bubble.getAttribute('aria-hidden')).toBe('true');
    expect(bubble.getAttribute('role')).toBe('tooltip');
    expect(part(container, 'trigger')!.hasAttribute('aria-describedby')).toBe(false);
    expect(part(container, 'content')!.textContent).toBe('提示');
  });

  it('hover 显示，离开后延迟 100ms 隐藏', () => {
    vi.useFakeTimers();
    const { container } = render(
      <Tooltip title="提示">
        <button type="button">悬停</button>
      </Tooltip>,
    );
    const trigger = part(container, 'trigger')!;
    const bubble = part(container, 'bubble')!;

    fireEvent.mouseEnter(trigger);
    expect(bubble.getAttribute('data-state')).toBe('open');
    expect(bubble.getAttribute('aria-hidden')).toBe('false');
    expect(trigger.getAttribute('aria-describedby')).toBe(bubble.id);

    fireEvent.mouseLeave(trigger);
    // 延迟期内仍是打开状态，鼠标可以移到气泡上。
    expect(bubble.getAttribute('data-state')).toBe('open');

    flushHide();
    expect(bubble.getAttribute('data-state')).toBe('closed');
    expect(trigger.hasAttribute('aria-describedby')).toBe(false);
  });

  it('鼠标从触发元素移到气泡不会闪烁', () => {
    vi.useFakeTimers();
    const { container } = render(
      <Tooltip title="提示">
        <button type="button">悬停</button>
      </Tooltip>,
    );
    const trigger = part(container, 'trigger')!;
    const bubble = part(container, 'bubble')!;

    fireEvent.mouseEnter(trigger);
    fireEvent.mouseLeave(trigger);
    fireEvent.mouseEnter(bubble);
    flushHide();

    expect(bubble.getAttribute('data-state')).toBe('open');
  });

  it('trigger="focus" 在聚焦时显示、失焦时隐藏', () => {
    vi.useFakeTimers();
    const { container } = render(
      <Tooltip title="提示" trigger="focus">
        <button type="button">聚焦</button>
      </Tooltip>,
    );
    const trigger = part(container, 'trigger')!;
    const bubble = part(container, 'bubble')!;

    fireEvent.focus(trigger);
    expect(bubble.getAttribute('data-state')).toBe('open');

    fireEvent.blur(trigger);
    flushHide();
    expect(bubble.getAttribute('data-state')).toBe('closed');
  });

  it('trigger="click" 每次点击切换', () => {
    vi.useFakeTimers();
    const { container } = render(
      <Tooltip title="提示" trigger="click">
        <button type="button">点击</button>
      </Tooltip>,
    );
    const trigger = part(container, 'trigger')!;
    const bubble = part(container, 'bubble')!;

    fireEvent.click(trigger);
    expect(bubble.getAttribute('data-state')).toBe('open');

    fireEvent.click(trigger);
    expect(bubble.getAttribute('data-state')).toBe('closed');
  });

  it('placement 决定气泡的修饰符类名', () => {
    const { container } = render(
      <Tooltip title="提示" placement="bottom-start">
        <button type="button">悬停</button>
      </Tooltip>,
    );

    expect(part(container, 'bubble')!.className).toBe(
      'animal-tooltip__bubble animal-tooltip__bubble--bottom-start animal-tooltip__bubble--bordered',
    );
  });

  it('bordered=false 换成 borderless 修饰符', () => {
    const { container } = render(
      <Tooltip title="提示" bordered={false}>
        <button type="button">悬停</button>
      </Tooltip>,
    );

    expect(part(container, 'bubble')!.className).toContain('animal-tooltip__bubble--borderless');
    expect(part(container, 'bubble')!.className).not.toContain(
      'animal-tooltip__bubble--bordered',
    );
  });

  it('island 变体渲染有机轮廓 SVG，clip-path 指向自己的 clipPath', () => {
    const { container } = render(
      <Tooltip title="提示" variant="island">
        <button type="button">悬停</button>
      </Tooltip>,
    );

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
    // jsdom 会把 url(#id) 序列化成 url("#id")，只断言引用的是自己的 id。
    expect(content.style.clipPath).toContain(clipId);
    expect(content.style.clipPath.startsWith('url(')).toBe(true);
    expect(part(container, 'content')!.textContent).toBe('提示');
  });

  it('island + borderless 不画描边路径', () => {
    const { container } = render(
      <Tooltip title="提示" variant="island" bordered={false}>
        <button type="button">悬停</button>
      </Tooltip>,
    );

    const svg = part(container, 'islandSvg')!;
    expect(svg.querySelector('defs clipPath')).not.toBeNull();
    expect(svg.querySelector('path[stroke]')).toBeNull();
  });

  it('className 追加在 root 之后，其余属性透传到 root', () => {
    const { container } = render(
      <Tooltip title="提示" className="mine" aria-label="岛屿提示" id="tip-root">
        <button type="button">悬停</button>
      </Tooltip>,
    );
    const root = part(container, 'root')!;

    expect(root.className).toBe('animal-tooltip mine');
    expect(root.getAttribute('aria-label')).toBe('岛屿提示');
    expect(root.getAttribute('id')).toBe('tip-root');
  });

  it('支持多行内容', () => {
    const { container } = render(
      <Tooltip title={'第一行\n第二行'}>
        <button type="button">悬停</button>
      </Tooltip>,
    );

    expect(part(container, 'content')!.textContent).toBe('第一行\n第二行');
  });

  it('卸载时清理未触发的隐藏定时器', () => {
    vi.useFakeTimers();
    const { container, unmount } = render(
      <Tooltip title="提示">
        <button type="button">悬停</button>
      </Tooltip>,
    );
    fireEvent.mouseEnter(part(container, 'trigger')!);
    fireEvent.mouseLeave(part(container, 'trigger')!);

    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});

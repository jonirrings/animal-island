import { afterEach, describe, expect, it, vi } from 'vite-plus/test';

import { Tooltip } from '../src/tooltip/index.js';
import { click, flush, mount, queryPart } from './helpers.js';

const part = (container: HTMLElement, name: string) =>
  queryPart<HTMLElement>(container, name);

const hover = (element: Element, type: 'mouseenter' | 'mouseleave') => {
  element.dispatchEvent(new MouseEvent(type, { bubbles: false }));
  flush();
};

describe('Tooltip', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('root 是 div，触发元素包在 trigger part 里', () => {
    const { container } = mount(() => (
      <Tooltip title="提示">
        <button type="button">悬停</button>
      </Tooltip>
    ));
    const root = part(container, 'root')!;
    const trigger = part(container, 'trigger')!;

    expect(root.tagName).toBe('DIV');
    expect(root.className).toBe('animal-tooltip');
    expect(trigger.className).toBe('animal-tooltip__trigger');
    expect(trigger.querySelector('button')!.textContent).toBe('悬停');
  });

  it('初始为 closed：data-state、aria-hidden 与 aria-describedby 一致', () => {
    const { container } = mount(() => (
      <Tooltip title="提示">
        <button type="button">悬停</button>
      </Tooltip>
    ));
    const bubble = part(container, 'bubble')!;

    expect(bubble.getAttribute('data-state')).toBe('closed');
    expect(bubble.getAttribute('aria-hidden')).toBe('true');
    expect(bubble.getAttribute('role')).toBe('tooltip');
    expect(part(container, 'trigger')!.hasAttribute('aria-describedby')).toBe(false);
    expect(part(container, 'content')!.textContent).toBe('提示');
  });

  it('hover 显示，离开后延迟 100ms 隐藏', () => {
    vi.useFakeTimers();
    const { container } = mount(() => (
      <Tooltip title="提示">
        <button type="button">悬停</button>
      </Tooltip>
    ));
    const trigger = part(container, 'trigger')!;
    const bubble = part(container, 'bubble')!;

    hover(trigger, 'mouseenter');
    expect(bubble.getAttribute('data-state')).toBe('open');
    expect(bubble.getAttribute('aria-hidden')).toBe('false');
    expect(trigger.getAttribute('aria-describedby')).toBe(bubble.id);

    hover(trigger, 'mouseleave');
    expect(bubble.getAttribute('data-state')).toBe('open');

    vi.advanceTimersByTime(100);
    flush();
    expect(bubble.getAttribute('data-state')).toBe('closed');
    expect(trigger.hasAttribute('aria-describedby')).toBe(false);
  });

  it('鼠标从触发元素移到气泡不会闪烁', () => {
    vi.useFakeTimers();
    const { container } = mount(() => (
      <Tooltip title="提示">
        <button type="button">悬停</button>
      </Tooltip>
    ));
    const trigger = part(container, 'trigger')!;
    const bubble = part(container, 'bubble')!;

    hover(trigger, 'mouseenter');
    hover(trigger, 'mouseleave');
    hover(bubble, 'mouseenter');

    vi.advanceTimersByTime(100);
    flush();
    expect(bubble.getAttribute('data-state')).toBe('open');
  });

  it('trigger="focus" 在聚焦时显示、失焦时隐藏', () => {
    vi.useFakeTimers();
    const { container } = mount(() => (
      <Tooltip title="提示" trigger="focus">
        <button type="button">聚焦</button>
      </Tooltip>
    ));
    const trigger = part(container, 'trigger')!;
    const bubble = part(container, 'bubble')!;

    trigger.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    flush();
    expect(bubble.getAttribute('data-state')).toBe('open');

    trigger.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    vi.advanceTimersByTime(100);
    flush();
    expect(bubble.getAttribute('data-state')).toBe('closed');
  });

  it('trigger="click" 每次点击切换', () => {
    vi.useFakeTimers();
    const { container } = mount(() => (
      <Tooltip title="提示" trigger="click">
        <button type="button">点击</button>
      </Tooltip>
    ));
    const trigger = part(container, 'trigger')!;
    const bubble = part(container, 'bubble')!;

    click(trigger);
    expect(bubble.getAttribute('data-state')).toBe('open');

    click(trigger);
    expect(bubble.getAttribute('data-state')).toBe('closed');
  });

  it('placement 决定气泡的修饰符类名', () => {
    const { container } = mount(() => (
      <Tooltip title="提示" placement="bottom-start">
        <button type="button">悬停</button>
      </Tooltip>
    ));

    expect(part(container, 'bubble')!.className).toBe(
      'animal-tooltip__bubble animal-tooltip__bubble--bottom-start animal-tooltip__bubble--bordered',
    );
  });

  it('bordered=false 换成 borderless 修饰符', () => {
    const { container } = mount(() => (
      <Tooltip title="提示" bordered={false}>
        <button type="button">悬停</button>
      </Tooltip>
    ));

    expect(part(container, 'bubble')!.className).toContain('animal-tooltip__bubble--borderless');
    expect(part(container, 'bubble')!.className).not.toContain(
      'animal-tooltip__bubble--bordered',
    );
  });

  it('island 变体渲染有机轮廓 SVG，clip-path 指向自己的 clipPath', () => {
    const { container } = mount(() => (
      <Tooltip title="提示" variant="island">
        <button type="button">悬停</button>
      </Tooltip>
    ));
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

  it('island + borderless 不画描边路径', () => {
    const { container } = mount(() => (
      <Tooltip title="提示" variant="island" bordered={false}>
        <button type="button">悬停</button>
      </Tooltip>
    ));

    expect(part(container, 'islandSvg')!.querySelector('path[stroke]')).toBeNull();
  });

  it('class 追加在 root 之后，其余属性透传到 root', () => {
    const { container } = mount(() => (
      <Tooltip title="提示" class="mine" aria-label="岛屿提示" id="tip-root">
        <button type="button">悬停</button>
      </Tooltip>
    ));
    const root = part(container, 'root')!;

    expect(root.className).toBe('animal-tooltip mine');
    expect(root.getAttribute('aria-label')).toBe('岛屿提示');
    expect(root.getAttribute('id')).toBe('tip-root');
  });
});

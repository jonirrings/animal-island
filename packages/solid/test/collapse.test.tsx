import { createSignal } from 'solid-js';
import { describe, expect, it, vi } from 'vite-plus/test';

import { Collapse } from '../src/collapse/index.js';
import { click, mount, queryPart } from './helpers.js';

describe('Collapse', () => {
  it('非受控：默认收起，点击后展开', () => {
    const { container } = mount(() => <Collapse question="问题" answer="答案" />);
    const root = queryPart(container, 'root')!;
    const header = container.querySelector('button')!;

    expect(root.getAttribute('data-state')).toBe('closed');
    expect(header.getAttribute('aria-expanded')).toBe('false');

    click(header);

    expect(root.getAttribute('data-state')).toBe('open');
    expect(header.getAttribute('aria-expanded')).toBe('true');
    expect(queryPart(container, 'icon')!.textContent).toBe('−');
  });

  it('非受控：defaultExpanded 决定初值', () => {
    const { container } = mount(() => <Collapse question="问题" answer="答案" defaultExpanded />);
    expect(queryPart(container, 'root')!.getAttribute('data-state')).toBe('open');
  });

  it('受控：点击只派发事件，不改变自身状态', () => {
    const onExpandedChange = vi.fn();
    const { container } = mount(() => (
      <Collapse
        question="问题"
        answer="答案"
        expanded={false}
        onExpandedChange={onExpandedChange}
      />
    ));
    const root = queryPart(container, 'root')!;

    click(container.querySelector('button')!);

    expect(onExpandedChange).toHaveBeenCalledWith(true, { reason: 'user' });
    expect(root.getAttribute('data-state')).toBe('closed');
  });

  it('受控：expanded 变化后状态跟随', () => {
    const [expanded, setExpanded] = createSignal(false);
    const { container } = mount(() => (
      <Collapse question="问题" answer="答案" expanded={expanded()} />
    ));
    const root = queryPart(container, 'root')!;

    expect(root.getAttribute('data-state')).toBe('closed');
    setExpanded(true);
    // Solid 2 的写入在微任务 flush 后可见。
    return Promise.resolve().then(() => {
      expect(root.getAttribute('data-state')).toBe('open');
    });
  });

  it('受控：点击回调可以把外部 signal 写回', async () => {
    const [expanded, setExpanded] = createSignal(false);
    const { container } = mount(() => (
      <Collapse
        question="问题"
        answer="答案"
        expanded={expanded()}
        onExpandedChange={(value) => setExpanded(value)}
      />
    ));
    const root = queryPart(container, 'root')!;

    click(container.querySelector('button')!);
    await Promise.resolve();

    expect(root.getAttribute('data-state')).toBe('open');
  });

  it('disabled 时不切换，也不派发事件', () => {
    const onExpandedChange = vi.fn();
    const { container } = mount(() => (
      <Collapse question="问题" answer="答案" disabled onExpandedChange={onExpandedChange} />
    ));
    const root = queryPart(container, 'root')!;
    const header = container.querySelector('button')!;

    click(header);

    expect(root.getAttribute('data-state')).toBe('closed');
    expect(root.getAttribute('data-disabled')).toBe('');
    expect(header.disabled).toBe(true);
    expect(onExpandedChange).not.toHaveBeenCalled();
  });

  it('aria-controls 指向面板，面板反过来引用 header', () => {
    const { container } = mount(() => <Collapse question="问题" answer="答案" />);
    const header = container.querySelector('button')!;
    const panel = container.querySelector('[role="region"]')!;

    expect(header.getAttribute('aria-controls')).toBe(panel.id);
    expect(panel.getAttribute('aria-labelledby')).toBe(header.id);
    expect(panel.id).not.toBe('');
  });

  it('panel 与 content 是两层，契约的 part 都在', () => {
    const { container } = mount(() => <Collapse question="问题" answer="答案" />);
    for (const part of ['root', 'header', 'icon', 'title', 'decoration', 'panel', 'content']) {
      expect(queryPart(container, part), part).not.toBeNull();
    }
  });

  it('使用方 class 排在内置类名之后', () => {
    const { container } = mount(() => (
      <Collapse question="问题" answer="答案" class="my-collapse" />
    ));
    expect(queryPart(container, 'root')!.className).toBe('animal-collapse my-collapse');
  });
});

import { fireEvent, render, screen } from '@testing-library/svelte';
import { createRawSnippet, flushSync } from 'svelte';
import { describe, expect, it, vi } from 'vite-plus/test';

import { Collapse } from '../src/collapse/index.js';
import CollapseBind from './fixtures/CollapseBind.svelte';

const text = (value: string) =>
  createRawSnippet(() => ({
    render: () => `<span>${value}</span>`,
  }));

function renderCollapse(props: Record<string, unknown> = {}) {
  return render(Collapse, {
    props: { question: text('问题'), answer: text('答案'), ...props },
  });
}

describe('Collapse', () => {
  it('非受控：默认收起，点击后展开', async () => {
    renderCollapse();

    const root = document.querySelector('.animal-collapse') as HTMLElement;
    const header = screen.getByRole('button');

    expect(root.getAttribute('data-state')).toBe('closed');
    expect(header.getAttribute('aria-expanded')).toBe('false');

    await fireEvent.click(header);
    flushSync();

    expect(root.getAttribute('data-state')).toBe('open');
    expect(header.getAttribute('aria-expanded')).toBe('true');
  });

  it('question / answer 也接受纯文本', () => {
    render(Collapse, { props: { question: '纯问题', answer: '纯答案' } });

    expect(screen.getByText('纯问题')).not.toBeNull();
    expect(screen.getByText('纯答案')).not.toBeNull();
  });

  it('非受控：defaultExpanded 决定初值', () => {
    renderCollapse({ defaultExpanded: true });

    const root = document.querySelector('.animal-collapse') as HTMLElement;
    expect(root.getAttribute('data-state')).toBe('open');
  });

  it('受控：点击只派发事件，不改变自身状态', async () => {
    const onExpandedChange = vi.fn();
    renderCollapse({ expanded: false, onExpandedChange });

    const root = document.querySelector('.animal-collapse') as HTMLElement;

    await fireEvent.click(screen.getByRole('button'));
    flushSync();

    expect(onExpandedChange).toHaveBeenCalledWith(true, { reason: 'user' });
    expect(root.getAttribute('data-state')).toBe('closed');
  });

  it('受控：expanded 变化后状态跟随', () => {
    const { rerender } = renderCollapse({ expanded: false });
    const root = document.querySelector('.animal-collapse') as HTMLElement;

    expect(root.getAttribute('data-state')).toBe('closed');

    rerender({ question: text('问题'), answer: text('答案'), expanded: true });
    flushSync();

    expect(root.getAttribute('data-state')).toBe('open');
  });

  it('bind:expanded 可双向同步', async () => {
    render(CollapseBind);

    const root = document.querySelector('.animal-collapse') as HTMLElement;
    const header = screen.getByRole('button');
    const output = screen.getByTestId('value');

    expect(output.textContent).toBe('false');

    await fireEvent.click(header);
    flushSync();

    expect(output.textContent).toBe('true');
    expect(root.getAttribute('data-state')).toBe('open');
  });

  it('disabled 时不切换，也不派发事件', async () => {
    const onExpandedChange = vi.fn();
    renderCollapse({ disabled: true, onExpandedChange });

    const root = document.querySelector('.animal-collapse') as HTMLElement;

    await fireEvent.click(screen.getByRole('button'));
    flushSync();

    expect(root.getAttribute('data-state')).toBe('closed');
    expect(root.hasAttribute('data-disabled')).toBe(true);
    expect(onExpandedChange).not.toHaveBeenCalled();
  });

  it('aria-controls 指向面板，面板反过来引用 header', () => {
    renderCollapse();

    const header = screen.getByRole('button');
    const panel = screen.getByRole('region');

    expect(header.getAttribute('aria-controls')).toBe(panel.id);
    expect(panel.getAttribute('aria-labelledby')).toBe(header.id);
  });

  it('panel 与 content 是两层，契约的 part 都在', () => {
    renderCollapse();

    for (const part of ['root', 'header', 'icon', 'title', 'decoration', 'panel', 'content']) {
      expect(document.querySelector(`[data-part="${part}"]`)).not.toBeNull();
    }
  });
});

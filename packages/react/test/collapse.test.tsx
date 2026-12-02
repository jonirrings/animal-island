import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vite-plus/test';

import { Collapse } from '../src/collapse/index.js';

describe('Collapse', () => {
  it('非受控：默认收起，点击后展开', async () => {
    render(<Collapse question="问题" answer="答案" />);
    const root = screen.getByText('问题').closest('.animal-collapse') as HTMLElement;
    const header = screen.getByRole('button');

    expect(root).toHaveAttribute('data-state', 'closed');
    expect(header).toHaveAttribute('aria-expanded', 'false');

    await userEvent.click(header);

    expect(root).toHaveAttribute('data-state', 'open');
    expect(header).toHaveAttribute('aria-expanded', 'true');
  });

  it('非受控：defaultExpanded 决定初值', () => {
    render(<Collapse question="问题" answer="答案" defaultExpanded />);
    const root = screen.getByText('问题').closest('.animal-collapse') as HTMLElement;
    expect(root).toHaveAttribute('data-state', 'open');
  });

  it('受控：点击只派发事件，不改变自身状态', async () => {
    const onExpandedChange = vi.fn();
    render(<Collapse question="问题" answer="答案" expanded={false} onExpandedChange={onExpandedChange} />);
    const root = screen.getByText('问题').closest('.animal-collapse') as HTMLElement;

    await userEvent.click(screen.getByRole('button'));

    expect(onExpandedChange).toHaveBeenCalledWith(true, { reason: 'user' });
    expect(root).toHaveAttribute('data-state', 'closed');
  });

  it('受控：expanded 变化后状态跟随', () => {
    const { rerender } = render(<Collapse question="问题" answer="答案" expanded={false} />);
    const root = screen.getByText('问题').closest('.animal-collapse') as HTMLElement;

    rerender(<Collapse question="问题" answer="答案" expanded />);
    expect(root).toHaveAttribute('data-state', 'open');
  });

  it('disabled 时不切换，也不派发事件', async () => {
    const onExpandedChange = vi.fn();
    render(<Collapse question="问题" answer="答案" disabled onExpandedChange={onExpandedChange} />);
    const root = screen.getByText('问题').closest('.animal-collapse') as HTMLElement;

    await userEvent.click(screen.getByRole('button'));

    expect(root).toHaveAttribute('data-state', 'closed');
    expect(root).toHaveAttribute('data-disabled');
    expect(onExpandedChange).not.toHaveBeenCalled();
  });

  it('aria-controls 指向面板，面板反过来引用 header', () => {
    render(<Collapse question="问题" answer="答案" />);
    const header = screen.getByRole('button');
    const panel = screen.getByRole('region');

    expect(header.getAttribute('aria-controls')).toBe(panel.id);
    expect(panel.getAttribute('aria-labelledby')).toBe(header.id);
  });

  it('panel 与 content 是两层，契约的 part 都在', () => {
    const { container } = render(<Collapse question="问题" answer="答案" />);
    expect(container.querySelector('[data-part="root"]')).toBeTruthy();
    expect(container.querySelector('[data-part="header"]')).toBeTruthy();
    expect(container.querySelector('[data-part="panel"]')).toBeTruthy();
    expect(container.querySelector('[data-part="content"]')).toBeTruthy();
  });
});

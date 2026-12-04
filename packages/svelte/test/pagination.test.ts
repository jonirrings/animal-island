import { fireEvent, render } from '@testing-library/svelte';
import { tick } from 'svelte';
import { describe, expect, it, vi } from 'vite-plus/test';

import { Pagination } from '../src/pagination/index.js';

const pageButton = (container: HTMLElement, name: string) => {
  const found = [...container.querySelectorAll<HTMLButtonElement>('button')].find(
    (button) => button.textContent === name,
  );
  if (!found) throw new Error(`找不到页码按钮 ${name}`);
  return found;
};

const part = (container: HTMLElement, name: string) =>
  container.querySelector<HTMLElement>(`[data-part="${name}"]`);

describe('Pagination', () => {
  it('root 是 nav，类名与无障碍名符合契约', async () => {
    const { container } = render(Pagination, { props: { total: 50, pageSize: 10 } });
    await tick();
    const root = part(container, 'root')!;

    expect(root.tagName).toBe('NAV');
    expect(root.getAttribute('aria-label')).toBe('分页');
    expect(root.className).toBe('animal-pagination animal-pagination--orange');
  });

  it('variant 换成修饰符类名', async () => {
    const { container } = render(Pagination, {
      props: { total: 50, pageSize: 10, variant: 'teal' },
    });
    await tick();
    expect(part(container, 'root')!.className).toBe(
      'animal-pagination animal-pagination--teal',
    );
  });

  it('渲染页码序列与导航按钮', async () => {
    const { container } = render(Pagination, { props: { total: 50, pageSize: 10 } });
    await tick();

    for (const page of [1, 2, 3, 4, 5]) {
      expect(pageButton(container, String(page))).toBeTruthy();
    }
    expect(part(container, 'prev')!.getAttribute('aria-label')).toBe('上一页');
    expect(part(container, 'next')!.getAttribute('aria-label')).toBe('下一页');
  });

  it('当前页带 data-active 与 aria-current', async () => {
    const { container } = render(Pagination, {
      props: { total: 50, pageSize: 10, defaultCurrent: 2 },
    });
    await tick();
    const active = pageButton(container, '2');

    expect(active.hasAttribute('data-active')).toBe(true);
    expect(active.getAttribute('aria-current')).toBe('page');
    expect(pageButton(container, '1').hasAttribute('data-active')).toBe(false);
  });

  it('页数超过 7 页时两端显示省略号，且对读屏隐藏', async () => {
    const { container } = render(Pagination, {
      props: { total: 100, pageSize: 10, defaultCurrent: 5 },
    });
    await tick();
    const ellipsis = container.querySelectorAll('[data-part="ellipsis"]');

    expect(ellipsis).toHaveLength(2);
    for (const item of ellipsis) {
      expect(item.textContent).toBe('···');
      expect(item.getAttribute('aria-hidden')).toBe('true');
      expect(item.className).toBe('animal-pagination__ellipsis');
    }
    expect(pageButton(container, '1')).toBeTruthy();
    expect(pageButton(container, '10')).toBeTruthy();
  });

  it('点击页码触发 onChange 并更新高亮', async () => {
    const onChange = vi.fn();
    const { container } = render(Pagination, {
      props: { total: 50, pageSize: 10, onChange },
    });
    await tick();

    await fireEvent.click(pageButton(container, '3'));
    expect(onChange).toHaveBeenCalledWith(3, 10);
    expect(pageButton(container, '3').hasAttribute('data-active')).toBe(true);
  });

  it('受控模式：外部不更新 current 时高亮不动', async () => {
    const onChange = vi.fn();
    const { container, rerender } = render(Pagination, {
      props: { total: 50, pageSize: 10, current: 1, onChange },
    });
    await tick();

    await fireEvent.click(pageButton(container, '2'));
    expect(onChange).toHaveBeenCalledWith(2, 10);
    expect(pageButton(container, '1').getAttribute('aria-current')).toBe('page');

    await rerender({ current: 2 });
    await tick();
    expect(pageButton(container, '2').getAttribute('aria-current')).toBe('page');
  });

  it('首页禁用上一页，末页禁用下一页', async () => {
    const first = render(Pagination, { props: { total: 50, pageSize: 10 } });
    await tick();
    expect((part(first.container, 'prev') as HTMLButtonElement).disabled).toBe(true);
    expect((part(first.container, 'next') as HTMLButtonElement).disabled).toBe(false);

    const last = render(Pagination, {
      props: { total: 50, pageSize: 10, defaultCurrent: 5 },
    });
    await tick();
    expect((part(last.container, 'prev') as HTMLButtonElement).disabled).toBe(false);
    expect((part(last.container, 'next') as HTMLButtonElement).disabled).toBe(true);
  });

  it('showTotal 显示按模板展开的总条数', async () => {
    const { container } = render(Pagination, {
      props: { total: 123, pageSize: 10, showTotal: true },
    });
    await tick();
    const total = part(container, 'total')!;

    expect(total.textContent).toBe('共 123 条');
    expect(total.className).toBe('animal-pagination__total');
  });

  it('messages 可整句替换文案', async () => {
    const { container } = render(Pagination, {
      props: { total: 12, showTotal: true, messages: { total: '{total} items' } },
    });
    await tick();
    expect(part(container, 'total')!.textContent).toBe('12 items');
  });

  it('showSizeChanger 打开列表并切换每页条数', async () => {
    const onChange = vi.fn();
    const onShowSizeChange = vi.fn();
    const { container } = render(Pagination, {
      props: {
        total: 100,
        pageSize: 10,
        current: 10,
        showSizeChanger: true,
        pageSizeOptions: [10, 20, 50],
        onChange,
        onShowSizeChange,
      },
    });
    await tick();

    const trigger = part(container, 'sizeTrigger')!;
    expect(trigger.getAttribute('aria-label')).toBe('每页 10 条，10 条/页');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');

    await fireEvent.click(trigger);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(part(container, 'sizeChanger')!.hasAttribute('data-open')).toBe(true);
    expect(container.querySelector('[role="listbox"]')!.getAttribute('aria-label')).toBe(
      '选择每页条数',
    );

    const option = [...container.querySelectorAll<HTMLElement>('[role="option"]')].find(
      (item) => item.textContent === '20 条/页',
    )!;
    await fireEvent.click(option);

    expect(onShowSizeChange).toHaveBeenCalledWith(5, 20);
    expect(onChange).toHaveBeenCalledWith(5, 20);
    expect(container.querySelector('[role="listbox"]')).toBeNull();
  });

  it('Escape 关闭每页条数列表', async () => {
    const { container } = render(Pagination, {
      props: { total: 100, showSizeChanger: true },
    });
    await tick();

    await fireEvent.click(part(container, 'sizeTrigger')!);
    expect(container.querySelector('[role="listbox"]')).not.toBeNull();

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await tick();
    expect(container.querySelector('[role="listbox"]')).toBeNull();
  });

  it('showQuickJumper 过滤非数字，回车跳页并清空', async () => {
    const onChange = vi.fn();
    const { container } = render(Pagination, {
      props: { total: 100, pageSize: 10, showQuickJumper: true, onChange },
    });
    await tick();

    const input = part(container, 'jumperInput') as HTMLInputElement;
    expect(input.getAttribute('aria-label')).toBe('跳转到指定页');

    await fireEvent.input(input, { target: { value: '9a9' } });
    expect(input.value).toBe('99');

    await fireEvent.keyDown(input, { key: 'Enter' });
    expect(onChange).toHaveBeenCalledWith(10, 10);
    expect(input.value).toBe('');
  });

  it('disabled 禁用全部交互并在 root 上标记', async () => {
    const { container } = render(Pagination, {
      props: { total: 50, pageSize: 10, defaultCurrent: 2, disabled: true },
    });
    await tick();

    expect(part(container, 'root')!.hasAttribute('data-disabled')).toBe(true);
    expect((part(container, 'prev') as HTMLButtonElement).disabled).toBe(true);
    expect((part(container, 'next') as HTMLButtonElement).disabled).toBe(true);
    expect(pageButton(container, '3').disabled).toBe(true);
  });
});

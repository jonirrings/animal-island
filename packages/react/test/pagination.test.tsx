import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vite-plus/test';

import { Pagination } from '../src/pagination/index.js';

const nav = () => screen.getByRole('navigation', { name: '分页' });

describe('Pagination', () => {
  it('root 是 nav，类名与无障碍名符合契约', () => {
    render(<Pagination total={50} pageSize={10} />);

    expect(nav().tagName).toBe('NAV');
    expect(nav().getAttribute('data-part')).toBe('root');
    expect(nav().className).toBe('animal-pagination animal-pagination--orange');
  });

  it('variant 换成修饰符类名', () => {
    render(<Pagination total={50} pageSize={10} variant="teal" />);
    expect(nav().className).toBe('animal-pagination animal-pagination--teal');
  });

  it('渲染页码序列与导航按钮', () => {
    render(<Pagination total={50} pageSize={10} />);

    for (const page of [1, 2, 3, 4, 5]) {
      expect(screen.getByRole('button', { name: String(page) })).toBeInTheDocument();
    }
    expect(screen.getByRole('button', { name: '上一页' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '下一页' })).toBeInTheDocument();
  });

  it('当前页带 data-active 与 aria-current', () => {
    render(<Pagination total={50} pageSize={10} defaultCurrent={2} />);
    const active = screen.getByRole('button', { name: '2' });

    expect(active.hasAttribute('data-active')).toBe(true);
    expect(active.getAttribute('aria-current')).toBe('page');
    expect(screen.getByRole('button', { name: '1' }).hasAttribute('data-active')).toBe(false);
  });

  it('页数超过 7 页时两端显示省略号，且对读屏隐藏', () => {
    const { container } = render(
      <Pagination total={100} pageSize={10} defaultCurrent={5} />,
    );
    const ellipsis = container.querySelectorAll('[data-part="ellipsis"]');

    expect(ellipsis).toHaveLength(2);
    for (const item of ellipsis) {
      expect(item.textContent).toBe('···');
      expect(item.getAttribute('aria-hidden')).toBe('true');
      expect(item.className).toBe('animal-pagination__ellipsis');
    }
    expect(screen.getByRole('button', { name: '1' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '10' })).toBeInTheDocument();
  });

  it('点击页码触发 onChange', () => {
    const onChange = vi.fn();
    render(<Pagination total={50} pageSize={10} onChange={onChange} />);

    fireEvent.click(screen.getByRole('button', { name: '3' }));
    expect(onChange).toHaveBeenCalledWith(3, 10);
    expect(screen.getByRole('button', { name: '3' }).hasAttribute('data-active')).toBe(true);
  });

  it('受控模式：外部不更新 current 时高亮不动', () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <Pagination total={50} pageSize={10} current={1} onChange={onChange} />,
    );

    fireEvent.click(screen.getByRole('button', { name: '2' }));
    expect(onChange).toHaveBeenCalledWith(2, 10);
    expect(screen.getByRole('button', { name: '1' }).getAttribute('aria-current')).toBe('page');

    rerender(<Pagination total={50} pageSize={10} current={2} onChange={onChange} />);
    expect(screen.getByRole('button', { name: '2' }).getAttribute('aria-current')).toBe('page');
  });

  it('首页禁用上一页，末页禁用下一页', () => {
    const first = render(<Pagination total={50} pageSize={10} />);
    expect(screen.getByRole('button', { name: '上一页' })).toBeDisabled();
    expect(screen.getByRole('button', { name: '下一页' })).toBeEnabled();
    first.unmount();

    render(<Pagination total={50} pageSize={10} defaultCurrent={5} />);
    expect(screen.getByRole('button', { name: '上一页' })).toBeEnabled();
    expect(screen.getByRole('button', { name: '下一页' })).toBeDisabled();
  });

  it('showTotal 显示按模板展开的总条数', () => {
    const { container } = render(<Pagination total={123} pageSize={10} showTotal />);
    const total = container.querySelector('[data-part="total"]')!;

    expect(total.textContent).toBe('共 123 条');
    expect(total.className).toBe('animal-pagination__total');
  });

  it('messages 可整句替换文案', () => {
    const { container } = render(
      <Pagination
        total={12}
        showTotal
        messages={{ total: '{total} items', prev: 'Previous' }}
      />,
    );

    expect(container.querySelector('[data-part="total"]')!.textContent).toBe('12 items');
    expect(screen.getByRole('button', { name: 'Previous' })).toBeInTheDocument();
  });

  it('showSizeChanger 打开列表并切换每页条数', () => {
    const onChange = vi.fn();
    const onShowSizeChange = vi.fn();
    render(
      <Pagination
        total={100}
        pageSize={10}
        current={10}
        showSizeChanger
        pageSizeOptions={[10, 20, 50]}
        onChange={onChange}
        onShowSizeChange={onShowSizeChange}
      />,
    );

    const trigger = screen.getByRole('button', { name: '每页 10 条，10 条/页' });
    expect(trigger.getAttribute('aria-expanded')).toBe('false');

    fireEvent.click(trigger);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(trigger.closest('[data-part="sizeChanger"]')!.hasAttribute('data-open')).toBe(true);
    expect(screen.getByRole('listbox', { name: '选择每页条数' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('option', { name: '20 条/页' }));
    expect(onShowSizeChange).toHaveBeenCalledWith(5, 20);
    expect(onChange).toHaveBeenCalledWith(5, 20);
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('Escape 关闭每页条数列表', () => {
    render(<Pagination total={100} showSizeChanger />);

    fireEvent.click(screen.getByRole('button', { name: '每页 10 条，10 条/页' }));
    expect(screen.getByRole('listbox')).toBeInTheDocument();

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('showQuickJumper 过滤非数字，回车跳页并清空', () => {
    const onChange = vi.fn();
    render(<Pagination total={100} pageSize={10} showQuickJumper onChange={onChange} />);

    const input = screen.getByRole('textbox', { name: '跳转到指定页' });
    fireEvent.change(input, { target: { value: '9a9' } });
    expect(input).toHaveValue('99');

    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onChange).toHaveBeenCalledWith(10, 10);
    expect(input).toHaveValue('');
  });

  it('disabled 禁用全部交互并在 root 上标记', () => {
    render(<Pagination total={50} pageSize={10} defaultCurrent={2} disabled />);

    expect(nav().hasAttribute('data-disabled')).toBe(true);
    expect(screen.getByRole('button', { name: '上一页' })).toBeDisabled();
    expect(screen.getByRole('button', { name: '下一页' })).toBeDisabled();
    expect(screen.getByRole('button', { name: '3' })).toBeDisabled();
  });
});

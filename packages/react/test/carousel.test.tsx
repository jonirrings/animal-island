import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';

import { Carousel } from '../src/carousel/index.js';

const items = [<div key="1">海滩</div>, <div key="2">广场</div>, <div key="3">博物馆</div>];

const activeSlide = () =>
  document.querySelector<HTMLElement>('[data-part="slide"][data-active]')!;

describe('Carousel', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('region 与 slide 的语义符合契约', () => {
    const { container } = render(<Carousel items={items} />);
    const root = container.querySelector('[data-part="root"]')!;

    expect(root.tagName).toBe('SECTION');
    expect(root.getAttribute('role')).toBe('region');
    expect(root.getAttribute('aria-roledescription')).toBe('carousel');
    expect(root.getAttribute('aria-label')).toBe('轮播图');
    expect(root.getAttribute('tabindex')).toBe('0');
    expect(root.className).toBe('animal-carousel');

    const slides = container.querySelectorAll('[data-part="slide"]');
    expect(slides).toHaveLength(3);
    expect(slides[0].getAttribute('aria-label')).toBe('第 1 张，共 3 张');
    expect(slides[0].getAttribute('aria-hidden')).toBe('false');
    expect(slides[0].hasAttribute('data-active')).toBe(true);
    expect(slides[1].getAttribute('aria-hidden')).toBe('true');
    expect(slides[1].hasAttribute('data-active')).toBe(false);
  });

  it('点击箭头与圆点切换', () => {
    const onChange = vi.fn();
    const { container } = render(<Carousel items={items} onChange={onChange} />);

    fireEvent.click(screen.getByRole('button', { name: '下一张' }));
    expect(onChange).toHaveBeenLastCalledWith(1);
    expect(activeSlide().textContent).toBe('广场');

    fireEvent.click(screen.getByRole('button', { name: '转到第 3 张' }));
    expect(onChange).toHaveBeenLastCalledWith(2);
    expect(activeSlide().textContent).toBe('博物馆');

    fireEvent.click(screen.getByRole('button', { name: '上一张' }));
    expect(onChange).toHaveBeenLastCalledWith(1);

    const dot = container.querySelectorAll('[data-part="dot"]')[1];
    expect(dot.getAttribute('aria-current')).toBe('true');
    expect(dot.hasAttribute('data-active')).toBe(true);
  });

  it('受控 activeIndex 不自行改变', () => {
    const onChange = vi.fn();
    render(<Carousel items={items} activeIndex={0} onChange={onChange} />);

    fireEvent.click(screen.getByRole('button', { name: '下一张' }));
    expect(onChange).toHaveBeenCalledWith(1);
    expect(activeSlide().textContent).toBe('海滩');
  });

  it('方向键、Home 与 End 导航', () => {
    render(<Carousel items={items} />);
    const root = screen.getByRole('region');

    fireEvent.keyDown(root, { key: 'ArrowRight' });
    expect(activeSlide().textContent).toBe('广场');

    fireEvent.keyDown(root, { key: 'End' });
    expect(activeSlide().textContent).toBe('博物馆');

    fireEvent.keyDown(root, { key: 'ArrowRight' });
    expect(activeSlide().textContent).toBe('海滩');

    fireEvent.keyDown(root, { key: 'ArrowLeft' });
    expect(activeSlide().textContent).toBe('博物馆');

    fireEvent.keyDown(root, { key: 'Home' });
    expect(activeSlide().textContent).toBe('海滩');
  });

  it('父级 preventDefault 后不再处理按键', () => {
    render(
      <Carousel
        items={items}
        onKeyDown={(event) => {
          if (event.key === 'ArrowRight') event.preventDefault();
        }}
      />,
    );

    fireEvent.keyDown(screen.getByRole('region'), { key: 'ArrowRight' });
    expect(activeSlide().textContent).toBe('海滩');
  });

  it('autoplay 按间隔切换', () => {
    vi.useFakeTimers();
    const onChange = vi.fn();
    render(<Carousel items={items} autoplay interval={2_000} onChange={onChange} />);

    act(() => {
      vi.advanceTimersByTime(2_000);
    });
    expect(onChange).toHaveBeenCalledWith(1);
    expect(activeSlide().textContent).toBe('广场');
  });

  it('interval 低于 1000ms 时按 1000ms 处理', () => {
    vi.useFakeTimers();
    const onChange = vi.fn();
    render(<Carousel items={items} autoplay interval={10} onChange={onChange} />);

    act(() => {
      vi.advanceTimersByTime(999);
    });
    expect(onChange).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(onChange).toHaveBeenCalledWith(1);
  });

  it('焦点进入后暂停，并可从播放控制恢复', () => {
    vi.useFakeTimers();
    const onChange = vi.fn();
    render(<Carousel items={items} autoplay interval={1_000} onChange={onChange} />);

    const root = screen.getByRole('region');
    fireEvent.focus(root);
    expect(screen.getByRole('button', { name: '继续自动播放' })).toHaveTextContent('播放');

    act(() => {
      vi.advanceTimersByTime(3_000);
    });
    expect(onChange).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: '继续自动播放' }));
    expect(screen.getByRole('button', { name: '暂停自动播放' })).toHaveTextContent('暂停');

    act(() => {
      vi.advanceTimersByTime(1_000);
    });
    expect(onChange).toHaveBeenCalledWith(1);
  });

  it('鼠标悬停暂停，离开后恢复', () => {
    vi.useFakeTimers();
    const onChange = vi.fn();
    render(<Carousel items={items} autoplay interval={1_000} onChange={onChange} />);
    const root = screen.getByRole('region');

    fireEvent.mouseEnter(root);
    act(() => {
      vi.advanceTimersByTime(2_000);
    });
    expect(onChange).not.toHaveBeenCalled();

    fireEvent.mouseLeave(root);
    act(() => {
      vi.advanceTimersByTime(1_000);
    });
    expect(onChange).toHaveBeenCalledWith(1);
  });

  it('非循环模式在边界禁用箭头', () => {
    render(<Carousel items={items} loop={false} />);

    expect(screen.getByRole('button', { name: '上一张' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: '转到第 3 张' }));
    expect(screen.getByRole('button', { name: '下一张' })).toBeDisabled();
  });

  it('可隐藏箭头与圆点，单张内容不渲染控制器', () => {
    const { container, rerender } = render(
      <Carousel items={items} showArrows={false} showDots={false} />,
    );
    expect(container.querySelector('[data-part="prev"]')).toBeNull();
    expect(container.querySelector('[data-part="dots"]')).toBeNull();

    rerender(<Carousel items={[items[0]]} />);
    expect(container.querySelector('[data-part="prev"]')).toBeNull();
    expect(container.querySelector('[data-part="dots"]')).toBeNull();
  });

  it('messages 可覆盖无障碍文案与模板', () => {
    const { container } = render(
      <Carousel
        items={items}
        messages={{
          ariaLabel: '岛屿照片',
          slideLabel: 'Slide {index} of {total}',
          next: 'Next',
        }}
      />,
    );

    expect(screen.getByRole('region', { name: '岛屿照片' })).toBeInTheDocument();
    expect(container.querySelector('[data-part="slide"]')!.getAttribute('aria-label')).toBe(
      'Slide 1 of 3',
    );
    expect(screen.getByRole('button', { name: 'Next' })).toBeInTheDocument();
  });
});

import { fireEvent, render } from '@testing-library/svelte';
import { tick } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';

import { Carousel } from '../src/carousel/index.js';

const items = ['海滩', '广场', '博物馆'];

const part = (container: HTMLElement, name: string) =>
  container.querySelector<HTMLElement>(`[data-part="${name}"]`);

const activeSlide = (container: HTMLElement) =>
  container.querySelector<HTMLElement>('[data-part="slide"][data-active]')!;

describe('Carousel', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('region 与 slide 的语义符合契约', async () => {
    const { container } = render(Carousel, { props: { items } });
    await tick();
    const root = part(container, 'root')!;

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

  it('点击箭头与圆点切换', async () => {
    const onChange = vi.fn();
    const { container } = render(Carousel, { props: { items, onChange } });
    await tick();

    await fireEvent.click(part(container, 'next')!);
    expect(onChange).toHaveBeenLastCalledWith(1);
    expect(activeSlide(container).textContent).toBe('广场');

    await fireEvent.click(container.querySelectorAll('[data-part="dot"]')[2]);
    expect(onChange).toHaveBeenLastCalledWith(2);
    expect(activeSlide(container).textContent).toBe('博物馆');

    await fireEvent.click(part(container, 'prev')!);
    expect(onChange).toHaveBeenLastCalledWith(1);

    const dot = container.querySelectorAll('[data-part="dot"]')[1];
    expect(dot.getAttribute('aria-current')).toBe('true');
    expect(dot.hasAttribute('data-active')).toBe(true);
  });

  it('受控 activeIndex 不自行改变', async () => {
    const onChange = vi.fn();
    const { container } = render(Carousel, {
      props: { items, activeIndex: 0, onChange },
    });
    await tick();

    await fireEvent.click(part(container, 'next')!);
    expect(onChange).toHaveBeenCalledWith(1);
    expect(activeSlide(container).textContent).toBe('海滩');
  });

  it('方向键、Home 与 End 导航', async () => {
    const { container } = render(Carousel, { props: { items } });
    await tick();
    const root = part(container, 'root')!;

    await fireEvent.keyDown(root, { key: 'ArrowRight' });
    expect(activeSlide(container).textContent).toBe('广场');

    await fireEvent.keyDown(root, { key: 'End' });
    expect(activeSlide(container).textContent).toBe('博物馆');

    await fireEvent.keyDown(root, { key: 'ArrowRight' });
    expect(activeSlide(container).textContent).toBe('海滩');

    await fireEvent.keyDown(root, { key: 'ArrowLeft' });
    expect(activeSlide(container).textContent).toBe('博物馆');

    await fireEvent.keyDown(root, { key: 'Home' });
    expect(activeSlide(container).textContent).toBe('海滩');
  });

  it('父级 preventDefault 后不再处理按键', async () => {
    const { container } = render(Carousel, {
      props: {
        items,
        onkeydown: (event: KeyboardEvent) => {
          if (event.key === 'ArrowRight') event.preventDefault();
        },
      },
    });
    await tick();

    await fireEvent.keyDown(part(container, 'root')!, { key: 'ArrowRight' });
    expect(activeSlide(container).textContent).toBe('海滩');
  });

  it('autoplay 按间隔切换', async () => {
    vi.useFakeTimers();
    const onChange = vi.fn();
    const { container } = render(Carousel, {
      props: { items, autoplay: true, interval: 2_000, onChange },
    });
    await tick();

    vi.advanceTimersByTime(2_000);
    await tick();
    expect(onChange).toHaveBeenCalledWith(1);
    expect(activeSlide(container).textContent).toBe('广场');
  });

  it('interval 低于 1000ms 时按 1000ms 处理', async () => {
    vi.useFakeTimers();
    const onChange = vi.fn();
    render(Carousel, { props: { items, autoplay: true, interval: 10, onChange } });
    await tick();

    vi.advanceTimersByTime(999);
    await tick();
    expect(onChange).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    await tick();
    expect(onChange).toHaveBeenCalledWith(1);
  });

  it('焦点进入后暂停，并可从播放控制恢复', async () => {
    vi.useFakeTimers();
    const onChange = vi.fn();
    const { container } = render(Carousel, {
      props: { items, autoplay: true, interval: 1_000, onChange },
    });
    await tick();

    await fireEvent.focusIn(part(container, 'root')!);
    expect(part(container, 'rotationControl')!.getAttribute('aria-label')).toBe('继续自动播放');

    vi.advanceTimersByTime(3_000);
    await tick();
    expect(onChange).not.toHaveBeenCalled();

    await fireEvent.click(part(container, 'rotationControl')!);
    expect(part(container, 'rotationControl')!.getAttribute('aria-label')).toBe('暂停自动播放');

    vi.advanceTimersByTime(1_000);
    await tick();
    expect(onChange).toHaveBeenCalledWith(1);
  });

  it('鼠标悬停暂停，离开后恢复', async () => {
    vi.useFakeTimers();
    const onChange = vi.fn();
    const { container } = render(Carousel, {
      props: { items, autoplay: true, interval: 1_000, onChange },
    });
    await tick();

    await fireEvent.mouseEnter(part(container, 'root')!);
    vi.advanceTimersByTime(2_000);
    await tick();
    expect(onChange).not.toHaveBeenCalled();

    await fireEvent.mouseLeave(part(container, 'root')!);
    vi.advanceTimersByTime(1_000);
    await tick();
    expect(onChange).toHaveBeenCalledWith(1);
  });

  it('非循环模式在边界禁用箭头', async () => {
    const { container } = render(Carousel, { props: { items, loop: false } });
    await tick();

    expect((part(container, 'prev') as HTMLButtonElement).disabled).toBe(true);
    await fireEvent.click(container.querySelectorAll('[data-part="dot"]')[2]);
    expect((part(container, 'next') as HTMLButtonElement).disabled).toBe(true);
  });

  it('可隐藏箭头与圆点，单张内容不渲染控制器', async () => {
    const { container } = render(Carousel, {
      props: { items, showArrows: false, showDots: false },
    });
    await tick();
    expect(part(container, 'prev')).toBeNull();
    expect(part(container, 'dots')).toBeNull();

    const single = render(Carousel, { props: { items: ['海滩'] } });
    await tick();
    expect(part(single.container, 'prev')).toBeNull();
    expect(part(single.container, 'dots')).toBeNull();
  });

  it('messages 可覆盖无障碍文案与模板', async () => {
    const { container } = render(Carousel, {
      props: {
        items,
        messages: { ariaLabel: '岛屿照片', slideLabel: 'Slide {index} of {total}', next: 'Next' },
      },
    });
    await tick();

    expect(part(container, 'root')!.getAttribute('aria-label')).toBe('岛屿照片');
    expect(container.querySelector('[data-part="slide"]')!.getAttribute('aria-label')).toBe(
      'Slide 1 of 3',
    );
    expect(part(container, 'next')!.getAttribute('aria-label')).toBe('Next');
  });
});

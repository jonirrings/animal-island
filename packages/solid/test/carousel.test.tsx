import { afterEach, describe, expect, it, vi } from 'vite-plus/test';

import { Carousel } from '../src/carousel/index.js';
import { click, flush, mount, queryPart } from './helpers.js';

const items = [<div>海滩</div>, <div>广场</div>, <div>博物馆</div>];

const activeSlide = (container: HTMLElement) =>
  container.querySelector<HTMLElement>('[data-part="slide"][data-active]')!;

describe('Carousel', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('region 与 slide 的语义符合契约', () => {
    const { container } = mount(() => <Carousel items={items} />);
    const root = queryPart<HTMLElement>(container, 'root')!;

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
    const calls: number[] = [];
    const { container } = mount(() => (
      <Carousel items={items} onChange={(index) => calls.push(index)} />
    ));

    click(queryPart(container, 'next')!);
    expect(calls).toEqual([1]);
    expect(activeSlide(container).textContent).toBe('广场');

    click(container.querySelectorAll('[data-part="dot"]')[2]);
    expect(calls).toEqual([1, 2]);
    expect(activeSlide(container).textContent).toBe('博物馆');

    click(queryPart(container, 'prev')!);
    expect(calls.at(-1)).toBe(1);

    const dot = container.querySelectorAll('[data-part="dot"]')[1];
    expect(dot.getAttribute('aria-current')).toBe('true');
    expect(dot.hasAttribute('data-active')).toBe(true);
  });

  it('受控 activeIndex 不自行改变', () => {
    const calls: number[] = [];
    const { container } = mount(() => (
      <Carousel items={items} activeIndex={0} onChange={(index) => calls.push(index)} />
    ));

    click(queryPart(container, 'next')!);
    expect(calls).toEqual([1]);
    expect(activeSlide(container).textContent).toBe('海滩');
  });

  it('方向键、Home 与 End 导航', () => {
    const { container } = mount(() => <Carousel items={items} />);
    const root = queryPart(container, 'root')!;

    const press = (key: string) => {
      root.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
      flush();
    };

    press('ArrowRight');
    expect(activeSlide(container).textContent).toBe('广场');

    press('End');
    expect(activeSlide(container).textContent).toBe('博物馆');

    press('ArrowRight');
    expect(activeSlide(container).textContent).toBe('海滩');

    press('ArrowLeft');
    expect(activeSlide(container).textContent).toBe('博物馆');

    press('Home');
    expect(activeSlide(container).textContent).toBe('海滩');
  });

  it('父级 preventDefault 后不再处理按键', () => {
    const { container } = mount(() => (
      <Carousel
        items={items}
        onKeyDown={(event) => {
          if (event.key === 'ArrowRight') event.preventDefault();
        }}
      />
    ));

    queryPart(container, 'root')!.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }),
    );
    flush();
    expect(activeSlide(container).textContent).toBe('海滩');
  });

  it('autoplay 按间隔切换', () => {
    vi.useFakeTimers();
    const calls: number[] = [];
    const { container } = mount(() => (
      <Carousel items={items} autoplay interval={2_000} onChange={(index) => calls.push(index)} />
    ));

    vi.advanceTimersByTime(2_000);
    flush();
    expect(calls).toEqual([1]);
    expect(activeSlide(container).textContent).toBe('广场');
  });

  it('interval 低于 1000ms 时按 1000ms 处理', () => {
    vi.useFakeTimers();
    const calls: number[] = [];
    mount(() => (
      <Carousel items={items} autoplay interval={10} onChange={(index) => calls.push(index)} />
    ));

    vi.advanceTimersByTime(999);
    flush();
    expect(calls).toEqual([]);

    vi.advanceTimersByTime(1);
    flush();
    expect(calls).toEqual([1]);
  });

  it('焦点进入后暂停，并可从播放控制恢复', () => {
    vi.useFakeTimers();
    const calls: number[] = [];
    const { container } = mount(() => (
      <Carousel items={items} autoplay interval={1_000} onChange={(index) => calls.push(index)} />
    ));
    const root = queryPart(container, 'root')!;

    root.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    flush();
    expect(queryPart(container, 'rotationControl')!.getAttribute('aria-label')).toBe(
      '继续自动播放',
    );

    vi.advanceTimersByTime(3_000);
    flush();
    expect(calls).toEqual([]);

    click(queryPart(container, 'rotationControl')!);
    expect(queryPart(container, 'rotationControl')!.getAttribute('aria-label')).toBe(
      '暂停自动播放',
    );

    vi.advanceTimersByTime(1_000);
    flush();
    expect(calls).toEqual([1]);
  });

  it('鼠标悬停暂停，离开后恢复', () => {
    vi.useFakeTimers();
    const calls: number[] = [];
    const { container } = mount(() => (
      <Carousel items={items} autoplay interval={1_000} onChange={(index) => calls.push(index)} />
    ));
    const root = queryPart(container, 'root')!;

    root.dispatchEvent(new MouseEvent('mouseenter'));
    flush();
    vi.advanceTimersByTime(2_000);
    flush();
    expect(calls).toEqual([]);

    root.dispatchEvent(new MouseEvent('mouseleave'));
    flush();
    vi.advanceTimersByTime(1_000);
    flush();
    expect(calls).toEqual([1]);
  });

  it('非循环模式在边界禁用箭头', () => {
    const { container } = mount(() => <Carousel items={items} loop={false} />);

    expect((queryPart(container, 'prev') as HTMLButtonElement).disabled).toBe(true);
    click(container.querySelectorAll('[data-part="dot"]')[2]);
    expect((queryPart(container, 'next') as HTMLButtonElement).disabled).toBe(true);
  });

  it('可隐藏箭头与圆点，单张内容不渲染控制器', () => {
    const { container } = mount(() => (
      <Carousel items={items} showArrows={false} showDots={false} />
    ));
    expect(queryPart(container, 'prev')).toBeNull();
    expect(queryPart(container, 'dots')).toBeNull();

    const single = mount(() => <Carousel items={[<div>海滩</div>]} />);
    expect(queryPart(single.container, 'prev')).toBeNull();
    expect(queryPart(single.container, 'dots')).toBeNull();
  });

  it('messages 可覆盖无障碍文案与模板', () => {
    const { container } = mount(() => (
      <Carousel
        items={items}
        messages={{ ariaLabel: '岛屿照片', slideLabel: 'Slide {index} of {total}', next: 'Next' }}
      />
    ));

    expect(queryPart(container, 'root')!.getAttribute('aria-label')).toBe('岛屿照片');
    expect(container.querySelector('[data-part="slide"]')!.getAttribute('aria-label')).toBe(
      'Slide 1 of 3',
    );
    expect(queryPart(container, 'next')!.getAttribute('aria-label')).toBe('Next');
  });
});

'use client';

import { useEffect, useState, type RefObject } from 'react';

/**
 * 装饰波层的播放状态。
 *
 * 只有「元素在视口内且页面可见」时才运行波浪动画，避免后台或离屏装饰持续重绘。
 * 这里直接摸 IntersectionObserver / document，所以留在框架包内，不进 core（§6.2）。
 */
export function useWavePlayState(ref: RefObject<HTMLElement | null>, animated: boolean): boolean {
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element || !animated) {
      setPlaying(false);
      return;
    }

    let visible = typeof IntersectionObserver === 'undefined';
    const update = () => setPlaying(visible && !document.hidden);

    const observer =
      typeof IntersectionObserver === 'undefined'
        ? undefined
        : new IntersectionObserver(([entry]) => {
            visible = entry?.isIntersecting ?? false;
            update();
          });

    observer?.observe(element);
    document.addEventListener('visibilitychange', update);
    update();

    return () => {
      observer?.disconnect();
      document.removeEventListener('visibilitychange', update);
    };
  }, [animated, ref]);

  return playing;
}

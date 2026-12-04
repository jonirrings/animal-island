import { describe, expect, it } from 'vite-plus/test';

import { carouselClamp, carouselNormalize } from '../src/carousel.js';

describe('carouselClamp', () => {
  it('收敛到合法下标', () => {
    expect(carouselClamp(-1, 3)).toBe(0);
    expect(carouselClamp(5, 3)).toBe(2);
    expect(carouselClamp(1, 3)).toBe(1);
  });

  it('空列表与非有限数回到 0', () => {
    expect(carouselClamp(2, 0)).toBe(0);
    expect(carouselClamp(Number.NaN, 3)).toBe(0);
  });

  it('小数截断', () => {
    expect(carouselClamp(1.9, 3)).toBe(1);
  });
});

describe('carouselNormalize', () => {
  it('循环模式两端回绕', () => {
    expect(carouselNormalize(-1, 3, true)).toBe(2);
    expect(carouselNormalize(3, 3, true)).toBe(0);
    expect(carouselNormalize(4, 3, true)).toBe(1);
  });

  it('非循环模式收敛', () => {
    expect(carouselNormalize(-1, 3, false)).toBe(0);
    expect(carouselNormalize(3, 3, false)).toBe(2);
  });

  it('空列表恒为 0', () => {
    expect(carouselNormalize(5, 0, true)).toBe(0);
    expect(carouselNormalize(5, 0, false)).toBe(0);
  });
});

import { describe, expect, it } from 'vite-plus/test';

import { computeDropdownGeometry, type DropdownRect } from '../src/dropdown.js';

const trigger = (top: number, bottom: number, left = 100, right = 300): DropdownRect => ({
  top,
  bottom,
  left,
  right,
});

describe('computeDropdownGeometry', () => {
  it('下方放得下时向下', () => {
    const result = computeDropdownGeometry({
      trigger: trigger(100, 140),
      viewport: { width: 1000, height: 800 },
      dropdownHeight: 200,
    });
    expect(result).toEqual({ side: 'below', align: 'right' });
  });

  it('下方放不下且上方更大时向上', () => {
    const result = computeDropdownGeometry({
      trigger: trigger(600, 640),
      viewport: { width: 1000, height: 700 },
      dropdownHeight: 200,
    });
    expect(result.side).toBe('above');
  });

  it('两侧都放不下时选空间更大的一侧', () => {
    // 下方 20、上方 300：向下放不下（20 < 200），上方更大。
    const result = computeDropdownGeometry({
      trigger: trigger(300, 500),
      viewport: { width: 1000, height: 520 },
      dropdownHeight: 200,
    });
    expect(result.side).toBe('above');
  });

  it('空间相等时向下', () => {
    const result = computeDropdownGeometry({
      trigger: trigger(400, 400),
      viewport: { width: 1000, height: 800 },
      dropdownHeight: 200,
    });
    expect(result.side).toBe('below');
  });

  it('default 变体始终贴左，不侧弹', () => {
    const result = computeDropdownGeometry({
      trigger: trigger(100, 140, 900, 990),
      viewport: { width: 1000, height: 800 },
      dropdownHeight: 200,
      variant: 'default',
    });
    expect(result.align).toBe('right');
  });

  it('game 变体在右侧空间不足时向左侧弹', () => {
    const result = computeDropdownGeometry({
      trigger: trigger(100, 140, 700, 900),
      viewport: { width: 1000, height: 800 },
      dropdownHeight: 200,
      variant: 'game',
    });
    expect(result.align).toBe('left');
  });

  it('game 变体右侧放得下就向右', () => {
    const result = computeDropdownGeometry({
      trigger: trigger(100, 140, 100, 300),
      viewport: { width: 1000, height: 800 },
      dropdownHeight: 200,
      variant: 'game',
    });
    expect(result.align).toBe('right');
  });

  it('game 变体可以自定义面板宽度估计', () => {
    const result = computeDropdownGeometry({
      trigger: trigger(100, 140, 100, 700),
      viewport: { width: 1000, height: 800 },
      dropdownHeight: 200,
      variant: 'game',
      panelWidth: 400,
    });
    expect(result.align).toBe('left');
  });

  // game 的垂直位置照抄母版（React / Vue 两版逐字相同）。
  it('game 变体上下都容得下时与触发区垂直居中', () => {
    // 下方 460、上方 340，都大于 200 —— 母版此时用 top:50% + translateY(-50%)。
    const result = computeDropdownGeometry({
      trigger: trigger(340, 540),
      viewport: { width: 1000, height: 1000 },
      dropdownHeight: 200,
      variant: 'game',
    });
    expect(result.side).toBe('center');
  });

  it('game 变体下方放得下但上方不够居中时向下贴', () => {
    const result = computeDropdownGeometry({
      trigger: trigger(100, 140),
      viewport: { width: 1000, height: 800 },
      dropdownHeight: 200,
      variant: 'game',
    });
    expect(result.side).toBe('below');
  });

  it('game 变体下方放不下且上方更大时向上贴', () => {
    const result = computeDropdownGeometry({
      trigger: trigger(600, 640),
      viewport: { width: 1000, height: 700 },
      dropdownHeight: 200,
      variant: 'game',
    });
    expect(result.side).toBe('above');
  });

  it('game 变体下方放不下且上方不更大时向下贴', () => {
    // 下方 180 < 200，上方 30 更小 —— 两侧都放不下，取空间更大的下方。
    const result = computeDropdownGeometry({
      trigger: trigger(30, 520),
      viewport: { width: 1000, height: 700 },
      dropdownHeight: 200,
      variant: 'game',
    });
    expect(result.side).toBe('below');
  });

  it('default 变体不会产出 center', () => {
    const result = computeDropdownGeometry({
      trigger: trigger(340, 540),
      viewport: { width: 1000, height: 1000 },
      dropdownHeight: 200,
    });
    expect(result.side).toBe('below');
  });
});

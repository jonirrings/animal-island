import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vite-plus/test';

import { findEatenShapes } from './strokeEaten';
import { MIN_MARGIN, SIZE, outerMargins } from './svgGeometry';

/**
 * 图标数据层的两项视觉回归检查。
 *
 * 检测器移植自上游 `naive-icons/tests/`（MIT），判据与局限见两个源文件的文件头。
 * 这里只负责把它们指向本仓的 `icons/*.svg`，不再维护第二套判定逻辑。
 *
 * 生成器与 `--check` 保证的是「数据与 SVG 源逐节点一致」；
 * 这两个检查保证的是「SVG 源本身在 48×48 画布里画得对」。
 */

const ICON_DIR = fileURLToPath(new URL('../../../icons', import.meta.url));
const files = readdirSync(ICON_DIR).filter((file) => file.endsWith('.svg'));

const readIcon = (file: string): string => readFileSync(join(ICON_DIR, file), 'utf8');

describe('图标数据体检', () => {
  it('图标数量与库一致', () => {
    expect(files.length).toBe(936);
  });

  it(`每枚图标的描边外缘距画布边缘不小于 ${MIN_MARGIN} 单位`, () => {
    const bad: string[] = [];
    for (const file of files) {
      const margins = outerMargins(readIcon(file));
      if (Math.min(...margins) < MIN_MARGIN - 1e-6) {
        bad.push(`${file}: ${margins.map((value) => value.toFixed(2)).join(' / ')}`);
      }
    }
    expect(bad).toEqual([]);
  });

  it('边距按 48×48 画布计算', () => {
    expect(SIZE).toBe(48);
  });

  it('小色块不会被自身描边吃光', () => {
    const bad: string[] = [];
    for (const file of files) {
      for (const problem of findEatenShapes(readIcon(file))) {
        bad.push(`${file}: ${problem.detail}`);
      }
    }
    expect(bad).toEqual([]);
  });

  it('检测器本身抓得住问题，不会空转', () => {
    const wrap = (body: string): string =>
      `<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="#2A2A2A" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round">\n${body}\n</svg>`;

    expect(findEatenShapes(wrap('<circle cx="24" cy="24" r="1.75" fill="#FFFFFF"/>'))).toHaveLength(1);
    expect(
      findEatenShapes(wrap('<circle cx="24" cy="24" r="1.75" fill="#FFFFFF" stroke="none"/>')),
    ).toHaveLength(0);
    expect(findEatenShapes(wrap('<rect x="10" y="20" width="10" height="3" fill="#588157"/>'))).toHaveLength(1);
    expect(findEatenShapes(wrap('<circle cx="24" cy="24" r="1" fill="#2A2A2A"/>'))).toHaveLength(0);
  });
});

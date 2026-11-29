import { expect } from 'vite-plus/test';

/**
 * 四框架图标渲染的共享契约。
 *
 * 每个框架包的 `test/render.test.ts` 都用这里的同一组用例与同一个断言函数，
 * 因此「跨框架一致」不是靠人去比对四份输出，而是四份实现都对同一张表负责。
 *
 * 断言的是 SVG 的语义属性（解析成 map 后比较），不是字符串：
 * 四个框架的序列化顺序、class/className、布尔写法本来就不同，
 * 但这些差异不构成视觉或可访问性差异。
 */

export type SvgExpectation = {
  /** 必须存在的根属性。 */
  root?: Record<string, string>;
  /** 必须不存在的根属性（例如有 title 时不应再有 aria-hidden）。 */
  absentRoot?: string[];
  /** `<title>` 文本；`null` 表示不渲染 `<title>`。省略则不检查。 */
  title?: string | null;
  /** 内层 `stroke-width`，按文档顺序；省略则不检查。 */
  innerStrokeWidths?: string[];
};

export type RenderCase = {
  name: string;
  props?: Record<string, unknown>;
  expect: SvgExpectation;
};

/**
 * 用例固定使用 abacus：它的数据里有一层 1.8 与一层 2.6 的内部描边，
 * 正好用来验证 `strokeWidth` 的等比缩放（3.5 → 7 时变 3.6 / 5.2）。
 */
export const RENDER_CASES: RenderCase[] = [
  {
    name: '默认 props',
    expect: {
      root: {
        xmlns: 'http://www.w3.org/2000/svg',
        viewBox: '0 0 48 48',
        width: '24',
        height: '24',
        fill: 'none',
        stroke: '#2A2A2A',
        'stroke-width': '3.5',
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
        'aria-hidden': 'true',
      },
      absentRoot: ['role'],
      title: null,
      innerStrokeWidths: ['1.8', '2.6'],
    },
  },
  {
    name: 'size / color / strokeWidth',
    props: { size: 48, color: '#E76F51', strokeWidth: 7 },
    expect: {
      root: {
        width: '48',
        height: '48',
        stroke: '#E76F51',
        'stroke-width': '7',
      },
      innerStrokeWidths: ['3.6', '5.2'],
    },
  },
  {
    name: 'title 渲染 <title> 并切换为 role=img',
    props: { title: '算盘' },
    expect: {
      root: { role: 'img' },
      absentRoot: ['aria-hidden'],
      title: '算盘',
    },
  },
  {
    name: 'aria-label 也算已标注',
    props: { 'aria-label': '算盘' },
    expect: {
      absentRoot: ['aria-hidden', 'role'],
      title: null,
    },
  },
  {
    name: 'size=null 回落 24',
    props: { size: null },
    expect: { root: { width: '24', height: '24' } },
  },
  {
    name: '负数 size 回落 24',
    props: { size: -10 },
    expect: { root: { width: '24', height: '24' } },
  },
  {
    name: 'size=0 保留（用于隐藏图标）',
    props: { size: 0 },
    expect: { root: { width: '0', height: '0' } },
  },
  {
    name: '字符串 size 原样输出',
    props: { size: '2em' },
    expect: { root: { width: '2em', height: '2em' } },
  },
  {
    name: 'width / height 优先于 size',
    props: { width: 64, height: 40 },
    expect: { root: { width: '64', height: '40' } },
  },
  {
    name: 'fill 覆盖默认 none',
    props: { fill: '#FFFFFF' },
    expect: { root: { fill: '#FFFFFF' } },
  },
];

export type ParsedSvg = {
  attrs: Record<string, string>;
  title: string | undefined;
  innerStrokeWidths: string[];
};

export function parseSvg(html: string): ParsedSvg {
  const svg = html.match(/<svg\b([^>]*)>([\s\S]*)<\/svg>/);
  if (!svg) throw new Error(`没有找到 <svg> 根节点：${html.slice(0, 200)}`);

  const attrs: Record<string, string> = {};
  for (const match of svg[1]!.matchAll(/([A-Za-z_:][-A-Za-z0-9_:.]*)="([^"]*)"/g)) {
    attrs[match[1]!] = match[2]!;
  }

  const body = svg[2]!;
  const titleMatch = body.match(/<title[^>]*>([\s\S]*?)<\/title>/);
  const innerStrokeWidths = [...body.matchAll(/stroke-width="([^"]*)"/g)].map(
    (match) => match[1]!,
  );

  return {
    attrs,
    title: titleMatch?.[1],
    innerStrokeWidths,
  };
}

export function expectSvgContract(html: string, testCase: RenderCase): void {
  const svg = parseSvg(html);
  const expectation = testCase.expect;

  for (const [key, value] of Object.entries(expectation.root ?? {})) {
    expect(svg.attrs[key], `${testCase.name}: 根属性 ${key}`).toBe(value);
  }

  for (const key of expectation.absentRoot ?? []) {
    expect(svg.attrs[key], `${testCase.name}: 不应出现根属性 ${key}`).toBeUndefined();
  }

  if (expectation.title === null) {
    expect(svg.title, `${testCase.name}: 不应渲染 <title>`).toBeUndefined();
  } else if (expectation.title !== undefined) {
    expect(svg.title, `${testCase.name}: <title> 文本`).toBe(expectation.title);
  }

  if (expectation.innerStrokeWidths !== undefined) {
    expect(svg.innerStrokeWidths, `${testCase.name}: 内层描边宽度`).toEqual(
      expectation.innerStrokeWidths,
    );
  }
}

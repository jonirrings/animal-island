import { describe, expect, it } from 'vite-plus/test';

import {
  CODE_COLORS,
  codeSegments,
  detectLanguage,
  tokenizeCode,
  type CodeSegment,
} from '../src/highlight.js';

const rebuild = (segments: CodeSegment[]) => segments.map((segment) => segment.text).join('');

describe('detectLanguage', () => {
  it('行首是已知命令时判为 shell', () => {
    expect(detectLanguage('pnpm install')).toBe('shell');
    expect(detectLanguage('git commit -m "x"')).toBe('shell');
    expect(detectLanguage('\n  npm run dev')).toBe('shell');
  });

  it('其余内容判为 jsx', () => {
    expect(detectLanguage('<Button>Hi</Button>')).toBe('jsx');
    expect(detectLanguage('const a = 1;')).toBe('jsx');
    // 命令名出现在行中不算 shell —— 只认行首。
    expect(detectLanguage('run pnpm install')).toBe('jsx');
  });
});

describe('tokenizeCode', () => {
  it('JSX 标签名被着色为 jsx', () => {
    const tokens = tokenizeCode('<Button>');
    expect(tokens.some((token) => token.color === CODE_COLORS.jsx)).toBe(true);
  });

  it('字符串字面量被着色为 string', () => {
    const tokens = tokenizeCode('const a = "x";');
    expect(tokens.some((token) => token.color === CODE_COLORS.string)).toBe(true);
  });

  it('关键词被着色为 keyword', () => {
    const tokens = tokenizeCode('const a = null;');
    const keyword = tokens.filter((token) => token.color === CODE_COLORS.keyword);
    expect(keyword.length).toBeGreaterThan(0);
  });

  it('token 不重叠且按起点升序', () => {
    const tokens = tokenizeCode('const a = <Card color="x">hi</Card>;');
    for (let index = 1; index < tokens.length; index += 1) {
      expect(tokens[index].start).toBeGreaterThanOrEqual(tokens[index - 1].end);
    }
  });

  it('shell 分支的注释带斜体，jsx 分支不带', () => {
    expect(tokenizeCode('pnpm install // x').some((token) => token.italic)).toBe(true);
    expect(tokenizeCode('const a = 1; // x').some((token) => token.italic)).toBe(false);
  });

  it('显式指定 language 时忽略自动判定', () => {
    const tokens = tokenizeCode('pnpm install', 'jsx');
    expect(tokens.every((token) => token.color !== CODE_COLORS.jsx || token.start !== 0)).toBe(true);
  });
});

describe('codeSegments', () => {
  it('片段拼回去与原文完全一致', () => {
    const code = 'const a = 1;\n<Card color="app-teal">hi</Card>';
    expect(rebuild(codeSegments(code).segments)).toBe(code);
  });

  it('空串得到空片段列表', () => {
    expect(codeSegments('').segments).toEqual([]);
  });

  it('返回检测到的语言', () => {
    expect(codeSegments('pnpm build').language).toBe('shell');
    expect(codeSegments('const a = 1;').language).toBe('jsx');
  });

  it('未着色的补白段落 tokenized 为 false', () => {
    const { segments } = codeSegments('const a = 1;');
    expect(segments.some((segment) => !segment.tokenized)).toBe(true);
    expect(
      segments.filter((segment) => !segment.tokenized).every(
        (segment) => segment.color === CODE_COLORS.default,
      ),
    ).toBe(true);
  });

  it('多个换行与空行不丢失', () => {
    const code = 'a\n\n\nb';
    expect(rebuild(codeSegments(code).segments)).toBe(code);
  });
});

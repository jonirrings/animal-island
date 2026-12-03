#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""子集化组件文档站用的 Noto Sans SC 中文字体。

背景：参考站（animal-island-ui 的 demo）用 Google Fonts 的 `text=` 参数按需裁
中文子集，我们不走外部 CDN，改成在仓库里裁好再发布。上游给的是三个 1.1 MB 的
全量 woff2（400/500/700），直接放进仓库太重，因此按本站实际文案裁剪。

与 `subset-fonts.py`（Yozai 手写体）的分工：
  - Yozai 是品牌手写体，只用于标题与页脚；
  - Noto Sans SC 是正文字体，覆盖整个站点（含 936 个图标中文名）。

用法：
    # 需要 fonttools 与 brotli（仓库自带 scripts/.venv 里已有）
    apps/website/scripts/.venv/bin/python apps/website/scripts/subset-docs-fonts.py

    # 指定源字体目录（默认找同级 checkout 的 animal-island-ui）
    ... --fonts-src ~/fonts

    # CI：只检查字符清单是否最新，不重新生成
    ... --check

源字体来自 animal-island-ui 的 `src/assets/fonts/`，SIL OFL 1.1。
"""

import argparse
import glob
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
SITE_ROOT = os.path.dirname(HERE)
REPO_ROOT = os.path.dirname(os.path.dirname(SITE_ROOT))
OUT_DIR = os.path.join(SITE_ROOT, 'public', 'docs', 'fonts')
CHARS_FILE = os.path.join(HERE, 'docs-font-subset-chars.txt')

# 权重 → 源文件名（上游命名固定）。
WEIGHTS = {
    '400': 'noto-sans-sc-chinese-simplified-400-normal.woff2',
    '500': 'noto-sans-sc-chinese-simplified-500-normal.woff2',
    '700': 'noto-sans-sc-chinese-simplified-700-normal.woff2',
}

DEFAULT_FONTS_SRC = os.path.join(
    os.path.dirname(REPO_ROOT), 'animal-island-ui', 'src', 'assets', 'fonts'
)

# 会渲染文本的位置。`.json` 里是组件契约与图标中文名 —— 文档站会把
# props 说明、裁决记录、图标名都显示出来。
SCAN_PATTERNS = [
    'src/**/*.astro',
    'src/**/*.js',
    'src/**/*.jsx',
    'src/**/*.ts',
    'src/**/*.tsx',
    'src/**/*.svelte',
    'src/**/*.vue',
    'src/data/*.json',
]

ASCII = ''.join(chr(i) for i in range(0x20, 0x7F))


def is_cjk(ch):
    """汉字（含扩展 A 与兼容区）才算「影响阅读」；标点与符号可以回退。"""
    code = ord(ch)
    return 0x3400 <= code <= 0x4DBF or 0x4E00 <= code <= 0x9FFF or 0xF900 <= code <= 0xFAFF
PUNCT = '，。、；：？！「」『』（）【】《》〈〉——…·—–‘’“”～'
SYMBOLS = '×→←↑↓↔℃©®™°÷±≤≥≠≈•●○◆◇■□★☆'


def collect_chars(verbose=False):
    files = []
    for pattern in SCAN_PATTERNS:
        files.extend(glob.glob(os.path.join(SITE_ROOT, pattern), recursive=True))
    files = sorted(set(files))

    chars = set()
    for path in files:
        with open(path, encoding='utf-8') as handle:
            chars.update(handle.read())
        if verbose:
            print('  扫描 %s' % os.path.relpath(path, SITE_ROOT))

    chars.update(ASCII)
    chars.update(PUNCT)
    chars.update(SYMBOLS)
    # 去掉控制字符与代理区，fonttools 不接受。
    return {ch for ch in chars if ch.isprintable() or ch == ' '}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--fonts-src', default=DEFAULT_FONTS_SRC)
    parser.add_argument('--check', action='store_true', help='只比对字符清单')
    parser.add_argument('--manifest-only', action='store_true', help='只写字符清单')
    parser.add_argument('--verbose', action='store_true')
    args = parser.parse_args()

    chars = collect_chars(args.verbose)
    text = ''.join(sorted(chars))
    print('站点字符数：%d' % len(chars))

    if args.check:
        if not os.path.exists(CHARS_FILE):
            print('缺少字符清单：%s' % CHARS_FILE)
            return 1
        with open(CHARS_FILE, encoding='utf-8') as handle:
            saved = handle.read()
        if saved != text:
            print('字符清单已过期：文案有增删，重新运行 subset-docs-fonts.py')
            return 1
        # 还要确认产物存在（清单对但字体没生成）。
        missing = [
            'noto-sans-sc-cjk-%s.woff2' % weight
            for weight in WEIGHTS
            if not os.path.exists(os.path.join(OUT_DIR, 'noto-sans-sc-cjk-%s.woff2' % weight))
        ]
        if missing:
            print('缺少子集字体产物：%s' % ', '.join(missing))
            return 1
        print('字符清单与字体产物均已同步')
        return 0

    with open(CHARS_FILE, 'w', encoding='utf-8') as handle:
        handle.write(text)
    print('已写入字符清单：%s' % os.path.relpath(CHARS_FILE, SITE_ROOT))

    if args.manifest_only:
        return 0

    try:
        from fontTools import subset as ft_subset
        from fontTools.ttLib import TTFont
    except ImportError:
        print('缺少 fonttools。安装：pip install fonttools brotli')
        return 1

    os.makedirs(OUT_DIR, exist_ok=True)
    unicodes = sorted(ord(ch) for ch in chars)

    for weight, filename in WEIGHTS.items():
        source = os.path.join(args.fonts_src, filename)
        if not os.path.exists(source):
            print('找不到源字体：%s' % source)
            print('用 --fonts-src 指定包含 %s 的目录。' % filename)
            return 1

        target = os.path.join(OUT_DIR, 'noto-sans-sc-cjk-%s.woff2' % weight)
        options = ft_subset.Options()
        options.flavor = 'woff2'
        options.layout_features = ['*']
        options.name_IDs = ['*']
        options.notdef_outline = True
        options.recalc_bounds = True

        font = ft_subset.load_font(source, options)
        subsetter = ft_subset.Subsetter(options=options)
        subsetter.populate(unicodes=unicodes)
        subsetter.subset(font)
        ft_subset.save_font(font, target, options)
        font.close()

        # 回读自检：子集最容易出的错是「以为覆盖了其实没有」。
        # 汉字缺失会影响阅读，符号（← ✓ ☰ 等）回退系统字体可以接受，
        # 因此只对汉字设阈值，符号只提示。
        check = TTFont(target)
        covered = set(check.getBestCmap().keys())
        check.close()
        lacking = [ch for ch in chars if ord(ch) not in covered]
        missing_cjk = [ch for ch in lacking if is_cjk(ch)]
        missing_other = [ch for ch in lacking if not is_cjk(ch)]

        if missing_other:
            print('  · %s 有 %d 个符号不在字体内，回退系统字体：%s'
                  % (weight, len(missing_other), ''.join(missing_other[:20])))

        if missing_cjk:
            total_cjk = sum(1 for ch in chars if is_cjk(ch))
            sample = ''.join(missing_cjk[:20])
            print('  · %s 缺 %d / %d 个汉字，回退系统字体：%s'
                  % (weight, len(missing_cjk), total_cjk, sample))
            if len(missing_cjk) > max(20, total_cjk * 0.03):
                print('  ✗ 汉字缺字过多，检查源字体是否正确')
                return 1

        size = os.path.getsize(target) / 1024
        print('  ✓ noto-sans-sc-cjk-%s.woff2  %.0f KB，覆盖 %d 字符' % (weight, size, len(chars)))

    return 0


if __name__ == '__main__':
    sys.exit(main())

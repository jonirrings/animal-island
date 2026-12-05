#!/usr/bin/env node
/**
 * 样式包构建。
 *
 * 一份 Less 源，产出：
 *   dist/animal.css            tokens + 全部组件（不含 reset / 字体 / 插画）
 *   dist/animal.min.css        压缩版
 *   dist/animal-full.css       reset + tokens + 全部组件
 *   dist/reset.css             独立 reset
 *   dist/tokens.css            独立 tokens
 *   dist/fonts.css             可选：@font-face（拉丁子集）+ dist/fonts/*.woff2
 *   dist/components/*.css      按组件分片
 *   less/                      Less 源（供使用方按变量裁剪）
 *
 * 分片与全量都来自同一批 .less 文件，不存在两份源漂移的问题（§5.1）。
 */

import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import less from 'less';
import { transform } from 'lightningcss';

const packageRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const srcDir = join(packageRoot, 'src');
const distDir = join(packageRoot, 'dist');
const lessOutDir = join(packageRoot, 'less');

// 层顺序只在产物顶部声明一次。组件分片也带这一行，单独引入时层序仍然确定。
const LAYER_ORDER =
  '@layer animal.reset, animal.tokens, animal.base, animal.components, animal.overrides;\n\n';

const COMPONENTS = [
  'avatar',
  'back-top',
  'background',
  'badge',
  'button',
  'card',
  'code-block',
  'checkbox',
  'radio',
  'switch',
  'rate',
  'loading',
  'countdown',
  'count-up',
  'collapse',
  'cursor',
  'divider',
  'footer',
  'input',
  'modal',
  'no-data',
  'progress',
  'scrollbar',
  'skeleton',
  'tabs',
  'tag',
  'title',
  'time',
  'pagination',
  'carousel',
  'table',
  'image',
  'tooltip',
  'drawer',
  'select',
  'time-picker',
  'notification',
  'date-picker',
  'calendar',
  'upload',
  'form',
  'chart',
];

const entries = [
  ['tokens.css', 'tokens.less'],
  ['reset.css', 'reset.less'],
  ['animal.css', 'animal.less'],
  ['animal-full.css', 'animal-full.less'],
  ['fonts.css', 'fonts.less'],
  ...COMPONENTS.map((name) => [`components/${name}.css`, `components/${name}.less`]),
];

async function compile(relativePath) {
  const source = await readFile(join(srcDir, relativePath), 'utf8');
  const result = await less.render(source, {
    paths: [srcDir],
    filename: join(srcDir, relativePath),
  });

  // fonts.css 只有 @font-face，不进任何 layer：层里的 @font-face 在少数浏览器
  // 上会被忽略，而且它本来就不参与层叠竞争。
  const prefix = relativePath === 'fonts.less' ? '' : LAYER_ORDER;
  return `${prefix}${result.css.trimEnd()}\n`;
}

function minify(css) {
  const { code } = transform({
    filename: 'animal.css',
    code: Buffer.from(css),
    minify: true,
  });
  return code.toString();
}

await rm(distDir, { recursive: true, force: true });
await rm(lessOutDir, { recursive: true, force: true });

const sizes = [];

for (const [output, input] of entries) {
  const css = await compile(input);
  const target = join(distDir, output);
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, css, 'utf8');
  sizes.push([output, Buffer.byteLength(css)]);
}

const animalCss = await readFile(join(distDir, 'animal.css'), 'utf8');
const minified = minify(animalCss);
await writeFile(join(distDir, 'animal.min.css'), `${minified}\n`, 'utf8');
sizes.push(['animal.min.css', Buffer.byteLength(minified)]);

// 字体文件随 fonts.css 发布：dist/fonts/*.woff2 与 dist/fonts.css 的相对引用对应。
await cp(join(packageRoot, 'fonts'), join(distDir, 'fonts'), { recursive: true });

// Less 源随包发布，使用方可以只 import 需要的那几片。
await cp(srcDir, lessOutDir, { recursive: true });

console.log('[styles] 产物：');
for (const [name, bytes] of sizes) {
  console.log(`  ${name.padEnd(24)} ${(bytes / 1024).toFixed(1)} kB`);
}

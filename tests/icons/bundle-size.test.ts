import { mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { rolldown } from 'rolldown';
import { describe, expect, it } from 'vite-plus/test';

/**
 * 图标包的 tree-shaking 回归测试。
 *
 * 四个包的 barrel 导出 936 个图标，每个图标模块都在顶层调用 `createIcon`。
 * 如果打包器不能证明这些调用无副作用，只导入一个图标也会把 936 个全带进产物。
 * 这里用真实的 rolldown 打包来钉住预算，而不是检查文件大小或配置文本。
 *
 * 生成物不入库，跑这个测试前必须先 `pnpm build:icons`。
 */

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const EXTERNAL = [
  'react',
  'react-dom',
  'vue',
  'solid-js',
  '@solidjs/web',
  '@animal-island/icon-core',
];

const ONE_ICON_BUDGET = 4 * 1024;
const TWELVE_ICON_BUDGET = 12 * 1024;

type Bundled = { bytes: number; code: string };

async function bundle(framework: string, icons: string[]): Promise<Bundled> {
  const dir = mkdtempSync(join(tmpdir(), 'animal-island-bundle-'));
  const entry = join(dir, 'entry.mjs');
  const out = join(dir, 'out.js');
  const barrel = join(ROOT, 'packages/icons', framework, 'dist/index.js');

  writeFileSync(
    entry,
    `import { ${icons.join(', ')} } from ${JSON.stringify(barrel)};\n` +
      `console.log([${icons.join(', ')}]);\n`,
  );

  const build = await rolldown({ input: entry, external: EXTERNAL, logLevel: 'silent' });
  await build.write({ file: out, format: 'esm', minify: true });
  await build.close();

  const code = readFileSync(out, 'utf8');
  return { bytes: Buffer.byteLength(code), code };
}

function firstIcons(count: number): string[] {
  return readdirSync(join(ROOT, 'packages/icons/react/dist/icons'))
    .filter((file) => file.endsWith('.js') && !file.includes('.map'))
    .slice(0, count)
    .map((file) => file.replace(/\.js$/, ''));
}

function iconNamePattern(componentName: string): RegExp {
  const name = componentName.replace(/Icon$/, '').toLowerCase();
  // minify 后字符串可能用单引号、双引号或反引号，三种都要认。
  return new RegExp(`["'\`]${name}["'\`]`);
}

describe('图标包的 tree-shaking', () => {
  const [first, second] = firstIcons(2);

  for (const framework of ['react', 'vue', 'solid'] as const) {
    it(`${framework}: 只导入一个图标时体积在预算内，且不带上其他图标`, async () => {
      const { bytes, code } = await bundle(framework, [first!]);
      expect(bytes).toBeLessThan(ONE_ICON_BUDGET);
      expect(code).toMatch(iconNamePattern(first!));
      expect(code).not.toMatch(iconNamePattern(second!));
    });

    it(`${framework}: 体积随导入数量线性增长，不随 936 枚总量增长`, async () => {
      const one = await bundle(framework, [first!]);
      const many = await bundle(framework, firstIcons(12));
      expect(many.bytes).toBeLessThan(TWELVE_ICON_BUDGET);
      expect(many.bytes).toBeLessThan(one.bytes * 8);
    });
  }
});

describe('Svelte 图标包的产物结构', () => {
  // Svelte 包是源码分发（.svelte），消费方用 Svelte 编译器 + 打包器 tree-shake，
  // 这里验证结构前提：每枚图标一个文件、barrel 只 re-export、单文件体积有上限。
  const iconsDir = join(ROOT, 'packages/icons/svelte/dist/icons');
  const files = readdirSync(iconsDir).filter((file) => file.endsWith('.svelte'));

  it('每枚图标一个 .svelte 文件', () => {
    expect(files).toHaveLength(936);
  });

  it('单文件体积在预算内', () => {
    const oversized = files
      .map((file) => ({ file, bytes: readFileSync(join(iconsDir, file)).byteLength }))
      .filter(({ bytes }) => bytes > 8 * 1024);
    expect(oversized).toEqual([]);
  });

  it('barrel 只 re-export，不内联图标数据', () => {
    const barrel = readFileSync(join(iconsDir, 'index.js'), 'utf8');
    expect(barrel).toMatch(/export \{ default as AbacusIcon \} from '\.\/AbacusIcon\.svelte'/);
    expect(barrel).not.toMatch(/viewBox/);
  });
});

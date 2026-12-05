import path from 'node:path';

const HEADER = '// 此文件由 tools/build-icons 生成，请勿手工编辑。';
const SVELTE_HEADER = '<!-- 此文件由 tools/build-icons 生成，请勿手工编辑。 -->';

/**
 * @param {string} name kebab-case 图标名，如 `alert-circle`
 * @returns {string} PascalCase 组件名，如 `AlertCircle`
 */
export const toPascalCase = (name) =>
  name
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');

/** Exported component name: `alert-circle` -> `AlertCircleIcon`. */
export const toComponentName = (name) => `${toPascalCase(name)}Icon`;

const serializeIconData = ({ name, viewBox, root, node }) =>
  JSON.stringify({ name, viewBox, root, node }, null, 2);

const sharedBody = (icon) => `${serializeIconData(icon)};

const ${icon.componentName} = createIcon(__iconData);

export default ${icon.componentName};
`;

/**
 * React / Vue / Solid 共用的图标模块（纯 TS，无 JSX）。
 * @param {object} icon
 */
export const emitScriptIcon = (icon) => `${HEADER}
import { createIcon } from '../createIcon';
import type { IconData } from '../types';

export const __iconData: IconData = ${sharedBody(icon)}`;

/**
 * Svelte 5 图标组件——生成静态 SVG 标记，不经过运行时动态标签。
 *
 * 为什么必须静态：Svelte 5 的 `<svelte:element this={tag}>` 对动态标签调用
 * `document.createElement()`，在 `<svg>` 内部会造出 XHTML 命名空间的
 * `path`/`circle`。这类元素没有 `getBBox`，浏览器也不绘制——整颗图标空白，
 * 而 DOM、`fill`、尺寸看起来全对，极难发现。`{@html}` 也不行：Svelte 用
 * `<template>` 解析字符串，同样是 HTML 命名空间。只有编译期写死的标签才是
 * SVG 命名空间，SSR 与客户端因此也一致。
 *
 * 内部 `stroke-width` 需要按 props 里的描边宽度等比缩放，所以那一项留成
 * 表达式；其余属性都是常量。
 *
 * @param {object} icon
 */
export const emitSvelteIcon = (icon) => `${SVELTE_HEADER}
<script module lang="ts">
  import type { IconData } from '../types';

  export const __iconData: IconData = ${serializeIconData(icon)};
</script>

<script lang="ts">
  import { resolveIconSvg } from '../iconProps';
  import type { IconProps } from '../types';

  let props: IconProps = $props();
  const resolved = $derived(resolveIconSvg(props, __iconData, props.children != null));
</script>

<svg {...resolved.svg}>
  {#if resolved.title != null}<title>{resolved.title}</title>{/if}
${emitSvelteNodes(icon.node)}
  {@render props.children?.()}
</svg>
`;

/**
 * 把节点树写成 Svelte 模板里的静态标签。
 * @param {any[]} nodes
 * @param {string} indent
 */
const emitSvelteNodes = (nodes, indent = '  ') =>
  nodes
    .map(([tag, attributes, children]) => {
      const attrs = Object.entries(attributes ?? {})
        .map(([key, value]) =>
          key === 'stroke-width' || key === 'strokeWidth'
            ? `${key}={resolved.scaleStroke('${value}')}`
            : `${key}="${value}"`,
        )
        .join(' ');
      const open = attrs ? `<${tag} ${attrs}>` : `<${tag}>`;
      if (children && children.length > 0) {
        return `${indent}${open}\n${emitSvelteNodes(children, indent + '  ')}\n${indent}</${tag}>`;
      }
      return `${indent}${open}</${tag}>`;
    })
    .join('\n');

export const emitBarrel = (icons, { svelte = false, prefix = './icons/' } = {}) => `${HEADER}
${icons
  .map(
    (icon) =>
      `export { default as ${icon.componentName} } from '${prefix}${icon.componentName}${
        svelte ? '.svelte' : ''
      }';`,
  )
  .join('\n')}

export { iconNames, type IconId } from './iconNames';
`;

/** The sorted list of icon ids, so an app can resolve one by name without importing all. */
export const emitIconNames = (icons) => `${HEADER}
export const iconNames = [
${[...icons]
  .sort((a, b) => a.name.localeCompare(b.name))
  .map((icon) => `  '${icon.name}',`)
  .join('\n')}
] as const;

export type IconId = (typeof iconNames)[number];
`;

export const extensionFor = (framework) => (framework === 'svelte' ? '.svelte' : '.ts');

/**
 * 单测用：把 iconData 还原成 SVG 树，方便和源文件逐节点对比。
 * @param {{ viewBox: string, root: Record<string, string>, node: any[] }} icon
 */
export const iconDataToTree = (icon) => ({
  name: 'svg',
  attributes: { viewBox: icon.viewBox, ...icon.root },
  children: icon.node.map(nodeToTree),
});

const nodeToTree = ([name, attributes, children]) => ({
  name,
  attributes,
  children: (children ?? []).map(nodeToTree),
});

/** 写文件用的相对路径，集中在这里方便改目录结构。 */
export const outputPaths = (outRoot, framework) => {
  const packageDir = path.join(outRoot, framework);
  const sourceDir = path.join(packageDir, 'src');
  const iconDir = path.join(sourceDir, 'icons');
  return {
    packageDir,
    sourceDir,
    iconDir,
    barrel: path.join(iconDir, 'index.ts'),
    iconNames: path.join(iconDir, 'iconNames.ts'),
  };
};

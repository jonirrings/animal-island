/**
 * 「使用示例」的四个框架版本。
 *
 * 每个框架一个文件，各自是一张 `slug → 完整代码` 的表。参考站点的示例是
 * React 单框架，这里按同一套结构给出四份等价实现：import 换包名，语法换
 * 成该框架的写法。
 *
 * 页面按当前框架取 `usage[framework]`，因此四份必须覆盖同一批 slug。
 * `checkUsageParity` 在生成数据时做这个校验 —— 少一个框架、多一个组件都会报错，
 * 不会静默渲染成空白代码块。
 */

import { react } from './react.mjs';
import { solid } from './solid.mjs';
import { svelte } from './svelte.mjs';
import { vue } from './vue.mjs';

export const USAGE = { react, vue, solid, svelte };

/**
 * 校验四个框架的 slug 集合完全一致。
 *
 * @returns {string[]} 问题描述；为空表示通过。
 */
export function checkUsageParity() {
  const problems = [];
  const frameworks = Object.keys(USAGE);
  const reference = Object.keys(USAGE.react).sort();

  for (const framework of frameworks) {
    const keys = Object.keys(USAGE[framework]).sort();
    const missing = reference.filter((slug) => !keys.includes(slug));
    const extra = keys.filter((slug) => !reference.includes(slug));
    if (missing.length > 0) problems.push(`${framework} 缺少：${missing.join(', ')}`);
    if (extra.length > 0) problems.push(`${framework} 多出：${extra.join(', ')}`);

    for (const slug of keys) {
      if (USAGE[framework][slug].trim() === '') {
        problems.push(`${framework} 的 ${slug} 是空代码`);
      }
    }
  }

  return problems;
}

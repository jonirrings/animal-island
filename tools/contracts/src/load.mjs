import { readdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { pathToFileURL } from 'node:url';

import { validateContract } from './define.mjs';

/**
 * 加载契约目录下的全部 `.ts` 文件。
 *
 * 依赖 Node 26 原生的类型剥离（type stripping），契约文件因此可以带类型标注
 * 而不需要先编译；这也让契约能直接被编辑器识别，不必维护一份 .d.ts 副本。
 */
export async function loadContracts(directory) {
  const entries = await readdir(directory);
  const files = entries.filter((file) => extname(file) === '.ts').sort();

  if (files.length === 0) {
    throw new Error(`[contracts] ${directory} 下没有契约文件`);
  }

  const contracts = [];
  const seen = new Map();

  for (const file of files) {
    const url = pathToFileURL(join(directory, file)).href;
    const module = await import(url);

    // 一个文件导出多个契约时也接受。
    for (const [exportName, value] of Object.entries(module)) {
      if (exportName === 'default' || typeof value !== 'object' || value === null) continue;
      if (!('name' in value) || !('level' in value)) continue;

      const contract = validateContract(value);
      if (seen.has(contract.name)) {
        throw new Error(
          `[contracts] 组件 ${contract.name} 重复声明：${seen.get(contract.name)} 与 ${file}`,
        );
      }
      seen.set(contract.name, file);
      contracts.push(contract);
    }
  }

  return contracts.sort((a, b) => a.name.localeCompare(b.name));
}

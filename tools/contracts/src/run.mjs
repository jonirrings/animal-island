import { join } from 'node:path';

import { loadContracts } from './load.mjs';
import { renderDocs, renderTypes, renderWhitelist, renderZhCN } from './generate.mjs';

/**
 * 读取契约并渲染全部生成物，返回 `路径 → 内容`。
 * 写盘与比对留给调用方，生成逻辑保持纯函数，便于单测。
 */
export async function generateAll({ repoRoot, contractsDir }) {
  const contracts = await loadContracts(contractsDir);

  const outputs = new Map();
  outputs.set(join(repoRoot, 'packages/messages/src/types.ts'), renderTypes(contracts));
  outputs.set(join(repoRoot, 'packages/messages/src/zh-CN.ts'), renderZhCN(contracts));
  outputs.set(
    join(repoRoot, 'tools/contracts/generated/contracts.json'),
    renderWhitelist(contracts),
  );
  outputs.set(join(repoRoot, 'docs/CONTRACTS.md'), renderDocs(contracts));

  return outputs;
}

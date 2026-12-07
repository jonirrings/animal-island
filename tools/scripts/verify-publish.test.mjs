/**
 * `verify-publish.mjs` 的分支测试。
 *
 * 这个脚本的价值全在「能抓到失败的发布」。它自己出错就会给人假的安全感 ——
 * 报告全绿、实际没发上去。所以每个判定分支都用合成数据过一遍，不靠真实
 * registry（那既慢又不可控）。
 *
 * 运行：pnpm test:scripts
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { inspect } from './verify-publish.mjs';

const pkg = (over = {}) => ({
  name: '@animal-island/core',
  version: '1.0.0-alpha.0',
  dir: 'packages/core',
  internal: [],
  ...over,
});

const ok = (versions, tags) => ({ state: 'ok', versions, tags });

describe('inspect', () => {
  it('正常发布：版本在、tag 指向它、无警告', () => {
    const result = inspect(
      pkg(),
      ok(['1.0.0-alpha.0'], { alpha: '1.0.0-alpha.0', latest: '1.0.0' }),
      '1.0.0-alpha.0',
    );
    assert.deepEqual(result.problems, []);
  });

  it('registry 上完全没有这个包', () => {
    const result = inspect(pkg(), { state: 'missing' }, '1.0.0-alpha.0');
    assert.equal(result.problems.length, 1);
    assert.match(result.problems[0], /不存在/);
  });

  it('查询本身失败（不是 404）要区分开', () => {
    const result = inspect(pkg(), { state: 'error', status: 502 }, '1.0.0-alpha.0');
    assert.match(result.problems[0], /HTTP 502/);
  });

  it('只有 0.0.0-stage 占位包 —— 那次事故的形态', () => {
    const result = inspect(
      pkg(),
      ok(['0.0.0-stage'], { latest: '0.0.0-stage' }),
      '1.0.0-alpha.0',
    );
    // 版本缺失 + latest 指向占位，两条都要出。
    assert.ok(result.problems.some((m) => m.includes('占位包') && m.includes('未发布')));
    assert.ok(result.problems.some((m) => m.includes('latest 指向占位包')));
  });

  it('发过别的版本，但缺目标版本', () => {
    const result = inspect(
      pkg(),
      ok(['1.0.0-alpha.0', '1.0.0-beta.0'], { alpha: '1.0.0-beta.0', latest: '1.0.0' }),
      '1.0.0-rc.0',
    );
    assert.ok(result.problems.some((m) => m.includes('缺 1.0.0-rc.0')));
    // tag 也指错了
    assert.ok(result.problems.some((m) => m.includes('dist-tag alpha 指向 1.0.0-beta.0')));
  });

  it('版本发了但 tag 没跟上', () => {
    const result = inspect(
      pkg(),
      ok(['1.0.0-alpha.0'], { alpha: '1.0.0-old', latest: '1.0.0' }),
      '1.0.0-alpha.0',
    );
    assert.equal(result.problems.length, 1);
    assert.match(result.problems[0], /dist-tag alpha 指向 1.0.0-old/);
  });

  it('tag 未设置时措辞明确', () => {
    const result = inspect(pkg(), ok(['1.0.0-alpha.0'], { latest: '1.0.0' }), '1.0.0-alpha.0');
    assert.match(result.problems[0], /（未设置）/);
  });

  it('首发：latest 落在唯一版本上，只提醒不报错', () => {
    const result = inspect(
      pkg(),
      ok(['1.0.0-alpha.0'], { alpha: '1.0.0-alpha.0', latest: '1.0.0-alpha.0' }),
      '1.0.0-alpha.0',
    );
    assert.deepEqual(result.problems, []);
    assert.equal(result.warnings.length, 1);
    assert.match(result.warnings[0], /首发必然如此/);
  });

  it('已有多个版本但 latest 还指着预发布 —— 疑似漏了 --tag', () => {
    const result = inspect(
      pkg(),
      ok(['1.0.0-alpha.0', '1.0.0-alpha.1'], {
        alpha: '1.0.0-alpha.0',
        latest: '1.0.0-alpha.0',
      }),
      '1.0.0-alpha.0',
    );
    assert.deepEqual(result.problems, []);
    assert.match(result.warnings[0], /漏了 --tag/);
  });

  it('latest 指向正式版时没有任何提醒', () => {
    const result = inspect(
      pkg(),
      ok(['1.0.0', '1.0.0-alpha.0'], { alpha: '1.0.0-alpha.0', latest: '1.0.0' }),
      '1.0.0-alpha.0',
    );
    assert.deepEqual(result.warnings, []);
  });
});

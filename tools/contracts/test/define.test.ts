import { describe, expect, it } from 'vite-plus/test';

import { defineContract, validateContract } from '../src/define.mjs';

/** 构造一份合法契约，各用例只覆盖要断言的那一处。 */
function validSpec(overrides = {}) {
  return {
    name: 'badge',
    level: 'L0',
    parts: { root: 'animal-badge', text: 'animal-badge__text' },
    props: { children: 'node' },
    keyboard: [],
    structure: { root: ['text'] },
    ...overrides,
  };
}

describe('validateContract', () => {
  it('接受最小可用契约', () => {
    expect(() => validateContract(validSpec())).not.toThrow();
  });

  it('拒绝非 kebab-case 的组件名', () => {
    for (const name of ['Badge', 'badge_icon', '1badge', '']) {
      expect(() => validateContract(validSpec({ name }))).toThrow(/name 必须是 kebab-case/);
    }
  });

  it('拒绝非法的 level', () => {
    expect(() => validateContract(validSpec({ level: 'L3' }))).toThrow(/level 必须是 L0/);
  });

  it('要求 parts 非空且含 root', () => {
    expect(() => validateContract(validSpec({ parts: {} }))).toThrow(/parts 必须是非空对象/);
    expect(() => validateContract(validSpec({ parts: { text: 'animal-badge__text' } }))).toThrow(
      /parts 缺少 root/,
    );
  });

  it('headless 组件允许空的 parts', () => {
    const spec = validSpec({
      name: 'typewriter',
      level: 'L1',
      headless: true,
      parts: {},
      structure: { root: [] },
    });
    expect(validateContract(spec).headless).toBe(true);
  });

  it('headless 组件的 parts 必须为空', () => {
    expect(() =>
      validateContract(
        validSpec({ headless: true, parts: { root: 'animal-badge' } }),
      ),
    ).toThrow(/headless 组件的 parts 必须为空对象/);
  });

  it('headless 必须是布尔值', () => {
    expect(() => validateContract(validSpec({ headless: 'yes' }))).toThrow(
      /headless 必须是布尔值/,
    );
  });

  it('非 headless 组件仍拒绝空的 parts', () => {
    expect(() => validateContract(validSpec({ parts: {} }))).toThrow(/parts 必须是非空对象/);
  });

  it('parts.root 必须等于 animal-<block>', () => {
    expect(() =>
      validateContract(validSpec({ parts: { root: 'animal-badge-x' } })),
    ).toThrow(/parts\.root 必须是 animal-badge/);
  });

  it('block 字段可以覆盖类名前缀', () => {
    const spec = validSpec({
      name: 'button',
      block: 'btn',
      parts: { root: 'animal-btn', label: 'animal-btn__label' },
      structure: { root: ['label'] },
    });
    expect(validateContract(spec).block).toBe('btn');
  });

  it('非 root 的 part 必须带 __<part> 后缀', () => {
    expect(() =>
      validateContract(
        validSpec({ parts: { root: 'animal-badge', text: 'animal-badge--text' } }),
      ),
    ).toThrow(/必须以 animal-badge__ 开头/);
  });

  it('state 表达式必须是 data-* 形式', () => {
    expect(() =>
      validateContract(validSpec({ state: { open: ['is-open'] } })),
    ).toThrow(/state\.open 的表达式/);
    expect(() =>
      validateContract(validSpec({ state: { disabled: ['data-disabled'] } })),
    ).not.toThrow();
    expect(() =>
      validateContract(validSpec({ state: { open: ['data-state=open'] } })),
    ).not.toThrow();
  });

  it('messages 的键与值都不能为空', () => {
    expect(() => validateContract(validSpec({ messages: { 'bad key': 'x' } }))).toThrow(
      /键名不合法/,
    );
    expect(() => validateContract(validSpec({ messages: { empty: '' } }))).toThrow(
      /必须是非空字符串/,
    );
  });

  it('propDocs 的键必须在 props 里存在', () => {
    // 键写错时文档只会少一行说明，没人会发现，所以生成阶段就要挡。
    expect(() => validateContract(validSpec({ propDocs: { ghost: 'x' } }))).toThrow(
      /propDocs\.ghost 在 props 里不存在/,
    );
  });

  it('propDocs 的值不能为空', () => {
    expect(() => validateContract(validSpec({ propDocs: { children: '  ' } }))).toThrow(
      /propDocs\.children 的说明不能为空/,
    );
  });

  it('structure.root 不能引用未声明的 part', () => {
    expect(() =>
      validateContract(validSpec({ structure: { root: ['ghost'] } })),
    ).toThrow(/未声明的 part: ghost/);
  });

  it('decision 的每个记录必须写满三个字段', () => {
    expect(() =>
      validateContract(validSpec({ decision: [{ topic: 'x', verdict: 'y' }] })),
    ).toThrow(/decision\[0\]\.reason/);
  });

  it('defineContract 与 validateContract 行为一致', () => {
    const spec = validSpec();
    expect(defineContract(spec)).toEqual(validateContract(spec));
  });
});

import { describe, expect, it } from 'vite-plus/test';

import { defaultMessages, mergeMessages, zhCN } from '../src/index.js';

describe('zhCN', () => {
  it('在构建期内联默认文案，不依赖任何外部包', () => {
    expect(zhCN.modal.cancel).toBe('取消');
    expect(zhCN.modal.confirm).toBe('确定');
  });

  it('与 defaultMessages 是同一份对象', () => {
    expect(defaultMessages).toBe(zhCN);
  });
});

describe('mergeMessages', () => {
  it('没有覆盖时原样返回基准对象', () => {
    expect(mergeMessages(zhCN)).toBe(zhCN);
    expect(mergeMessages(zhCN, null)).toBe(zhCN);
  });

  it('只覆盖传入的键，其余保留默认值', () => {
    const merged = mergeMessages(zhCN, { modal: { cancel: 'Cancel' } });
    expect(merged.modal.cancel).toBe('Cancel');
    expect(merged.modal.confirm).toBe('确定');
  });

  it('不修改基准对象', () => {
    mergeMessages(zhCN, { modal: { cancel: 'Cancel' } });
    expect(zhCN.modal.cancel).toBe('取消');
  });

  it('返回新对象，避免使用方误改内置表', () => {
    expect(mergeMessages(zhCN, { modal: { cancel: 'Cancel' } })).not.toBe(zhCN);
  });

  it('undefined 视为不覆盖，便于直接透传可选 prop', () => {
    const merged = mergeMessages(zhCN, { modal: { cancel: undefined } });
    expect(merged.modal.cancel).toBe('取消');
  });

  it('空覆盖不改变结果', () => {
    expect(mergeMessages(zhCN, {})).toEqual(zhCN);
  });
});

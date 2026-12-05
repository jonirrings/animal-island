/**
 * Rate 组件的文档示例。
 *
 * 与参考站 animal-island-ui/demo 的 Rate 页逐段对齐：受控、allowClear 的
 * 默认清空与关闭、三档尺寸、count=10 与只读。
 */
import { Rate } from '@animal-island/solid';
import { createSignal } from 'solid-js';

import { label } from './shared';

export default function RateExample() {
  const [score, setScore] = createSignal(3);
  const [clearable, setClearable] = createSignal(4);
  const [countScore, setCountScore] = createSignal(7);

  return (
    <>
      {label('基础用法（受控）— 点击星星评分')}
      <Rate value={score()} onChange={setScore} size="large" aria-label="岛屿满意度" />
      <p class="docs-preview__note">当前评分：{score()} 星</p>
      {label('悬停预览 + 再次点击清空（allowClear 默认开启）')}
      <Rate value={clearable()} onChange={setClearable} size="large" />
      <p class="docs-preview__note">当前评分：{clearable()} 星</p>
      {label('allowClear=false — 再次点击同一颗星不清空')}
      <Rate defaultValue={3} allowClear={false} size="large" />
      {label('三种尺寸')}
      <div style={{ display: 'flex', 'flex-direction': 'column', gap: '14px', 'align-items': 'flex-start' }}>
        <Rate defaultValue={5} size="small" />
        <Rate defaultValue={4} size="middle" />
        <Rate defaultValue={3} size="large" />
      </div>
      {label('自定义星星数量（count=10）')}
      <Rate count={10} value={countScore()} onChange={setCountScore} />
      <p class="docs-preview__note">当前评分：{countScore()} / 10</p>
      {label('只读 — 展示已有评分，不响应点击与悬停')}
      <div style={{ display: 'flex', 'flex-direction': 'column', gap: '14px', 'align-items': 'flex-start' }}>
        <Rate defaultValue={5} readonly aria-label="海岛驿站评分" />
        <Rate defaultValue={3} readonly size="small" aria-label="椰子摊评分" />
        <Rate defaultValue={2} readonly size="large" aria-label="沙滩躺椅评分" />
      </div>
    </>
  );
}

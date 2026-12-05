<script lang="ts">
  /**
   * Collapse 组件的文档示例。
   *
   * 对应参考站 animal-island-ui/demo/components/Collapse 的段落：基础用法（两条 FAQ）、
   * defaultExpanded、disabled。参考站没有受控示例，这里按契约补一条
   * expanded + onExpandedChange，保证受控写法也有落点。
   */
  import { Collapse } from '@animal-island/svelte';

  let expanded = $state(false);
</script>

<p class="docs-demo__label">基础用法</p>
<div style="max-width:720px">
  <Collapse question="1 座岛可以登录多少名用户？" answer="1 座岛最多可以容纳 8 位居民（用户）。" />
  <Collapse question="可以多少人一起玩？" answer="同住 1 座岛的居民最多 4 人一起游玩，通过通讯最多 8 人。" />
</div>

<p class="docs-demo__label">defaultExpanded 默认展开</p>
<div style="max-width:720px">
  <Collapse question="这个问题默认展开" answer="答案已经展示出来了，可以点击收起。" defaultExpanded />
</div>

<p class="docs-demo__label">disabled 禁用状态</p>
<div style="max-width:720px">
  <Collapse question="这个问题已被禁用（无法展开）" answer="这段文字不应该被看到。" disabled />
</div>

<p class="docs-demo__label">受控展开（expanded + onExpandedChange）</p>
<div style="max-width:720px">
  <Collapse
    question="受控展开的问题"
    answer="展开态由外部 state 决定，点击时回调 onExpandedChange。"
    {expanded}
    onExpandedChange={(value) => (expanded = value)}
  />
</div>

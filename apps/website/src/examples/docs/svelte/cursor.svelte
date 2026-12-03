<script lang="ts">
  /**
   * Cursor 组件的文档示例。
   *
   * 由 Examples.svelte 拆分而来，只负责 cursor 一个组件的形态展示。
   */
  import { Cursor } from '@animal-island/svelte';
</script>

<p class="docs-demo__label">默认 forceAll（容器内所有元素都用手绘箭头）</p>
<Cursor>
  <div style="padding:16px 20px;background:#fffdf7;border-radius:12px">
    鼠标移入后整块区域都是手绘箭头。
  </div>
</Cursor>
<p class="docs-demo__label">forceAll=false（交互元素保留 pointer）</p>
<Cursor forceAll={false}>
  <div style="padding:16px 20px;background:#fffdf7;border-radius:12px">
    鼠标移入会变成手绘箭头，里面的链接仍是 pointer。
  </div>
</Cursor>
<p class="docs-demo__label">type=raindrop</p>
<Cursor type="raindrop" forceAll={false}>
  <div style="padding:16px 20px;background:#fffdf7;border-radius:12px">蓝色雨滴光标</div>
</Cursor>

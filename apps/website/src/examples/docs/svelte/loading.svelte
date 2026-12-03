<script lang="ts">
  /**
   * Loading 组件的文档示例。
   *
   * 文档站不能直接渲染全屏遮罩（`position: fixed` 会盖住整页），
   * 因此每条示例都用 `style` 把遮罩约束成一块可见区域 —— 这是 `style` prop 的正常用法，
   * 组件本身的行为（雪花、帆船、淡出、圆形扩散）不受影响。
   */
  import { Button, Loading } from '@animal-island/svelte';

  /** 把全屏遮罩收进一块面板里，便于在文档页内观察。 */
  const panel = 'position:relative;inset:auto;height:200px;border-radius:16px;overflow:hidden';

  let open = $state(false);
  let timer: ReturnType<typeof setTimeout> | undefined;

  function show() {
    open = true;
    if (timer !== undefined) clearTimeout(timer);
    timer = setTimeout(() => {
      open = false;
    }, 1_400);
  }
</script>

<p class="docs-demo__label">type=snow：全屏落雪（文档页内收进面板）</p>
<Loading style={panel} tip="正在收集雪花…" />

<p class="docs-demo__label">type=circle：帆船 + 圆形扩散</p>
<Loading type="circle" style={panel} tip="岛屿正在靠岸…" />

<p class="docs-demo__label">showBoat=false：只留遮罩</p>
<Loading type="circle" showBoat={false} style="{panel};height:140px" />

<p class="docs-demo__label">active 切换：关闭时按 fadeDuration 淡出</p>
<div style="display:flex;gap:8px;margin-bottom:10px">
  <Button size="small" type="primary" onclick={show}>打开 Loading</Button>
  <Button size="small" onclick={() => (open = false)}>关闭</Button>
</div>
<Loading active={open} fadeDuration={0.6} style="{panel};height:160px" tip="1.4 秒后自动收起" />

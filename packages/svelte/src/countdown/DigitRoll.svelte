<script lang="ts">
  const DIGIT_FACES = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'] as const;
  /** 20 面纵向数字条：0-9 两轮，靠 translateY 滚到当前数字。 */
  const FACES = [...DIGIT_FACES, ...DIGIT_FACES];

  let { digit }: { digit: string } = $props();

  let strip = $state<HTMLSpanElement | null>(null);

  // pos 是 20 面数字条上的索引，pos % 10 即显示的数字。
  // 这两个值只用于 effect 内部计算，不参与模板渲染（初始 transform 单独算成常量），
  // 因此保持普通变量：写成 $state 会让 effect 读到自己的写入而多跑一轮。
  // svelte-ignore state_referenced_locally
  let pos = Number(digit);
  // svelte-ignore state_referenced_locally
  let prev = digit;

  // 初始位移直接由首帧数字推导，避免先 flash 一个 0 再跳到正确位置。
  // svelte-ignore state_referenced_locally
  const initialTransform = `translateY(-${Number(digit) * 5}%)`;

  /**
   * 所有变化都向下滚动（新数字从顶部进入）。到 0 后回绕时先瞬移到下一循环的
   * 同数字位置（视觉无变化），再继续向下滚，保证方向永远一致。
   */
  $effect(() => {
    const nextDigit = digit;
    const element = strip;
    if (!element) return;

    const prevNumber = Number(prev);
    const next = Number(nextDigit);
    prev = nextDigit;
    if (prevNumber === next) return;

    // 向下滚动的步数：减 1 走 1 步，0→9 回绕也走 1 步
    const delta = (prevNumber - next + 10) % 10;
    let from = pos;
    let target = from - delta;

    if (target < 0) {
      // 跨循环回绕：先关过渡瞬移到同数字的下一循环位置，再向下滚
      from += 10;
      target = from - delta;
      element.style.transition = 'none';
      element.style.transform = `translateY(-${from * 5}%)`;
      void element.offsetHeight; // 强制回流，让瞬移先生效
      element.style.transition = '';
    }

    pos = target;
    element.style.transform = `translateY(-${target * 5}%)`;
  });
</script>

<span data-part="digitCell" class="animal-countdown__digit-cell">
  <span
    bind:this={strip}
    data-part="digitStrip"
    class="animal-countdown__digit-strip"
    style="transform: {initialTransform}"
  >
    {#each FACES as face, index (index)}
      <span data-part="digitFace" class="animal-countdown__digit-face">{face}</span>
    {/each}
  </span>
</span>

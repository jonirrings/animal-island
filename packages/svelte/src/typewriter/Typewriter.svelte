<script lang="ts">
  import type { TypewriterProps } from './types.js';

  interface TextEntry {
    node: Text;
    original: string;
  }

  let { children, speed = 90, trigger, autoPlay = true, onDone }: TypewriterProps = $props();

  let host = $state<HTMLSpanElement | null>(null);

  /**
   * Svelte 的 snippet 是不透明的，不能像 React 那样 cloneElement 逐层裁剪文本。
   * 这里在挂载后直接对 DOM 文本节点做同样的「累计剩余字符数」裁剪：
   * 元素结构、换行与样式都保持不变，动画期间只改 Text.nodeValue。
   *
   * 外层 span 用 display: contents，不产生布局盒；这是 Svelte 侧为了拿到
   * 文本节点宿主而付出的最小代价（React 版是 Fragment，无宿主）。
   */
  $effect(() => {
    const element = host;
    // 显式读取，让 snippet / trigger / 播放参数变化时重启。
    const content = children;
    const restartToken = trigger;
    const playing = autoPlay;
    const delay = speed;
    void content;
    void restartToken;

    if (!element) return;

    const doc = element.ownerDocument;
    const walker = doc.createTreeWalker(element, 4); // NodeFilter.SHOW_TEXT
    const entries: TextEntry[] = [];
    let total = 0;

    while (walker.nextNode()) {
      const node = walker.currentNode as Text;
      const original = node.nodeValue ?? '';
      if (original.length === 0) continue;
      entries.push({ node, original });
      total += original.length;
    }

    const restore = (): void => {
      for (const entry of entries) entry.node.nodeValue = entry.original;
    };

    // autoPlay=false 是「直接全显」，没有播放完成这回事（契约 typewriter.ts）。
    if (!playing) {
      restore();
      return;
    }

    let shown = 0;

    const apply = (): void => {
      let remaining = shown;
      for (const entry of entries) {
        if (remaining >= entry.original.length) {
          entry.node.nodeValue = entry.original;
          remaining -= entry.original.length;
        } else {
          entry.node.nodeValue = entry.original.slice(0, remaining);
          remaining = 0;
        }
      }
    };

    apply();

    if (total === 0) return;

    const timer = window.setInterval(() => {
      shown += 1;
      if (shown >= total) {
        shown = total;
        apply();
        window.clearInterval(timer);
        onDone?.();
        return;
      }
      apply();
    }, Math.max(1, delay));

    return () => {
      window.clearInterval(timer);
      restore();
    };
  });
</script>

<span bind:this={host} style="display: contents">
  {#if typeof children === 'string'}
    {children}
  {:else}
    {@render children?.()}
  {/if}
</span>

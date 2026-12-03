import {
  Comment,
  Fragment,
  Text,
  defineComponent,
  h,
  isVNode,
  onBeforeUnmount,
  onMounted,
  onUpdated,
  ref,
  watch,
  type Component,
  type VNode,
  type VNodeChild,
} from 'vue';

export interface TypewriterProps {
  /** 每字间隔 (ms)，默认 90 */
  speed?: number;
  /** 外部触发重新播放，值变化即重启 */
  trigger?: unknown;
  /** 是否自动播放，默认 true；false 时直接显示全部 */
  autoPlay?: boolean;
}

interface ClipState {
  remaining: number;
  stopped: boolean;
}

function isSlotObject(children: unknown): children is Record<string, () => VNodeChild> {
  return (
    typeof children === 'object' &&
    children !== null &&
    !Array.isArray(children) &&
    !isVNode(children) &&
    Object.values(children).every((value) => typeof value === 'function')
  );
}

function countText(nodes: unknown): number {
  if (nodes === null || nodes === undefined || typeof nodes === 'boolean') return 0;
  if (typeof nodes === 'string' || typeof nodes === 'number') return String(nodes).length;
  if (Array.isArray(nodes)) {
    return nodes.reduce<number>((total, child) => total + countText(child), 0);
  }
  if (!isVNode(nodes)) return 0;

  if (nodes.type === Comment) return 0;
  if (nodes.type === Text) return String(nodes.children ?? '').length;

  // 组件 VNode 的 children 是插槽对象；React 版的 children 对应 default 插槽。
  if (isSlotObject(nodes.children)) {
    const defaultSlot = nodes.children['default'];
    return typeof defaultSlot === 'function' ? countText(defaultSlot()) : 0;
  }

  return countText(nodes.children);
}

function cloneWithChildren(node: VNode, children: unknown): VNode {
  const props = { ...(node.props as Record<string, unknown> | null) };
  if (node.key !== null && node.key !== undefined) props['key'] = node.key;
  return h(node.type as Component, props, children as never);
}

function clipNodes(nodes: unknown, state: ClipState): unknown {
  if (state.stopped) return null;
  if (nodes === null || nodes === undefined || typeof nodes === 'boolean') return null;

  if (typeof nodes === 'string' || typeof nodes === 'number') {
    const text = String(nodes);
    if (state.remaining >= text.length) {
      state.remaining -= text.length;
      return text;
    }
    const shown = text.slice(0, state.remaining);
    state.remaining = 0;
    state.stopped = true;
    return shown;
  }

  if (Array.isArray(nodes)) {
    return nodes.map((child) => clipNodes(child, state));
  }

  if (!isVNode(nodes)) return null;

  if (nodes.type === Comment) return nodes;

  if (nodes.type === Text) {
    const text = String(nodes.children ?? '');
    if (state.remaining >= text.length) {
      state.remaining -= text.length;
      return nodes;
    }
    const shown = text.slice(0, state.remaining);
    state.remaining = 0;
    state.stopped = true;
    return h(Text, null, shown);
  }

  if (nodes.type === Fragment) {
    return cloneWithChildren(nodes, clipNodes(nodes.children, state));
  }

  // 只裁剪 default 插槽，命名插槽原样保留。
  if (isSlotObject(nodes.children)) {
    const slots = { ...nodes.children };
    const defaultSlot = slots['default'];
    if (typeof defaultSlot === 'function') {
      slots['default'] = () => clipNodes(defaultSlot(), state) as VNodeChild;
    }
    return cloneWithChildren(nodes, slots);
  }

  if (nodes.children === null || nodes.children === undefined) return nodes;

  return cloneWithChildren(nodes, clipNodes(nodes.children, state));
}

/**
 * Typewriter —— L1，无 DOM 包裹（除了裁剪时必需的片段），对布局零影响。
 *
 * Modal 的默认正文效果依赖它，因此 P0 内一并实现（Modal 契约的 hidden dependency）。
 * 计数与裁剪都发生在 render 里：插槽函数不能在 render 外调用，否则 Vue 会警告
 * 且不会追踪插槽内的响应式依赖。
 */
export default defineComponent({
  name: 'Typewriter',
  props: {
    speed: { type: Number, default: 90 },
    trigger: { type: null, default: undefined },
    autoPlay: { type: Boolean, default: true },
  },
  emits: ['done'],
  setup(props, { slots, emit }) {
    const count = ref(0);
    let total = 0;
    let startedTotal = -1;
    let timer: number | null = null;

    const stop = () => {
      if (timer !== null) {
        window.clearInterval(timer);
        timer = null;
      }
    };

    const start = (nextTotal: number) => {
      stop();
      startedTotal = nextTotal;
      if (!props.autoPlay) {
        count.value = nextTotal;
        return;
      }
      count.value = 0;
      if (nextTotal === 0) return;
      timer = window.setInterval(() => {
        if (count.value >= nextTotal) {
          stop();
          return;
        }
        count.value += 1;
        if (count.value >= nextTotal) stop();
      }, Math.max(0, props.speed));
    };

    onMounted(() => start(total));

    onUpdated(() => {
      // 插槽内容变化会改变 total；只有变化时才重播，避免每次更新都重置。
      if (total !== startedTotal) start(total);
    });

    watch(
      () => [props.speed, props.trigger, props.autoPlay] as const,
      () => start(total),
      { flush: 'post' },
    );

    watch(
      count,
      (value) => {
        // autoPlay=false 是「直接全显」，没有播放完成这回事（契约 typewriter.ts）。
        if (props.autoPlay && total > 0 && value >= total) emit('done');
      },
      { flush: 'post' },
    );

    onBeforeUnmount(stop);

    return () => {
      const nodes = slots['default']?.() ?? [];
      total = countText(nodes);
      if (!props.autoPlay) return nodes as VNodeChild;

      const state: ClipState = { remaining: count.value, stopped: false };
      return clipNodes(nodes, state) as VNodeChild;
    };
  },
});

<script lang="ts">
import { avatarTextScale } from '@animal-island/core';
import { UserIcon } from '@animal-island/vue-icons';
import {
  computed,
  defineComponent,
  h,
  inject,
  onMounted,
  onUpdated,
  ref,
  useAttrs,
  useSlots,
  watch,
  type PropType,
  type VNode,
} from 'vue';

import { avatarGroupKey } from './types.js';
import type { AvatarShape, AvatarSize } from './types.js';

const PRESET_SIZE: Record<AvatarSize, number> = { small: 32, middle: 40, large: 48 };
const PRESET_FONT: Record<AvatarSize, number> = { small: 14, middle: 16, large: 20 };

/**
 * Avatar —— L1（tools/contracts/contracts/avatar.ts）。
 *
 * 用渲染函数实现：需要判断默认插槽是组件还是文本，并做超宽测量，
 * 模板拿不到这两种信息。判定与另三个框架一致：第一个子节点是元素/组件 → 图标头像。
 */
export default defineComponent({
  name: 'Avatar',
  inheritAttrs: false,
  props: {
    shape: { type: String as PropType<AvatarShape>, default: undefined },
    size: { type: [Number, String] as PropType<number | AvatarSize>, default: undefined },
    src: { type: String, default: undefined },
    alt: { type: String, default: undefined },
    icon: { type: Object as PropType<VNode>, default: undefined },
    gap: { type: Number, default: 4 },
    onError: { type: Function as PropType<() => boolean>, default: undefined },
  },
  setup(props) {
    const attrs = useAttrs();
    const slots = useSlots();
    const group = inject(avatarGroupKey, null);

    // 组级 size / shape 只在子级未显式指定时生效
    const effectiveSize = computed<number | AvatarSize>(() => props.size ?? group?.size ?? 'middle');
    const effectiveShape = computed<AvatarShape>(() => props.shape ?? group?.shape ?? 'circle');

    const px = computed(() =>
      typeof effectiveSize.value === 'number'
        ? effectiveSize.value
        : PRESET_SIZE[effectiveSize.value],
    );
    const fontPx = computed(() =>
      typeof effectiveSize.value === 'number'
        ? Math.max(12, Math.round(px.value * 0.4))
        : PRESET_FONT[effectiveSize.value],
    );

    const loaded = ref(Boolean(props.src));
    watch(
      () => props.src,
      (next) => {
        loaded.value = Boolean(next);
      },
    );

    function handleError() {
      if (props.onError?.() !== false) loaded.value = false;
    }

    const scale = ref(1);
    const textRef = ref<HTMLElement | null>(null);

    function measure() {
      const element = textRef.value;
      if (!element) return;
      scale.value = avatarTextScale(element.offsetWidth, px.value, props.gap);
    }

    onMounted(measure);
    onUpdated(measure);
    watch([px, () => props.gap, () => props.icon], measure, { flush: 'post' });

    function inspectChildren() {
      const nodes = (slots['default']?.() ?? []) as VNode[];
      const first = nodes[0];
      const type = (first?.type as unknown) ?? null;
      const isIconChild = Boolean(first) && (typeof type === 'object' || typeof type === 'function');
      return { nodes, isIconChild, hasTextContent: nodes.length > 0 && !isIconChild };
    }

    return () => {
      const { nodes, isIconChild, hasTextContent } = inspectChildren();
      const hasImage = Boolean(props.src) && loaded.value;

      const rootClass = [
        'animal-avatar',
        effectiveShape.value === 'square' && 'animal-avatar--shape-square',
        attrs.class,
      ]
        .filter(Boolean)
        .join(' ');

      const rootStyle: Record<string, unknown> = {
        width: `${px.value}px`,
        height: `${px.value}px`,
        lineHeight: `${px.value}px`,
        ...(scale.value > 1 ? {} : { fontSize: `${fontPx.value}px` }),
        ...((attrs.style as Record<string, unknown> | undefined) ?? {}),
      };

      let inner: VNode;
      if (hasImage) {
        inner = h('img', {
          class: 'animal-avatar__img',
          'data-part': 'img',
          src: props.src,
          alt: props.alt ?? '',
          onError: handleError,
        });
      } else if (props.icon || isIconChild || !hasTextContent) {
        const iconNode =
          props.icon ??
          (isIconChild
            ? nodes[0]
            : h(UserIcon, { size: Math.round(px.value * 0.5), 'aria-hidden': 'true' }));
        inner = h('span', { class: 'animal-avatar__string', 'data-part': 'string', ref: textRef }, [iconNode]);
      } else {
        inner = h(
          'span',
          {
            class: 'animal-avatar__string',
            'data-part': 'string',
            ref: textRef,
            ...(scale.value > 1 ? { style: { fontSize: `${fontPx.value * scale.value}px` } } : {}),
          },
          nodes,
        );
      }

      const rest = { ...attrs };
      delete rest['class'];
      delete rest['style'];

      return h(
        'span',
        {
          ...rest,
          class: rootClass,
          style: rootStyle,
          'data-part': 'root',
          'data-placeholder': hasImage ? undefined : '',
          role: !hasImage && !hasTextContent ? 'img' : undefined,
          'aria-label': !hasImage && !hasTextContent ? 'avatar' : undefined,
        },
        [inner],
      );
    };
  },
});
</script>

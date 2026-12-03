import { defineComponent, h, provide, useAttrs, useSlots, type VNode } from 'vue';

import { avatarGroupKey, type AvatarGroupContext } from './types.js';

/**
 * AvatarGroup —— L1（tools/contracts/contracts/avatar-group.ts）。
 *
 * 用渲染函数实现：需要数出 children 个数并切片，模板里做不到。
 * 组级 size / shape 通过 provide 下发，子级显式 props 永远优先。
 */
export const AvatarGroup = defineComponent({
  name: 'AvatarGroup',
  inheritAttrs: false,
  props: {
    maxCount: { type: Number, default: undefined },
    maxStyle: { type: Object, default: undefined },
    size: { type: [Number, String], default: undefined },
    shape: { type: String, default: undefined },
    gap: { type: Number, default: 8 },
  },
  setup(props) {
    const attrs = useAttrs();
    const slots = useSlots();

    provide(avatarGroupKey, {
      size: props.size as AvatarGroupContext['size'],
      shape: props.shape as AvatarGroupContext['shape'],
    });

    return () => {
      const kids = (slots['default']?.() ?? []) as VNode[];
      const limit =
        typeof props.maxCount === 'number' && props.maxCount > 0 ? props.maxCount : kids.length;
      const shown = kids.slice(0, limit);
      const restCount = kids.length - shown.length;

      const children: VNode[] = [...shown];
      if (restCount > 0) {
        children.push(
          h(
            'span',
            { class: 'animal-avatar-group__more', 'data-part': 'more', style: props.maxStyle },
            `+${restCount}`,
          ),
        );
      }

      const randomAttrs = { ...attrs };
      delete randomAttrs['class'];
      delete randomAttrs['style'];

      return h(
        'div',
        {
          ...randomAttrs,
          class: ['animal-avatar-group', attrs.class].filter(Boolean).join(' '),
          'data-part': 'root',
          style: {
            '--avatar-group-gap': `${props.gap}px`,
            ...((attrs.style as Record<string, string> | undefined) ?? {}),
          },
        },
        children,
      );
    };
  },
});

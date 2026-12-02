import { createMemo, omit } from 'solid-js';
import type { JSX } from '@solidjs/web';

export type CursorType = 'default' | 'raindrop';

export interface CursorProps
  extends Omit<JSX.HTMLAttributes<HTMLDivElement>, 'class' | 'children'> {
  children?: JSX.Element;
  /**
   * 光标风格，默认 `default`。
   * - `default`：粗描边圆角箭头
   * - `raindrop`：蓝色雨滴
   */
  type?: CursorType;
  /**
   * 是否对所有后代强制覆盖光标，默认 `true`。
   * `false` 时只作用于容器自身，交互元素保留 pointer / text / not-allowed。
   */
  forceAll?: boolean;
  /** 使用方类名，排在内置类名之后 */
  class?: string;
}

/**
 * Cursor —— L0。
 *
 * 只输出 `animal-cursor*` 类名与 CSS 变量，样式在 `@animal-island/styles/components/cursor.css`。
 * Cursor 没有独立契约文件，类名沿用 React 版与样式包的既有形态。
 */
export function Cursor(props: CursorProps): JSX.Element {
  const rest = omit(props, 'type', 'forceAll', 'class', 'children');

  const classes = createMemo(() => {
    const names = [
      'animal-cursor',
      props.forceAll === false ? 'animal-cursor--scoped' : 'animal-cursor--force',
    ];
    if ((props.type ?? 'default') === 'raindrop') names.push('animal-cursor--raindrop');
    if (props.class) names.push(props.class);
    return names.join(' ');
  });

  return (
    <div {...rest} data-part="root" class={classes()}>
      {props.children}
    </div>
  );
}

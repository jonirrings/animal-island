import { omit } from 'solid-js';
import type { JSX } from '@solidjs/web';

export interface FooterProps extends Omit<JSX.HTMLAttributes<HTMLElement>, 'children'> {
  /** 版权文案，默认 `All Rights Reserved.` */
  text?: string;
  /** 年份，默认取当前年份 */
  year?: number;
  /** 使用方类名，排在内置类名之后 */
  class?: string;
}

/**
 * Footer —— L0（tools/contracts/contracts/footer.ts）。
 *
 * 单个 `<footer>`，内容为 `© {year} {text}`，不插入额外元素。
 */
export function Footer(props: FooterProps): JSX.Element {
  const rest = omit(props, 'text', 'year', 'class');
  const year = props.year ?? new Date().getFullYear();
  const classes = ['animal-footer', props.class ?? ''].filter(Boolean).join(' ');

  return (
    <footer {...rest} class={classes} data-part="root">
      © {year} {props.text ?? 'All Rights Reserved.'}
    </footer>
  );
}

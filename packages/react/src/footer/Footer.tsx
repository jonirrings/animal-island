import type { ComponentPropsWithoutRef } from 'react';

import { cx } from '../internal/attrs.js';

export interface FooterProps extends Omit<ComponentPropsWithoutRef<'footer'>, 'children'> {
  /** 版权文案，默认 `All Rights Reserved.` */
  text?: string;
  /** 年份，默认取当前年份 */
  year?: number;
}

/**
 * Footer —— L0（tools/contracts/contracts/footer.ts）。
 *
 * 单个 `<footer>`，内容为 `© {year} {text}`，不插入额外元素。
 */
export function Footer({ text = 'All Rights Reserved.', year, className, ...rest }: FooterProps) {
  const displayYear = year ?? new Date().getFullYear();
  return (
    <footer {...rest} data-part="root" className={cx('animal-footer', className)}>
      © {displayYear} {text}
    </footer>
  );
}

Footer.displayName = 'Footer';

<script lang="ts">
  import { cx } from '../internal/attrs.js';
  import type { FooterProps } from './types.js';

  let {
    text = 'All Rights Reserved.',
    year,
    className,
    class: klass,
    ...rest
  }: FooterProps = $props();

  const displayYear = $derived(year ?? new Date().getFullYear());
</script>

<footer {...rest} class={cx('animal-footer', className, klass)} data-part="root">
  © {displayYear} {text}
</footer>

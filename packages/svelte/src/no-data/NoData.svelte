<script lang="ts">
  import { NoDataIcon, SearchIcon } from '@animal-island/svelte-icons';

  import { cx } from '../internal/attrs.js';
  import type { NoDataProps } from './types.js';

  let {
    variant = 'default',
    size = 'medium',
    title,
    description,
    icon,
    extra,
    children,
    bordered = false,
    className,
    class: klass,
    ...rest
  }: NoDataProps = $props();

  const heading = $derived(
    title === undefined ? (variant === 'search' ? '没有找到相关结果' : '暂无数据') : title,
  );
  const customIcon = $derived(icon !== undefined);
  const actions = $derived(extra === undefined ? children : extra);

  const artworkVisible = $derived(customIcon ? icon !== null && icon !== false : true);
  const headingVisible = $derived(heading !== null && heading !== false);
  const descriptionVisible = $derived(
    description !== null && description !== undefined && description !== false,
  );
  const actionsVisible = $derived(
    extra === undefined ? Boolean(children) : extra !== null && extra !== false,
  );

  const rootClass = $derived(
    cx('animal-no-data', `animal-no-data--${size}`, `animal-no-data--${variant}`, className, klass),
  );
</script>

<div {...rest} class={rootClass} data-part="root" data-bordered={bordered ? '' : undefined}>
  {#if artworkVisible}
    <div
      class="animal-no-data__artwork"
      data-part="artwork"
      data-custom-icon={customIcon ? '' : undefined}
      aria-hidden="true"
    >
      {#if customIcon}
        <span class="animal-no-data__symbol" data-part="symbol">
          {#if typeof icon === 'function'}
            {@render icon()}
          {/if}
        </span>
      {:else}
        <span class="animal-no-data__scene-icon" data-part="sceneIcon">
          {#if variant === 'search'}
            <SearchIcon />
          {:else}
            <NoDataIcon />
          {/if}
        </span>
      {/if}
    </div>
  {/if}

  {#if headingVisible}
    <div class="animal-no-data__title" data-part="title">
      {#if typeof heading === 'string'}
        {heading}
      {:else if typeof heading === 'function'}
        {@render heading()}
      {/if}
    </div>
  {/if}

  {#if descriptionVisible}
    <div class="animal-no-data__description" data-part="description">
      {#if typeof description === 'string'}
        {description}
      {:else if typeof description === 'function'}
        {@render description()}
      {/if}
    </div>
  {/if}

  {#if actionsVisible}
    <div class="animal-no-data__actions" data-part="actions">
      {#if typeof actions === 'string'}
        {actions}
      {:else if typeof actions === 'function'}
        {@render actions()}
      {/if}
    </div>
  {/if}
</div>

<script lang="ts">
  import { NOTIFICATION_POSITIONS, notificationPositionClass } from '@animal-island/core';
  import { onDestroy } from 'svelte';

  import { scopedMessages, useLocale } from '../internal/environment.js';
  import NotificationCard from './NotificationCard.svelte';
  import { notificationStore } from './store.js';

  const locale = useLocale();
  const text = $derived(scopedMessages('notification', undefined, locale));

  let items = $state(notificationStore.getItems());
  const stop = notificationStore.subscribe(() => {
    items = notificationStore.getItems();
  });
  onDestroy(stop);

  const groups = $derived(
    NOTIFICATION_POSITIONS.map((position) => ({
      position,
      items: items.filter((item) => item.position === position),
    })).filter((group) => group.items.length > 0),
  );
</script>

{#each groups as group (group.position)}
  <div
    data-part="container"
    class="animal-notification__container animal-notification__container--{notificationPositionClass(
      group.position,
    )}"
  >
    {#each group.items as item (item.key)}
      <NotificationCard
        {item}
        closeAria={text.closeAria}
        onDismiss={(key) => notificationStore.dismiss(key)}
      />
    {/each}
  </div>
{/each}

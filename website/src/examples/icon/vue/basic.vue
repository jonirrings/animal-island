<script setup lang="ts">
import { AbacusIcon, HeartIcon, StarIcon } from '@animal-island/vue-icons';
</script>

<template>
  <div class="ex-row">
    <AbacusIcon :size="64" />
    <HeartIcon :size="64" color="#E76F51" />
    <StarIcon :size="64" :stroke-width="5" />
  </div>
</template>

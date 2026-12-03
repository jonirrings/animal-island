<script setup lang="ts">
import { computed } from 'vue';

import type { FooterProps } from './types.js';

defineOptions({ name: 'Footer' });

const props = withDefaults(defineProps<FooterProps>(), {
  text: 'All Rights Reserved.',
  year: undefined,
});

const displayYear = computed(() => props.year ?? new Date().getFullYear());
</script>

<template>
  <footer class="animal-footer" data-part="root">© {{ displayYear }} {{ text }}</footer>
</template>

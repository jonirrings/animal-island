<script setup lang="ts">
import { ref, watch } from 'vue';

defineOptions({ name: 'CountdownDigitRoll' });

const props = defineProps<{ digit: string }>();

const DIGIT_FACES = [...'0123456789', ...'0123456789'];

const stripRef = ref<HTMLSpanElement | null>(null);
// pos 是 20 面数字条上的索引，pos % 10 即显示的数字
const initial = Number(props.digit);
const position = ref(Number.isFinite(initial) ? initial : 0);
const previous = ref(props.digit);

/**
 * 所有变化都向下滚动（新数字从顶部进入）。到 0 后回绕时先瞬移到下一循环的
 * 同数字位置（视觉无变化），再继续向下滚，保证方向永远一致。
 */
watch(
  () => props.digit,
  (digit) => {
    const prev = Number(previous.value);
    const next = Number(digit);
    previous.value = digit;
    if (prev === next) return;

    // 向下滚动的步数：减 1 走 1 步，0→9 回绕也走 1 步
    const delta = (prev - next + 10) % 10;
    let from = position.value;
    let target = from - delta;

    if (target < 0) {
      // 跨循环回绕：先关过渡瞬移到同数字的下一循环位置，再向下滚
      const element = stripRef.value;
      from += 10;
      target = from - delta;
      if (element) {
        element.style.transition = 'none';
        element.style.transform = `translateY(-${from * 5}%)`;
        void element.offsetHeight; // 强制回流，让瞬移先生效
        element.style.transition = '';
      }
    }

    position.value = target;
  },
);
</script>

<template>
  <span data-part="digitCell" class="animal-countdown__digit-cell">
    <span
      ref="stripRef"
      data-part="digitStrip"
      class="animal-countdown__digit-strip"
      :style="{ transform: `translateY(-${position * 5}%)` }"
    >
      <span
        v-for="(face, index) in DIGIT_FACES"
        :key="index"
        data-part="digitFace"
        class="animal-countdown__digit-face"
      >
        {{ face }}
      </span>
    </span>
  </span>
</template>

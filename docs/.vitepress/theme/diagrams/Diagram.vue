<script setup lang="ts">
// A figure holding one theme-aware SVG diagram sized by viewBox. All colours
// come from CSS tokens (--tpa-*) so light and dark themes switch automatically.
// Clicking opens the diagram larger inside the shared Lightbox.
import { ref } from "vue";
import Lightbox from "../Lightbox.vue";

const props = defineProps<{
  width: number;
  height: number;
  label: string;
  caption?: string;
}>();

const open = ref(false);
</script>

<template>
  <figure class="tpa-diagram">
    <button
      type="button"
      class="tpa-zoom"
      :aria-label="`Open larger: ${props.label}`"
      @click="open = true"
    >
      <svg
        :viewBox="`0 0 ${props.width} ${props.height}`"
        role="img"
        :aria-label="props.label"
        xmlns="http://www.w3.org/2000/svg"
      >
        <slot />
      </svg>
      <span class="tpa-zoom-hint" aria-hidden="true">
        <svg viewBox="0 0 16 16">
          <path d="M9.5 2.5h4v4M13.5 2.5l-5 5M6.5 13.5h-4v-4M2.5 13.5l5-5" />
        </svg>
      </span>
    </button>
    <figcaption>{{ props.caption ?? props.label }}</figcaption>
    <Lightbox :open="open" :label="props.label" @close="open = false">
      <div class="tpa-diagram-lightbox-frame">
        <svg
          class="tpa-diagram-large"
          :viewBox="`0 0 ${props.width} ${props.height}`"
          role="img"
          :aria-label="props.label"
          xmlns="http://www.w3.org/2000/svg"
          :style="{
            width: `min(90vw, calc((90vh - 120px) * ${props.width / props.height}))`,
          }"
        >
          <slot />
        </svg>
      </div>
      <p class="tpa-lightbox-caption">{{ props.caption ?? props.label }}</p>
    </Lightbox>
  </figure>
</template>

<script setup lang="ts">
// Renders a screenshot matching VitePress's active theme: both light and dark
// variants are in the DOM with lazy loading, and CSS shows whichever matches
// the `.dark` class on <html>. Clicking opens a full-size Lightbox.
import { withBase } from "vitepress";
import { ref } from "vue";
import Lightbox from "./Lightbox.vue";

const props = defineProps<{ name: string; alt: string; caption?: string }>();
const src = (theme: "light" | "dark") =>
  withBase(`/screenshots/${props.name}-${theme}.webp`);

const open = ref(false);
const wide = ref(false);

function close() {
  open.value = false;
  wide.value = false;
}
</script>

<template>
  <figure class="tpa-shot">
    <button
      type="button"
      class="tpa-zoom frame"
      :aria-label="`Open larger: ${alt}`"
      @click="open = true"
    >
      <img
        class="v-light"
        :src="src('light')"
        :alt="alt"
        loading="lazy"
        decoding="async"
      />
      <img
        class="v-dark"
        :src="src('dark')"
        :alt="alt"
        loading="lazy"
        decoding="async"
      />
      <span class="tpa-zoom-hint" aria-hidden="true">
        <svg viewBox="0 0 16 16">
          <path d="M9.5 2.5h4v4M13.5 2.5l-5 5M6.5 13.5h-4v-4M2.5 13.5l5-5" />
        </svg>
      </span>
    </button>
    <figcaption v-if="caption">{{ caption }}</figcaption>
    <Lightbox :open="open" :label="alt" @close="close">
      <img
        v-for="t in (['light', 'dark'] as const)"
        :key="t"
        :class="['tpa-lightbox-img', 'large', `v-${t}`, { wide }]"
        :src="src(t)"
        :alt="alt"
        :title="wide ? 'Fit to window' : 'Full width'"
        @click="wide = !wide"
      />
      <p class="tpa-lightbox-caption">{{ caption ?? alt }}</p>
    </Lightbox>
  </figure>
</template>

<style scoped>
.tpa-shot {
  margin: 20px 0 28px;
}

.frame {
  border: 1px solid var(--tpa-border);
  border-radius: 10px;
  overflow: hidden;
  box-shadow: var(--tpa-shadow);
  background: var(--tpa-bg);
}

.frame .tpa-zoom-hint {
  top: 10px;
  right: 10px;
}

img {
  display: block;
  width: 100%;
  height: auto;
}

img.large {
  width: auto;
  max-width: 100%;
  max-height: calc(94vh - 110px);
  border-radius: 8px;
  border: 1px solid var(--tpa-border);
  cursor: zoom-in;
}

img.large.wide {
  width: 100%;
  max-height: none;
  cursor: zoom-out;
}

figcaption {
  margin-top: 10px;
  font-size: 13px;
  color: var(--vp-c-text-2);
}
</style>

<style>
.tpa-shot .v-dark,
.tpa-lightbox-img.v-dark {
  display: none;
}

html.dark .tpa-shot .v-light,
html.dark .tpa-lightbox-img.v-light {
  display: none;
}

html.dark .tpa-shot .v-dark,
html.dark .tpa-lightbox-img.v-dark {
  display: block;
}
</style>

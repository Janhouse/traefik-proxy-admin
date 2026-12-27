<script setup lang="ts">
import { computed } from "vue";

const props = withDefaults(
  defineProps<{
    x: number;
    y: number;
    w: number;
    h: number;
    title: string;
    kicker?: string;
    lines?: string[];
    tone?: "app" | "ext" | "soft" | "ok" | "warn" | "danger" | "ghost";
    align?: "start" | "middle";
    mono?: boolean;
  }>(),
  { tone: "ext", align: "start", lines: () => [] },
);

const tx = computed(() =>
  props.align === "middle" ? props.x + props.w / 2 : props.x + 12,
);
const titleY = computed(() => props.y + (props.kicker ? 36 : 23));
</script>

<template>
  <g :class="['d-node', `tone-${tone}`]">
    <rect :x="x" :y="y" :width="w" :height="h" rx="8" />
    <text v-if="kicker" class="kicker" :x="tx" :y="y + 18" :text-anchor="align">
      {{ kicker }}
    </text>
    <text :class="['title', { mono }]" :x="tx" :y="titleY" :text-anchor="align">
      {{ title }}
    </text>
    <text
      v-for="(line, i) in lines"
      :key="i"
      class="line"
      :x="tx"
      :y="titleY + 17 + i * 15.5"
      :text-anchor="align"
    >
      {{ line }}
    </text>
    <slot />
  </g>
</template>

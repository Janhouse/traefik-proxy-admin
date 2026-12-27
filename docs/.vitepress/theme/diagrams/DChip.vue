<script setup lang="ts">
import { computed } from "vue";

const props = withDefaults(
  defineProps<{
    x: number;
    y: number;
    text: string;
    tone?: "ok" | "warn" | "idle" | "app" | "danger";
  }>(),
  { tone: "idle" },
);

const w = computed(() => Math.round(props.text.length * 6.2 + 26));
</script>

<template>
  <g :class="['d-chip', `tone-${tone}`]">
    <rect :x="x - w / 2" :y="y - 10" :width="w" height="20" rx="10" />
    <circle :cx="x - w / 2 + 11" :cy="y" r="3" />
    <text :x="x + 6" :y="y + 4" text-anchor="middle">{{ text }}</text>
  </g>
</template>

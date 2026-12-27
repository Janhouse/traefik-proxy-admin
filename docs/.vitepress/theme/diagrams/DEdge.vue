<script setup lang="ts">
import { computed } from "vue";

const props = withDefaults(
  defineProps<{
    points: string;
    label?: string;
    label2?: string;
    lx?: number;
    ly?: number;
    anchor?: "start" | "middle" | "end";
    tone?: "default" | "app" | "muted" | "ok" | "warn" | "danger";
    dashed?: boolean;
    head?: boolean;
    tail?: boolean;
  }>(),
  { tone: "default", anchor: "middle", head: true, tail: false },
);

type P = [number, number];

const pts = computed<P[]>(() =>
  props.points
    .trim()
    .split(/\s+/)
    .map((p) => p.split(",").map(Number) as P),
);

function arrow(tip: P, from: P) {
  const dx = tip[0] - from[0];
  const dy = tip[1] - from[1];
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const bx = tip[0] - ux * 8;
  const by = tip[1] - uy * 8;
  return {
    base: [bx + ux * 1.5, by + uy * 1.5] as P,
    poly: `${tip[0]},${tip[1]} ${bx - uy * 4.2},${by + ux * 4.2} ${bx + uy * 4.2},${by - ux * 4.2}`,
  };
}

const drawn = computed(() => {
  const p = pts.value.map((q) => [...q] as P);
  const n = p.length;
  const heads: string[] = [];
  if (props.head && n > 1) {
    const a = arrow(p[n - 1], p[n - 2]);
    heads.push(a.poly);
    p[n - 1] = a.base;
  }
  if (props.tail && n > 1) {
    const a = arrow(p[0], p[1]);
    heads.push(a.poly);
    p[0] = a.base;
  }
  return { line: p.map((q) => q.join(",")).join(" "), heads };
});

const labelAt = computed<P>(() => {
  if (props.lx !== undefined && props.ly !== undefined) {
    return [props.lx, props.ly];
  }
  const p = pts.value;
  let best = 0;
  let at: P = p[0];
  for (let i = 1; i < p.length; i++) {
    const l = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
    if (l > best) {
      best = l;
      at = [(p[i][0] + p[i - 1][0]) / 2, (p[i][1] + p[i - 1][1]) / 2 - 7];
    }
  }
  return at;
});
</script>

<template>
  <g :class="['d-edge', `tone-${tone}`, { dashed }]">
    <polyline :points="drawn.line" />
    <polygon v-for="(h, i) in drawn.heads" :key="i" :points="h" />
    <text
      v-if="label"
      class="label"
      :x="labelAt[0]"
      :y="labelAt[1]"
      :text-anchor="anchor"
    >
      {{ label }}
    </text>
    <text
      v-if="label2"
      class="label sub"
      :x="labelAt[0]"
      :y="labelAt[1] + 14"
      :text-anchor="anchor"
    >
      {{ label2 }}
    </text>
  </g>
</template>
